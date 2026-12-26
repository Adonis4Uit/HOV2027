-- House of Venus · N93 (27/12/2026)
-- 1. «My book» has a price: orders, play-money payment for test accounts, a free mode and an offer with dates (Admin › AI and reports › My book).
-- 2. The live table grows: private notes of who reads, one more card on demand, a new question at the same table, «clear» / «tell me more» on every line,
--    who shuffles and draws, asking for a day and an hour, a reminder half an hour before.
-- Safe to run twice. At the end it must say «OK: database aggiornato».
begin;

-- 1 · The book ---------------------------------------------------------------------------------------------------------------
create table if not exists public.book_orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001),
  user_id uuid references public.profiles(id) on delete set null,
  email text,
  kind text not null default 'me' check (kind in ('me','gift')),
  for_name text not null default '' check (char_length(for_name) <= 70),
  status text not null default 'pending' check (status in ('pending','paid','cancelled','refunded')),
  method text not null default 'transfer' check (char_length(method) <= 20),
  currency text not null default 'PLN' check (currency in ('PLN','EUR')),
  price numeric not null default 0 check (price >= 0),
  lang text not null default 'pl' check (lang in ('pl','en','it')),
  is_test boolean not null default false,
  consent_at timestamptz,
  -- A fingerprint of the birth details (never the details): the same book can be made again, and corrected a few times.
  seal text check (char_length(seal) <= 80), changes int not null default 0, made int not null default 0, made_at timestamptz,
  created_at timestamptz not null default now(), paid_at timestamptz, handled_by uuid references public.profiles(id) on delete set null
);
create index if not exists book_orders_user on public.book_orders (user_id, created_at desc);
create index if not exists book_orders_by on public.book_orders (handled_by);
alter table public.book_orders enable row level security;
revoke all on public.book_orders from anon, authenticated;
grant select on public.book_orders to authenticated;
drop policy if exists "book: own or admin" on public.book_orders;
create policy "book: own or admin" on public.book_orders for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

/* What a book costs today: paid, free, or in an offer between two dates. */
create or replace function public.book_price() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare s jsonb := coalesce((select value from public.site_settings where key = 'book'), '{}'::jsonb); o jsonb := coalesce(s -> 'offer', '{}'::jsonb); d date := (now() at time zone 'Europe/Warsaw')::date;
  v_pln numeric := greatest(0, coalesce((s ->> 'pln')::numeric, 59)); v_eur numeric; v_on boolean; n_pln numeric; n_eur numeric;
begin
  v_eur := coalesce(nullif((s ->> 'eur')::numeric, 0), ceil(v_pln / public.eur_rate()));
  if coalesce(s ->> 'mode', 'paid') = 'free' or v_pln = 0 then return jsonb_build_object('free', true, 'pln', 0, 'eur', 0); end if;
  v_on := coalesce((o ->> 'on')::boolean, false) and d >= coalesce(nullif(o ->> 'from', '')::date, d) and d <= coalesce(nullif(o ->> 'until', '')::date, d);
  if not v_on then return jsonb_build_object('free', false, 'pln', v_pln, 'eur', v_eur); end if;
  n_pln := greatest(0, coalesce((o ->> 'pln')::numeric, 0)); n_eur := coalesce(nullif((o ->> 'eur')::numeric, 0), ceil(n_pln / public.eur_rate()));
  return jsonb_strip_nulls(jsonb_build_object('free', n_pln = 0, 'pln', n_pln, 'eur', case when n_pln = 0 then 0 else n_eur end, 'oldPln', case when n_pln < v_pln then v_pln end, 'oldEur', case when n_pln < v_pln then v_eur end, 'until', nullif(o ->> 'until', '')));
end $f$;
revoke all on function public.book_price() from public;
grant execute on function public.book_price() to anon, authenticated, service_role;

create or replace function public.book_order(p_kind text, p_name text, p_currency text, p_lang text, p_method text, p_consent boolean) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); pr jsonb := public.book_price(); b public.book_orders; v_name text := left(trim(coalesce(p_name, '')), 70); v_cur text := case when p_currency = 'EUR' then 'EUR' else 'PLN' end; v_price numeric; v_kind text := case when p_kind = 'gift' then 'gift' else 'me' end; v_m text := case when p_method = 'blik' then 'blik' else 'transfer' end;
begin
  if u is null then raise exception 'auth_required'; end if;
  if (select blocked from public.profiles where id = u) then raise exception 'blocked'; end if;
  if not public.feature_on('myBook') then raise exception 'off'; end if;
  if (pr ->> 'free')::boolean then raise exception 'free'; end if;
  if not coalesce(p_consent, false) then raise exception 'consent'; end if;
  v_price := (pr ->> lower(v_cur))::numeric;
  -- The same book ordered again and not paid yet is the same order.
  select * into b from public.book_orders where user_id = u and status = 'pending' and kind = v_kind and (kind = 'me' or lower(for_name) = lower(v_name)) order by created_at desc limit 1 for update;
  if found then
    update public.book_orders set price = v_price, currency = v_cur, method = v_m, for_name = v_name, consent_at = now() where id = b.id returning * into b;
  else
    if (select count(*) from public.book_orders where user_id = u and created_at > now() - interval '1 day') >= 20 then raise exception 'too_many'; end if;
    insert into public.book_orders (user_id, email, kind, for_name, method, currency, price, lang, is_test, consent_at)
      values (u, (select email from public.profiles where id = u), v_kind, v_name, v_m, v_cur, v_price, case when p_lang in ('pl','en','it') then p_lang else 'pl' end, coalesce(public.is_tester(u, 'site'), false), now()) returning * into b;
    perform public.admin_event('book', '#' || b.number || ' · ' || coalesce(b.email, ''), '/admin/reports-ai/book');
  end if;
  return to_jsonb(b);
end $f$;

/* Before the book is bound: is it paid, and is it the same person's? A mistake in the details can be corrected a few times. */
create or replace function public.book_open(p_id uuid, p_seal text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b public.book_orders; v_max int := greatest(0, least(20, coalesce(((select value from public.site_settings where key = 'book') ->> 'changes')::int, 3)));
begin
  select * into b from public.book_orders where id = p_id and user_id = auth.uid() for update;
  if not found then raise exception 'missing'; end if;
  if b.status <> 'paid' then raise exception 'pending'; end if;
  if b.seal is not null and b.seal is distinct from left(p_seal, 80) then
    if b.changes >= v_max then return jsonb_build_object('ok', false, 'left', 0); end if;
    b.changes := b.changes + 1;
  end if;
  update public.book_orders set seal = left(p_seal, 80), changes = b.changes, made = made + 1, made_at = now() where id = b.id;
  return jsonb_build_object('ok', true, 'left', v_max - b.changes);
end $f$;

/* The administration: a transfer has arrived, an order closed or refunded, a book given as a present. */
create or replace function public.book_admin(p_id uuid, p_do text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare b public.book_orders; bal numeric;
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  select * into b from public.book_orders where id = p_id for update; if not found then raise exception 'missing'; end if;
  if p_do = 'paid' and b.status = 'pending' then
    update public.book_orders set status = 'paid', paid_at = now(), handled_by = auth.uid() where id = b.id returning * into b;
    perform public.notify(b.user_id, 'reading', jsonb_build_object('pl', 'Twoja książka czeka', 'en', 'Your book is waiting', 'it', 'Il tuo libro ti aspetta'), jsonb_build_object('pl', 'Płatność dotarła. Możesz ją złożyć i pobrać.', 'en', 'The payment has arrived. You can put it together and download it.', 'it', 'Il pagamento è arrivato. Puoi comporlo e scaricarlo.'), '/my-book', 'journal');
  elsif p_do = 'cancel' and b.status = 'pending' then update public.book_orders set status = 'cancelled', handled_by = auth.uid() where id = b.id returning * into b;
  elsif p_do = 'refund' and b.status = 'paid' then
    update public.book_orders set status = 'refunded', handled_by = auth.uid() where id = b.id returning * into b;
    if b.is_test and b.price > 0 then
      if b.currency = 'EUR' then update public.test_wallets set eur = eur + b.price, updated_at = now() where user_id = b.user_id returning eur into bal; else update public.test_wallets set pln = pln + b.price, updated_at = now() where user_id = b.user_id returning pln into bal; end if;
      if bal is not null then insert into public.test_wallet_ledger (user_id, currency, delta, balance, reason, ref, method) values (b.user_id, b.currency, b.price, bal, 'refund', 'book:' || b.id, b.method); end if;
    end if;
  else raise exception 'state'; end if;
  return to_jsonb(b);
end $f$;
create or replace function public.book_give(p_email text, p_kind text default 'me') returns jsonb language plpgsql security definer set search_path to '' as $f$
declare p public.profiles; b public.book_orders;
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  select * into p from public.profiles where lower(email) = lower(trim(p_email)); if not found then raise exception 'missing'; end if;
  insert into public.book_orders (user_id, email, kind, status, method, price, lang, is_test, paid_at, handled_by)
    values (p.id, p.email, case when p_kind = 'gift' then 'gift' else 'me' end, 'paid', 'given', 0, case when p.locale::text in ('pl','en','it') then p.locale::text else 'pl' end, coalesce(public.is_tester(p.id, 'site'), false), now(), auth.uid()) returning * into b;
  perform public.notify(p.id, 'reading', jsonb_build_object('pl', 'Książka w prezencie od House of Venus', 'en', 'A book as a present from House of Venus', 'it', 'Un libro in regalo da House of Venus'), jsonb_build_object('pl', 'Twoje karty, liczby i niebo w jednym pliku. Złóż ją, kiedy chcesz.', 'en', 'Your cards, numbers and sky in one file. Put it together whenever you like.', 'it', 'Le tue carte, i numeri e il cielo in un solo file. Componilo quando vuoi.'), '/my-book', 'gift');
  return to_jsonb(b);
end $f$;
do $g$ declare f text; begin foreach f in array array['book_order(text,text,text,text,text,boolean)','book_open(uuid,text)','book_admin(uuid,text)','book_give(text,text)'] loop
  execute format('revoke all on function public.%s from public, anon', f); execute format('grant execute on function public.%s to authenticated, service_role', f); end loop; end $g$;

-- Play money pays a book too.
create or replace function public.test_pay(p_kind text, p_id uuid, p_method text default 'card'::text, p_outcome text default 'success'::text)
 returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
declare u uuid := auth.uid(); owner uuid; st text; amt numeric; cur text; t boolean; w public.test_wallets; bal numeric; r text;
begin
  if u is null then raise exception 'auth'; end if;
  if p_outcome not in ('success','declined','pending') then raise exception 'outcome'; end if;
  if p_kind = 'order' then
    select user_id, status, total, currency, is_test into owner, st, amt, cur, t from public.orders where id = p_id for update;
  elsif p_kind = 'reading' then
    select user_id, status, price, currency, is_test into owner, st, amt, cur, t from public.readings where id = p_id for update;
  elsif p_kind = 'book' then
    select user_id, status, price, currency, is_test into owner, st, amt, cur, t from public.book_orders where id = p_id for update;
  else raise exception 'kind'; end if;
  if owner is null then raise exception 'not_found'; end if;
  if owner <> u and not public.is_admin() then raise exception 'forbidden'; end if;
  if not coalesce(t, false) or not public.is_tester(owner, 'site') then raise exception 'not_test'; end if;
  if st <> 'pending' then return jsonb_build_object('ok', false, 'outcome', 'state', 'status', st); end if;
  cur := case when cur = 'EUR' then 'EUR' else 'PLN' end;
  r := p_kind || ':' || p_id;
  insert into public.test_wallets (user_id) values (owner) on conflict (user_id) do nothing;
  select * into w from public.test_wallets where user_id = owner for update;
  bal := case when cur = 'EUR' then w.eur else w.pln end;
  if p_outcome <> 'success' then
    insert into public.test_wallet_ledger (user_id, currency, delta, balance, reason, ref, method) values (owner, cur, 0, bal, p_outcome, r, left(p_method, 20));
    return jsonb_build_object('ok', false, 'outcome', p_outcome, 'balance', bal, 'currency', cur, 'amount', amt);
  end if;
  if bal < amt then
    insert into public.test_wallet_ledger (user_id, currency, delta, balance, reason, ref, method) values (owner, cur, 0, bal, 'insufficient', r, left(p_method, 20));
    return jsonb_build_object('ok', false, 'outcome', 'insufficient', 'balance', bal, 'currency', cur, 'amount', amt);
  end if;
  if cur = 'EUR' then update public.test_wallets set eur = eur - amt, updated_at = now() where user_id = owner returning eur into bal;
  else update public.test_wallets set pln = pln - amt, updated_at = now() where user_id = owner returning pln into bal; end if;
  insert into public.test_wallet_ledger (user_id, currency, delta, balance, reason, ref, method) values (owner, cur, -amt, bal, 'pay', r, left(p_method, 20));
  if p_kind = 'order' then update public.orders set status = 'paid' where id = p_id;
  elsif p_kind = 'book' then update public.book_orders set status = 'paid', method = left(p_method, 20), paid_at = now() where id = p_id;
  else update public.readings set status = 'paid' where id = p_id; end if;
  return jsonb_build_object('ok', true, 'outcome', 'success', 'balance', bal, 'currency', cur, 'amount', amt);
end $function$;

-- The books follow the account when two accounts become one, and the trials can be kept and cleared.
do $p$ declare d text; begin
  d := pg_get_functiondef('public.account_join_tables()'::regprocedure);
  if d not like '%book_orders%' then execute replace(d, '(''gen_orders'', ''user_id'', ''reports''),', '(''gen_orders'', ''user_id'', ''reports''), (''book_orders'', ''user_id'', ''reports''),'); end if;
  d := pg_get_functiondef('public.trials_collect()'::regprocedure);
  if d not like '%book_orders%' then execute replace(d, '''app_orders'', (select', '''books'', (select coalesce(jsonb_agg(to_jsonb(b) order by b.number), ''[]'') from public.book_orders b where b.is_test),' || chr(10) || '    ''app_orders'', (select'); end if;
  d := pg_get_functiondef('public.trials_clear(text[])'::regprocedure);
  if d not like '%book_orders%' then execute replace(d, 'if ''app_orders'' = any(p_what) then', 'if ''books'' = any(p_what) then delete from public.book_orders where is_test; get diagnostics n = row_count; out := out || jsonb_build_object(''books'', n); end if;' || chr(10) || '  if ''app_orders'' = any(p_what) then'); end if;
end $p$;

-- 2 · The live table ---------------------------------------------------------------------------------------------------------
alter table public.live_lines add column if not exists round smallint not null default 0;
alter table public.live_lines add column if not exists mark text;
alter table public.live_lines drop constraint if exists live_lines_mark_check;
alter table public.live_lines add constraint live_lines_mark_check check (mark in ('yes','more'));
alter table public.live_tables add column if not exists note text;
alter table public.live_tables add column if not exists told_at timestamptz;
alter table public.live_tables drop constraint if exists live_tables_note_check;
alter table public.live_tables add constraint live_tables_note_check check (char_length(note) <= 8000);
-- «ask»: the client proposed a day and an hour, nobody has answered yet.
alter table public.live_tables drop constraint if exists live_tables_status_check;
alter table public.live_tables add constraint live_tables_status_check check (status in ('ask','wait','open','done','closed'));

create or replace function public.live_view(t public.live_tables, p_side text, p_after bigint default 0)
returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object('id', t.id, 'code', t.code, 'kind', t.kind, 'status', t.status, 'room', t.room, 'side', p_side, 'lang', t.lang, 'state', t.state, 'at', t.at,
    'created', t.created_at, 'opened', t.opened_at, 'closed', t.closed_at, 'reading', t.reading_id, 'guest_in', coalesce((t.state ->> 'guest_in')::boolean, false),
    'own', p_side = 'reader' and t.host = auth.uid(), 'note', case when p_side = 'reader' then t.note end, 'now', now(),
    'reader', (select jsonb_build_object('name', coalesce(nullif(s.name, ''), 'House of Venus'), 'photo', s.photo, 'titles', s.titles, 'bio', s.bio) from (select 1) x left join public.staff_cards s on s.user_id = t.reader where t.reader is not null),
    'lines', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'side', l.side, 'card', l.card, 'body', l.body, 'at', l.at, 'edited', l.edited_at is not null, 'round', l.round, 'mark', l.mark,
        'by', case when l.side = 'reader' then (select nullif(s.name, '') from public.staff_cards s where s.user_id = coalesce(l.author, t.reader)) end) order by l.id)
      from public.live_lines l where l.table_id = t.id and (l.id > p_after or l.edited_at > now() - interval '30 seconds')), '[]'::jsonb));
$f$;

create or replace function public.live_new(p_kind text, p_state jsonb, p_lang text default 'pl'::text, p_for uuid default null::uuid, p_at timestamp with time zone default null::timestamp with time zone)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_uid uuid := auth.uid(); t public.live_tables; v_code text; v_team boolean := public.can_read_cards(); s jsonb; v_n int; v_who text; v_ask boolean := coalesce((p_state ->> 'ask')::boolean, false);
begin
  if p_kind not in ('reader','two') then raise exception 'kind'; end if;
  if not public.feature_on(case p_kind when 'two' then 'fourHands' else 'liveTable' end) and not v_team then raise exception 'off'; end if;
  if p_kind = 'reader' and v_uid is null then raise exception 'auth_required'; end if;
  if p_for is not null and not v_team then raise exception 'not_allowed'; end if;
  if length(coalesce(p_state, '{}')::text) > 6000 then raise exception 'too_long'; end if;
  v_n := coalesce((p_state ->> 'n')::int, 3);
  if v_n < 1 or v_n > 20 then raise exception 'spread'; end if;
  if v_ask then
    if p_kind <> 'reader' or p_for is not null then raise exception 'kind'; end if;
    if not public.feature_on('liveAsk') then raise exception 'off'; end if;
    if p_at is null or p_at < now() + interval '20 minutes' or p_at > now() + interval '90 days' then raise exception 'when'; end if;
    if exists (select 1 from public.live_tables where host = v_uid and kind = 'reader' and status = 'ask') then raise exception 'already'; end if;
  elsif p_kind = 'reader' and p_for is null and exists (select 1 from public.live_tables where host = v_uid and kind = 'reader' and status in ('wait','open')) then
    select * into t from public.live_tables where host = v_uid and kind = 'reader' and status in ('wait','open') order by created_at desc limit 1;
    return public.live_view(t, 'host') || jsonb_build_object('key', t.host_key);
  end if;
  if p_kind = 'two' and (select count(*) from public.live_tables where kind = 'two' and created_at > now() - interval '1 hour') >= 300 then raise exception 'busy'; end if;
  s := jsonb_strip_nulls(jsonb_build_object('n', v_n, 'spread', left(p_state ->> 'spread', 40), 'deck', left(p_state ->> 'deck', 60), 'pool', case when p_state ->> 'pool' in ('22','78','56') then p_state ->> 'pool' else '78' end,
    'topic', left(p_state ->> 'topic', 40), 'q', left(p_state ->> 'q', 500), 'rev', coalesce((p_state ->> 'rev')::boolean, true), 'names', jsonb_build_object('host', left(p_state ->> 'name', 40)), 'cards', '[]'::jsonb));
  for i in 1..20 loop
    v_code := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, g) % 32), 1), '') from (select extensions.gen_random_bytes(8) b) x, generate_series(0, 7) g);
    exit when not exists (select 1 from public.live_tables where code = v_code);
  end loop;
  insert into public.live_tables (code, kind, host, lang, state, at, reader, is_test, status)
  values (v_code, p_kind, coalesce(p_for, v_uid), case when p_lang in ('pl','en','it') then p_lang else 'pl' end, s, p_at, case when p_for is not null then v_uid end, coalesce(public.is_tester(coalesce(p_for, v_uid), 'site'), false), case when v_ask then 'ask' else 'wait' end)
  returning * into t;
  if p_for is not null then
    perform public.notify(p_for, 'reading', jsonb_build_object('pl', 'Zapraszamy do stołu na żywo', 'en', 'You are invited to a live table', 'it', 'Ti aspettiamo al tavolo dal vivo'),
      jsonb_build_object('pl', 'Wybierasz karty, a czytanie powstaje na Twoich oczach.', 'en', 'You choose the cards and the reading is written before your eyes.', 'it', 'Scegli le carte e la lettura nasce davanti ai tuoi occhi.'), '/tarot/live/' || v_code, 'tarot');
    return public.live_view(t, 'reader') || jsonb_build_object('key', t.reader_key);
  end if;
  if p_kind = 'reader' then
    v_who := coalesce((select nullif(full_name, '') from public.profiles where id = v_uid), 'House of Venus');
    perform public.admin_event('live', v_who, '/desk/reader/live' || case when v_ask then '' else '?t=' || v_code end);
    insert into public.notifications (user_id, kind, title, body, href, icon)
      select c.user_id, 'house', case when v_ask then jsonb_build_object('pl', 'Prośba o termin przy stole', 'en', 'Somebody asks for a time at the table', 'it', 'Qualcuno chiede un orario al tavolo') else jsonb_build_object('pl', 'Ktoś czeka przy stole', 'en', 'Somebody is waiting at the table', 'it', 'Qualcuno aspetta al tavolo') end,
        jsonb_build_object('pl', v_who, 'en', v_who, 'it', v_who), '/desk/reader/live' || case when v_ask then '' else '?t=' || v_code end, 'tarot'
      from public.staff_cards c where c.live and (v_ask or c.at_table > now()) and c.user_id <> v_uid limit 50;
  end if;
  return public.live_view(t, 'host') || jsonb_build_object('key', t.host_key);
end $function$;

/* A day and an hour: who reads says yes, moves it or says no; the client can give up. */
create or replace function public.live_plan(p_code text, p_do text, p_at timestamptz default null, p_note text default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); t public.live_tables; v_when jsonb; v_note text := left(trim(coalesce(p_note, '')), 300); v_moved boolean;
begin
  if u is null then raise exception 'auth_required'; end if;
  select * into t from public.live_tables where code = upper(trim(p_code)) and kind = 'reader' for update; if not found then raise exception 'missing'; end if;
  if p_do = 'cancel' then
    if t.host is distinct from u or t.status not in ('ask','wait') then raise exception 'not_allowed'; end if;
    update public.live_tables set status = 'closed', closed_at = now() where id = t.id returning * into t;
    if t.reader is not null and t.reader <> u then insert into public.notifications (user_id, kind, title, body, href, icon) values (t.reader, 'house', jsonb_build_object('pl', 'Termin odwołany', 'en', 'A meeting is cancelled', 'it', 'Appuntamento annullato'), jsonb_build_object('pl', coalesce((select full_name from public.profiles where id = u), ''), 'en', coalesce((select full_name from public.profiles where id = u), ''), 'it', coalesce((select full_name from public.profiles where id = u), '')), '/desk/reader/live', 'tarot'); end if;
    return jsonb_build_object('ok', true, 'status', t.status);
  end if;
  if not public.can_read_cards() then raise exception 'not_allowed'; end if;
  if t.status not in ('ask','wait') then raise exception 'state'; end if;
  if p_do = 'yes' then
    if p_at is not null and (p_at < now() or p_at > now() + interval '120 days') then raise exception 'when'; end if;
    v_moved := p_at is not null and p_at is distinct from t.at;
    update public.live_tables set status = 'wait', reader = u, at = coalesce(p_at, at), told_at = null where id = t.id returning * into t;
    v_when := jsonb_build_object('pl', to_char(t.at at time zone 'Europe/Warsaw', 'DD.MM.YYYY, HH24:MI'), 'en', to_char(t.at at time zone 'Europe/Warsaw', 'DD/MM/YYYY, HH24:MI'), 'it', to_char(t.at at time zone 'Europe/Warsaw', 'DD/MM/YYYY, HH24:MI'));
    perform public.notify(t.host, 'reading', case when v_moved then jsonb_build_object('pl', 'Nowy termin przy stole na żywo', 'en', 'A new time for your live table', 'it', 'Un nuovo orario per il tavolo dal vivo') else jsonb_build_object('pl', 'Termin potwierdzony', 'en', 'Your time is confirmed', 'it', 'Orario confermato') end,
      jsonb_build_object('pl', (v_when ->> 'pl') || ' (Warszawa). ' || v_note, 'en', (v_when ->> 'en') || ' (Warsaw). ' || v_note, 'it', (v_when ->> 'it') || ' (Varsavia). ' || v_note), '/tarot/live', 'tarot');
  elsif p_do = 'no' then
    update public.live_tables set status = 'closed', reader = u, closed_at = now() where id = t.id returning * into t;
    perform public.notify(t.host, 'reading', jsonb_build_object('pl', 'Ten termin nie jest możliwy', 'en', 'That time is not possible', 'it', 'Quell''orario non è possibile'), jsonb_build_object('pl', coalesce(nullif(v_note, ''), 'Wybierz inny dzień, chętnie usiądziemy razem.'), 'en', coalesce(nullif(v_note, ''), 'Choose another day, we would love to sit with you.'), 'it', coalesce(nullif(v_note, ''), 'Scegli un altro giorno, ci sediamo insieme volentieri.')), '/tarot/live', 'tarot');
  else raise exception 'act'; end if;
  return jsonb_build_object('ok', true, 'status', t.status, 'at', t.at);
end $f$;
revoke all on function public.live_plan(text, text, timestamptz, text) from public, anon;
grant execute on function public.live_plan(text, text, timestamptz, text) to authenticated, service_role;

create or replace function public.live_do(p_id uuid, p_key uuid, p_act text, p jsonb default '{}'::jsonb, p_after bigint default 0)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare t public.live_tables; v_side text; c jsonb; x_ jsonb; v_p int; v_card int; v_lo int; v_hi int; v_max int; v_n int; v_body text; v_own text; v_rid uuid; v_round int;
begin
  select * into t from public.live_tables where id = p_id for update; if not found then raise exception 'missing'; end if;
  v_side := public.live_side(t, p_key); if v_side is null then raise exception 'not_allowed'; end if;
  if t.status in ('done','closed') and p_act not in ('edit','mark','note') then raise exception 'closed'; end if;
  c := coalesce(t.state -> 'cards', '[]'::jsonb); x_ := coalesce(t.state -> 'extra', '[]'::jsonb); v_round := jsonb_array_length(coalesce(t.state -> 'past', '[]'::jsonb));
  v_n := (t.state ->> 'n')::int; v_max := v_n * case t.kind when 'two' then 2 else 1 end + case t.kind when 'two' then 1 else 0 end;
  if p_act = 'set' then
    if v_side = 'guest' or jsonb_array_length(c) > 0 then raise exception 'late'; end if;
    if length(p::text) > 3000 then raise exception 'too_long'; end if;
    if coalesce((p ->> 'n')::int, 3) not between 1 and 20 then raise exception 'spread'; end if;
    t.state := t.state || jsonb_strip_nulls(jsonb_build_object('n', (p ->> 'n')::int, 'spread', left(p ->> 'spread', 40), 'deck', left(p ->> 'deck', 60),
      'pool', case when p ->> 'pool' in ('22','78','56') then p ->> 'pool' end, 'topic', left(p ->> 'topic', 40), 'q', left(p ->> 'q', 500), 'rev', (p ->> 'rev')::boolean, 'ready', (p ->> 'ready')::boolean));
  elsif p_act = 'hands' then
    -- Whose hands shuffle and draw: the client's, or, when she asks for it, those of who reads.
    if t.kind <> 'reader' then raise exception 'act'; end if;
    t.state := t.state || jsonb_build_object('hands', case when p ->> 'to' = 'reader' then 'reader' else 'host' end);
  elsif p_act = 'mins' then
    if v_side <> 'reader' then raise exception 'not_allowed'; end if;
    t.state := t.state || jsonb_build_object('mins', least(240, greatest(0, coalesce((p ->> 'mins')::int, 0))));
  elsif p_act = 'more' then
    -- One more card, about one of those on the table or about the whole.
    if v_side <> 'reader' or t.kind <> 'reader' then raise exception 'not_allowed'; end if;
    if (select count(*) from jsonb_array_elements(c) x where (x ->> 'p')::int < v_max) < v_max then raise exception 'early'; end if;
    if jsonb_array_length(x_) >= 5 then raise exception 'too_many'; end if;
    v_body := left(trim(coalesce(p ->> 'why', '')), 120);
    t.state := jsonb_set(t.state, '{extra}', x_ || jsonb_strip_nulls(jsonb_build_object('p', 50 + jsonb_array_length(x_), 'of', case when (p ->> 'of')::int between 0 and v_max - 1 then (p ->> 'of')::int end, 'why', nullif(v_body, ''))));
  elsif p_act = 'pick' then
    v_p := (p ->> 'p')::int;
    if v_p is null or v_p < 0 or not (v_p < v_max or exists (select 1 from jsonb_array_elements(x_) x where (x ->> 'p')::int = v_p)) then raise exception 'place'; end if;
    if v_side = 'reader' and coalesce(t.state ->> 'hands', 'host') <> 'reader' then raise exception 'place'; end if;
    if exists (select 1 from jsonb_array_elements(c) x where (x ->> 'p')::int = v_p) then raise exception 'taken'; end if;
    if t.kind = 'two' then
      v_own := case when v_p = v_max - 1 then 'both' when v_p < v_n then 'host' else 'guest' end;
      if v_own not in ('both', v_side) then raise exception 'place'; end if;
    end if;
    v_lo := case t.state ->> 'pool' when '56' then 23 else 1 end; v_hi := case t.state ->> 'pool' when '22' then 22 else 78 end;
    select g into v_card from generate_series(v_lo, v_hi) g where not exists (select 1 from jsonb_array_elements(c) x where (x ->> 'c')::int = g) order by extensions.gen_random_uuid() limit 1;
    if v_card is null then raise exception 'empty'; end if;
    t.state := jsonb_set(t.state, '{cards}', c || jsonb_build_object('p', v_p, 'c', v_card, 'r', coalesce((t.state ->> 'rev')::boolean, true) and random() < 0.33, 'by', v_side, 'up', false));
  elsif p_act = 'turn' then
    v_p := (p ->> 'p')::int;
    t.state := jsonb_set(t.state, '{cards}', coalesce((select jsonb_agg(case when (x ->> 'p')::int = v_p and (t.kind = 'reader' or x ->> 'by' = v_side or v_p = v_max - 1) then x || '{"up": true}' else x end order by o) from jsonb_array_elements(c) with ordinality a(x, o)), '[]'::jsonb));
  elsif p_act = 'round' then
    -- A new question at the same table: what was on it is kept, with its words.
    if v_side <> 'reader' or t.kind <> 'reader' or jsonb_array_length(c) = 0 then raise exception 'not_allowed'; end if;
    if v_round >= 5 then raise exception 'too_many'; end if;
    t.state := (t.state - 'extra' - 'q' - 'ready') || jsonb_build_object('cards', '[]'::jsonb, 'past', coalesce(t.state -> 'past', '[]'::jsonb) || jsonb_strip_nulls(jsonb_build_object('n', v_n, 'spread', t.state ->> 'spread', 'deck', t.state ->> 'deck', 'topic', t.state ->> 'topic', 'q', t.state ->> 'q', 'cards', c, 'extra', t.state -> 'extra')));
    if length(trim(coalesce(p ->> 'q', ''))) > 0 then t.state := t.state || jsonb_build_object('q', left(trim(p ->> 'q'), 500)); end if;
  elsif p_act = 'line' then
    v_body := left(trim(coalesce(p ->> 'body', '')), 4000); if v_body = '' then raise exception 'empty'; end if;
    if (select count(*) from public.live_lines where table_id = t.id) >= 500 then raise exception 'too_many'; end if;
    insert into public.live_lines (table_id, side, card, body, round) values (t.id, v_side, (p ->> 'card')::smallint, v_body, v_round);
  elsif p_act = 'mark' then
    if v_side = 'reader' then raise exception 'not_allowed'; end if;
    update public.live_lines set mark = case when p ->> 'mark' in ('yes','more') then p ->> 'mark' end where id = (p ->> 'id')::bigint and table_id = t.id and side = 'reader';
  elsif p_act = 'note' then
    if v_side <> 'reader' then raise exception 'not_allowed'; end if;
    update public.live_tables set note = nullif(left(coalesce(p ->> 'body', ''), 8000), '') where id = t.id returning * into t;
    return public.live_view(t, v_side, coalesce(p_after, 0));
  elsif p_act = 'edit' then
    v_body := left(trim(coalesce(p ->> 'body', '')), 4000);
    if v_body = '' then delete from public.live_lines where id = (p ->> 'id')::bigint and table_id = t.id and side = v_side;
    else update public.live_lines set body = v_body, edited_at = now() where id = (p ->> 'id')::bigint and table_id = t.id and side = v_side; end if;
  elsif p_act = 'end' then
    if t.kind = 'reader' and v_side = 'host' then
      update public.live_tables set status = 'closed', closed_at = now() where id = t.id returning * into t;
    elsif t.kind = 'reader' then
      v_body := left(trim(coalesce(p ->> 'body', '')), 60000);
      if length(v_body) >= 20 and t.host is not null then
        perform set_config('hov.no_mail', '1', true);
        insert into public.readings (user_id, kind, status, currency, price, subject, body, body_at, written_by, is_test)
        select t.host, 'tarot', 'paid', 'PLN', 0, jsonb_strip_nulls(jsonb_build_object('name', p2.full_name, 'date', p2.birth_date::text, 'lang', t.lang, 'live', t.code, 'question', t.state ->> 'q')), v_body, now(), t.reader, t.is_test
        from public.profiles p2 where p2.id = t.host returning id into v_rid;
        perform set_config('hov.no_mail', '', true);
      end if;
      t.status := 'done'; t.reading_id := v_rid; t.closed_at := now();
    else
      t.status := 'done'; t.closed_at := now();
    end if;
  else raise exception 'act'; end if;
  update public.live_tables set state = t.state, status = t.status, reading_id = t.reading_id, closed_at = t.closed_at where id = t.id returning * into t;
  return public.live_view(t, v_side, coalesce(p_after, 0));
end $function$;

create or replace function public.live_mine(p_desk boolean default false)
 returns jsonb language plpgsql stable security definer set search_path to '' as $function$
begin
  if auth.uid() is null then return '[]'::jsonb; end if;
  if p_desk and not public.can_read_cards() then raise exception 'not_allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('code', t.code, 'kind', t.kind, 'status', t.status, 'at', t.at, 'created', t.created_at, 'opened', t.opened_at, 'closed', t.closed_at, 'reading', t.reading_id, 'lang', t.lang, 'q', t.state ->> 'q',
      'cards', jsonb_array_length(coalesce(t.state -> 'cards', '[]')), 'by', case when t.reader is not null then coalesce((select nullif(s.name, '') from public.staff_cards s where s.user_id = t.reader), 'House of Venus') end, 'note', case when p_desk then t.note is not null end,
      'who', case when p_desk then coalesce(nullif(p.full_name, ''), p.email) end, 'client', case when p_desk then t.host end, 'mine', t.reader = auth.uid(), 'test', t.is_test) order by (t.status in ('ask','wait','open')) desc, t.created_at desc)
    from (select * from public.live_tables x where case when p_desk then x.kind = 'reader' else auth.uid() in (x.host, x.guest) end order by (x.status in ('ask','wait','open')) desc, x.created_at desc limit 60) t left join public.profiles p on p.id = t.host), '[]'::jsonb);
end $function$;

/* Every ten minutes: old tables close, whoever has a time is told half an hour before. */
create or replace function public.live_tick() returns void language plpgsql security definer set search_path to '' as $f$
declare t public.live_tables;
begin
  update public.live_tables set status = 'closed', closed_at = now() where (status in ('wait','open') and greatest(created_at, coalesce(at, created_at)) < now() - interval '1 day') or (status = 'ask' and at < now());
  delete from public.live_tables where status in ('done','closed') and closed_at < now() - case kind when 'two' then interval '7 days' else interval '60 days' end;
  for t in select * from public.live_tables where kind = 'reader' and status = 'wait' and told_at is null and at between now() and now() + interval '35 minutes' for update skip locked loop
    perform public.notify(t.host, 'reading', jsonb_build_object('pl', 'Za chwilę siadamy do stołu', 'en', 'We sit at the table soon', 'it', 'Tra poco ci sediamo al tavolo'), jsonb_build_object('pl', 'Godzina ' || to_char(t.at at time zone 'Europe/Warsaw', 'HH24:MI') || ' (Warszawa).', 'en', 'At ' || to_char(t.at at time zone 'Europe/Warsaw', 'HH24:MI') || ' (Warsaw).', 'it', 'Alle ' || to_char(t.at at time zone 'Europe/Warsaw', 'HH24:MI') || ' (Varsavia).'), '/tarot/live/' || t.code, 'tarot');
    if t.reader is not null then insert into public.notifications (user_id, kind, title, body, href, icon) values (t.reader, 'house', jsonb_build_object('pl', 'Zaraz stół na żywo', 'en', 'A live table soon', 'it', 'Tra poco un tavolo dal vivo'), (select jsonb_build_object('pl', x, 'en', x, 'it', x) from (select coalesce((select nullif(full_name, '') from public.profiles where id = t.host), '') || ' · ' || to_char(t.at at time zone 'Europe/Warsaw', 'HH24:MI') x) y), '/desk/reader/live?t=' || t.code, 'tarot'); end if;
    update public.live_tables set told_at = now() where id = t.id;
  end loop;
end $f$;
revoke all on function public.live_tick() from public, anon, authenticated;
do $c$ begin if exists (select 1 from pg_catalog.pg_namespace where nspname = 'cron') then perform cron.schedule('hov-live', '*/10 * * * *', 'select public.live_tick()'); end if; end $c$;
do $p$ declare d text; begin
  d := pg_get_functiondef('public.desk_todo()'::regprocedure);
  if d not like '%''ask''%' then execute replace(d, '''live'', (select count(*) from public.live_tables where kind = ''reader'' and status = ''wait'')', '''live'', (select count(*) from public.live_tables where kind = ''reader'' and status in (''wait'',''ask'') and (status = ''ask'' or at is null or at < now() + interval ''30 minutes''))'); end if;
end $p$;

commit;
select 'OK: database aggiornato' as esito;
