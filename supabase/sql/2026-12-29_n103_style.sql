-- House of Venus · N103 (29/12/2026): the style of the 22 arcana. The paid Matrix pack and the consultations of style
-- (wardrobe online, wardrobe at home, shopping together, a personal look), with their orders, photographs and messages.
-- New tables and functions, nothing is deleted. Safe to run twice.

create table if not exists public.style_orders (
  id uuid primary key default gen_random_uuid(), number bigint generated always as identity, user_id uuid references public.profiles(id) on delete set null, email text,
  kind text not null check (kind in ('pack','online','home','shopping','look')), status text not null default 'pending' check (status in ('pending','paid','cancelled','refunded')),
  step text not null default 'form' check (step in ('form','dates','set','work','done')), lang text not null default 'pl',
  pln numeric not null default 0, eur numeric not null default 0, points int not null default 0, price numeric not null default 0, currency text not null default 'PLN' check (currency in ('PLN','EUR')), method text check (char_length(method) <= 20),
  form jsonb not null default '{}', photos jsonb not null default '[]', dates jsonb not null default '[]', at timestamptz, place text check (char_length(place) <= 300), report jsonb not null default '{}', report_at timestamptz, support_until timestamptz,
  is_test boolean not null default false, consent_at timestamptz, taken_by uuid references public.profiles(id) on delete set null, handled_by uuid, expires_at timestamptz, created_at timestamptz not null default now(), paid_at timestamptz, updated_at timestamptz not null default now());
create index if not exists style_orders_user on public.style_orders (user_id, created_at desc);
create index if not exists style_orders_open on public.style_orders (status, step, created_at desc);
create table if not exists public.style_messages (
  id bigint generated always as identity primary key, order_id uuid not null references public.style_orders(id) on delete cascade, author uuid references public.profiles(id) on delete set null, team boolean not null default false,
  body text not null check (char_length(body) between 1 and 2000), created_at timestamptz not null default now());
create index if not exists style_messages_order on public.style_messages (order_id, id);
alter table public.style_orders enable row level security; alter table public.style_messages enable row level security;

create or replace function public.style_team() returns boolean language sql stable security definer set search_path to '' as $f$ select public.is_admin() or public.can_read_cards() $f$;
drop policy if exists "style orders: read" on public.style_orders; create policy "style orders: read" on public.style_orders for select to authenticated using (user_id = (select auth.uid()) or (select public.style_team()));
drop policy if exists "style messages: read" on public.style_messages; create policy "style messages: read" on public.style_messages for select to authenticated using ((select public.style_team()) or exists (select 1 from public.style_orders o where o.id = order_id and o.user_id = (select auth.uid())));

-- Photographs of a wardrobe: private, only the owner and who looks after the order.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('style-photos', 'style-photos', false, 6000000, array['image/webp','image/jpeg','image/png']) on conflict (id) do nothing;
drop policy if exists "style photos: own" on storage.objects;
create policy "style photos: own" on storage.objects for all to authenticated using (bucket_id = 'style-photos' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id = 'style-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "style photos: team" on storage.objects;
create policy "style photos: team" on storage.objects for select to authenticated using (bucket_id = 'style-photos' and (select public.style_team()));

-- What each thing costs. Setting «style»: {items: {pack: {on, pln, eur, hours, days, city}, …}, support, photos}.
create or replace function public.style_price() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare s jsonb := coalesce((select value from public.site_settings where key = 'style'), '{}'::jsonb); d jsonb := '{"pack": 99, "online": 390, "home": 890, "shopping": 690, "look": 249}'; k text; i jsonb; v_pln numeric; v_out jsonb := '{}';
begin
  foreach k in array array['pack','online','home','shopping','look'] loop
    i := coalesce(s -> 'items' -> k, '{}'::jsonb); v_pln := greatest(0, coalesce((i ->> 'pln')::numeric, (d ->> k)::numeric));
    v_out := v_out || jsonb_build_object(k, jsonb_build_object('on', coalesce((i ->> 'on')::boolean, true) and public.feature_on(case when k = 'pack' then 'matrixPack' else 'styleConsult' end), 'free', v_pln = 0, 'pln', v_pln,
      'eur', case when v_pln = 0 then 0 else coalesce(nullif((i ->> 'eur')::numeric, 0), ceil(v_pln / public.eur_rate())) end, 'points', public.points_cost('style', v_pln, 'style_' || k)));
  end loop;
  return v_out;
end $f$;

-- May this person read the whole Matrix? (she bought the pack, or it is free, or she works with us)
create or replace function public.matrix_pack() returns boolean language sql stable security definer set search_path to '' as $f$
  select auth.uid() is not null and (public.is_staff() or ((public.style_price() -> 'pack' ->> 'free')::boolean) or exists (select 1 from public.style_orders where user_id = auth.uid() and kind = 'pack' and status = 'paid' and (expires_at is null or expires_at > now()))) $f$;

create or replace function public.style_order(p_kind text, p_method text default 'transfer', p_currency text default 'PLN', p_lang text default 'pl', p_form jsonb default '{}', p_consent boolean default false) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); p jsonb := public.style_price() -> p_kind; o public.style_orders; v_cur text := case when p_currency = 'EUR' then 'EUR' else 'PLN' end; v_price numeric; v_free boolean;
begin
  if u is null then raise exception 'auth_required'; end if;
  if (select blocked from public.profiles where id = u) then raise exception 'blocked'; end if;
  if p is null then raise exception 'kind'; end if;
  if not (p ->> 'on')::boolean then raise exception 'off'; end if;
  if not coalesce(p_consent, false) then raise exception 'consent'; end if;
  if public.emergency_on('pay') and not public.is_staff() then raise exception 'house_closed_pay'; end if;
  if length(coalesce(p_form, '{}')::text) > 12000 then raise exception 'long'; end if;
  if p_kind = 'pack' and exists (select 1 from public.style_orders where user_id = u and kind = 'pack' and status = 'paid' and (expires_at is null or expires_at > now())) then raise exception 'already'; end if;
  if (select count(*) from public.style_orders where user_id = u and created_at > now() - interval '1 day') >= 12 then raise exception 'too_many'; end if;
  v_free := (p ->> 'free')::boolean; v_price := (p ->> lower(v_cur))::numeric;
  update public.style_orders set status = 'cancelled', updated_at = now() where user_id = u and kind = p_kind and status = 'pending';
  insert into public.style_orders (user_id, email, kind, status, step, lang, pln, eur, points, price, currency, method, form, is_test, consent_at, paid_at)
  values (u, (select email from public.profiles where id = u), p_kind, case when v_free then 'paid' else 'pending' end, 'form', case when p_lang in ('pl','en','it') then p_lang else 'pl' end, (p ->> 'pln')::numeric, (p ->> 'eur')::numeric, coalesce((p ->> 'points')::int, 0), v_price, v_cur,
    case when v_free then 'free' when p_method = 'blik' then 'blik' else 'transfer' end, coalesce(p_form, '{}'), coalesce(public.is_tester(u, 'site'), false), now(), case when v_free then now() end) returning * into o;
  perform public.admin_event('style', '#' || o.number || ' · ' || o.kind || ' · ' || coalesce(o.email, ''), '/admin/style');
  return to_jsonb(o);
end $f$;

-- Paid, from anywhere (transfer seen by the team, play money, points): the dates of the pack, the notice, the e-mail.
create or replace function public.style_paid() returns trigger language plpgsql security definer set search_path to '' as $f$
declare s jsonb := coalesce((select value from public.site_settings where key = 'style'), '{}'::jsonb); v_days int := coalesce((s -> 'items' -> 'pack' ->> 'days')::int, 0); x jsonb;
begin
  new.updated_at := now();
  if new.status = 'paid' and (tg_op = 'INSERT' or old.status is distinct from 'paid') then
    new.paid_at := coalesce(new.paid_at, now());
    if new.kind = 'pack' then new.step := 'done'; if v_days > 0 then new.expires_at := now() + make_interval(days => v_days); end if; end if;
    x := case when new.kind = 'pack' then '{"pl": "Pełna Matryca jest otwarta", "en": "Your whole Matrix is open", "it": "La tua Matrice completa è aperta", "pb": "Wszystkie okazje, programy i kody lat czekają na Ciebie.", "eb": "Every occasion, the programs and the codes of the years are waiting for you.", "ib": "Tutte le occasioni, i programmi e i codici degli anni ti aspettano."}'::jsonb
      else '{"pl": "Płatność dotarła, zaczynamy", "en": "Payment received, let us begin", "it": "Pagamento ricevuto, cominciamo", "pb": "Opowiedz nam o sobie w krótkiej ankiecie i dodaj zdjęcia.", "eb": "Tell us about yourself in a short survey and add your photographs.", "ib": "Raccontaci di te in un breve questionario e aggiungi le foto."}'::jsonb end;
    perform public.notify(new.user_id, 'reading', jsonb_build_object('pl', x ->> 'pl', 'en', x ->> 'en', 'it', x ->> 'it'), jsonb_build_object('pl', x ->> 'pb', 'en', x ->> 'eb', 'it', x ->> 'ib'), case when new.kind = 'pack' then '/matrix/style' else '/account/style-consult?o=' || new.id end, 'matrix');
    perform public.mail_event('style', new.id || ':paid');
  end if;
  return new;
end $f$;
drop trigger if exists style_paid on public.style_orders; create trigger style_paid before insert or update of status on public.style_orders for each row execute function public.style_paid();
create or replace function public.points_refund() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if new.status in ('refunded','cancelled') and old.status is distinct from new.status then
    perform public.points_back(case tg_table_name when 'live_orders' then 'live:' when 'book_orders' then 'book:' when 'style_orders' then 'style:' else 'reading:' end || new.id, new.user_id);
  end if;
  return new;
end $f$;
drop trigger if exists points_refund on public.style_orders; create trigger points_refund after update of status on public.style_orders for each row execute function public.points_refund();

-- The client: her survey and photographs, the date she picks, dropping an order not yet paid.
create or replace function public.style_mine(p_id uuid, p_do text, p jsonb default '{}') returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); o public.style_orders; v_max int := least(80, greatest(4, coalesce(((select value from public.site_settings where key = 'style') ->> 'photos')::int, 40))); v_at timestamptz; x jsonb; v_who text;
begin
  select * into o from public.style_orders where id = p_id and user_id = u for update; if not found then raise exception 'missing'; end if;
  v_who := coalesce((select nullif(full_name, '') from public.profiles where id = u), o.email, '');
  if p_do = 'cancel' and o.status = 'pending' then update public.style_orders set status = 'cancelled' where id = o.id returning * into o; return to_jsonb(o); end if;
  if o.status <> 'paid' then raise exception 'state'; end if;
  if p_do in ('form','send') then
    if length((p -> 'form')::text) > 12000 or jsonb_typeof(coalesce(p -> 'photos', '[]')) <> 'array' or jsonb_array_length(coalesce(p -> 'photos', '[]')) > v_max then raise exception 'long'; end if;
    for x in select * from jsonb_array_elements(coalesce(p -> 'photos', '[]')) loop if coalesce(x ->> 'path', '') not like u::text || '/%' or length(x::text) > 1200 then raise exception 'photo'; end if; end loop;
    -- What the team has written beside a photograph stays with it.
    update public.style_orders set form = coalesce(p -> 'form', form), photos = coalesce((select jsonb_agg((n - 'v' - 'w') || coalesce((select jsonb_strip_nulls(jsonb_build_object('v', q -> 'v', 'w', q -> 'w')) from jsonb_array_elements(o.photos) q where q ->> 'path' = n ->> 'path' limit 1), '{}') order by ord) from jsonb_array_elements(coalesce(p -> 'photos', o.photos)) with ordinality as z(n, ord)), '[]'),
      step = case when p_do = 'send' and step = 'form' then case when kind = 'look' then 'work' else 'dates' end else step end, updated_at = now() where id = o.id returning * into o;
    if p_do = 'send' then perform public.admin_event('style', '#' || o.number || ' · ' || v_who, '/admin/style'); end if;
  elsif p_do = 'pick' and o.step in ('dates','set') then
    v_at := (p ->> 'at')::timestamptz; if v_at is null or v_at < now() or not (o.dates @> to_jsonb(array[p ->> 'at'])) then raise exception 'when'; end if;
    update public.style_orders set at = v_at, step = 'set', updated_at = now() where id = o.id returning * into o;
    perform public.admin_event('style', '#' || o.number || ' · ' || v_who || ' · ' || to_char(v_at at time zone 'Europe/Warsaw', 'DD/MM, HH24:MI'), '/admin/style');
    perform public.mail_event('style', o.id || ':set');
  else raise exception 'state'; end if;
  return to_jsonb(o);
end $f$;

create or replace function public.style_say(p_id uuid, p_body text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); o public.style_orders; m public.style_messages; v_team boolean;
begin
  select * into o from public.style_orders where id = p_id; if not found or (o.user_id is distinct from u and not public.style_team()) then raise exception 'missing'; end if;
  if o.status <> 'paid' then raise exception 'state'; end if;
  v_team := o.user_id is distinct from u;
  if not v_team and o.step = 'done' and o.support_until is not null and o.support_until < now() then raise exception 'late'; end if;
  if (select count(*) from public.style_messages where author = u and created_at > now() - interval '1 hour') >= 40 then raise exception 'too_many'; end if;
  insert into public.style_messages (order_id, author, team, body) values (o.id, u, v_team, left(trim(p_body), 2000)) returning * into m;
  if v_team then perform public.notify(o.user_id, 'reading', '{"pl": "Nowa wiadomość od stylistki", "en": "A new message from your stylist", "it": "Un nuovo messaggio dalla stilista"}', jsonb_build_object('pl', left(m.body, 140), 'en', left(m.body, 140), 'it', left(m.body, 140)), '/account/style-consult?o=' || o.id, 'mail');
  else perform public.admin_event('style', '#' || o.number || ' · ' || left(m.body, 100), '/admin/style'); end if;
  return to_jsonb(m);
end $f$;

-- The team: payment seen, dates, place, words beside the photographs, the written answer.
create or replace function public.style_do(p_id uuid, p_do text, p jsonb default '{}') returns jsonb language plpgsql security definer set search_path to '' as $f$
declare o public.style_orders; bal numeric; v_support int := least(90, greatest(0, coalesce(((select value from public.site_settings where key = 'style') ->> 'support')::int, 14)));
begin
  if not public.style_team() then raise exception 'not_allowed'; end if;
  select * into o from public.style_orders where id = p_id for update; if not found then raise exception 'missing'; end if;
  if p_do in ('paid','cancel','refund') and not public.is_admin() then raise exception 'not_allowed'; end if;
  if p_do = 'paid' and o.status = 'pending' then update public.style_orders set status = 'paid', handled_by = auth.uid() where id = o.id returning * into o;
  elsif p_do = 'cancel' and o.status = 'pending' then update public.style_orders set status = 'cancelled', handled_by = auth.uid() where id = o.id returning * into o;
  elsif p_do = 'refund' and o.status = 'paid' then
    update public.style_orders set status = 'refunded', handled_by = auth.uid() where id = o.id returning * into o;
    if o.is_test and o.price > 0 and coalesce(o.method, '') <> 'points' then
      if o.currency = 'EUR' then update public.test_wallets set eur = eur + o.price, updated_at = now() where user_id = o.user_id returning eur into bal; else update public.test_wallets set pln = pln + o.price, updated_at = now() where user_id = o.user_id returning pln into bal; end if;
      if bal is not null then insert into public.test_wallet_ledger (user_id, currency, delta, balance, reason, ref, method) values (o.user_id, o.currency, o.price, bal, 'refund', 'style:' || o.id, o.method); end if;
    end if;
  elsif o.status <> 'paid' then raise exception 'state';
  elsif p_do = 'take' then update public.style_orders set taken_by = case when taken_by = auth.uid() then null else auth.uid() end, updated_at = now() where id = o.id returning * into o;
  elsif p_do = 'dates' then
    if jsonb_typeof(p -> 'dates') <> 'array' or jsonb_array_length(p -> 'dates') not between 1 and 12 then raise exception 'when'; end if;
    update public.style_orders set dates = p -> 'dates', place = nullif(left(trim(coalesce(p ->> 'place', '')), 300), ''), at = null, step = 'dates', updated_at = now() where id = o.id returning * into o;
    perform public.notify(o.user_id, 'reading', '{"pl": "Wybierz termin", "en": "Choose a date", "it": "Scegli la data"}', '{"pl": "Stylistka zaproponowała kilka terminów.", "en": "Your stylist has proposed a few dates.", "it": "La stilista ti ha proposto alcune date."}', '/account/style-consult?o=' || o.id, 'clock');
    perform public.mail_event('style', o.id || ':dates');
  elsif p_do = 'photo' then
    update public.style_orders set photos = (select coalesce(jsonb_agg(case when x ->> 'path' = p ->> 'path' then (x - 'v' - 'w') || jsonb_strip_nulls(jsonb_build_object('v', case when p ->> 'v' in ('yes','maybe','no') then p ->> 'v' end, 'w', nullif(left(trim(coalesce(p ->> 'w', '')), 600), ''))) else x end order by ord), '[]') from jsonb_array_elements(o.photos) with ordinality as z(x, ord)), updated_at = now() where id = o.id returning * into o;
  elsif p_do in ('report','publish') then
    if length((p -> 'report')::text) > 60000 then raise exception 'long'; end if;
    update public.style_orders set report = coalesce(p -> 'report', report), step = case when p_do = 'publish' then 'done' when step in ('form','dates','set') then 'work' else step end, report_at = case when p_do = 'publish' then now() else report_at end,
      support_until = case when p_do = 'publish' and support_until is null then now() + make_interval(days => v_support) else support_until end, taken_by = coalesce(taken_by, auth.uid()), updated_at = now() where id = o.id returning * into o;
    if p_do = 'publish' then
      perform public.notify(o.user_id, 'reading', '{"pl": "Twój lookbook jest gotowy", "en": "Your lookbook is ready", "it": "Il tuo lookbook è pronto"}', '{"pl": "Zajrzyj, co zostaje, co zmienić i czego szukać.", "en": "See what stays, what changes and what to look for.", "it": "Guarda cosa resta, cosa cambiare e cosa cercare."}', '/account/style-consult?o=' || o.id, 'star');
      perform public.mail_event('style', o.id || ':ready');
    end if;
  else raise exception 'state'; end if;
  return to_jsonb(o);
end $f$;

-- Play money and Venus Points also for these orders.
do $do$ declare d text; begin
  d := pg_get_functiondef('public.test_pay(text,uuid,text,text)'::regprocedure);
  if d not like '%style_orders%' then
    d := replace(d, 'else raise exception ''kind''; end if;', 'elsif p_kind = ''style'' then' || chr(10) || '    select user_id, status, price, currency, is_test into owner, st, amt, cur, t from public.style_orders where id = p_id for update;' || chr(10) || '  else raise exception ''kind''; end if;');
    d := replace(d, 'elsif p_kind = ''book'' then update public.book_orders', 'elsif p_kind = ''style'' then update public.style_orders set status = ''paid'', method = left(p_method, 20), paid_at = now() where id = p_id;' || chr(10) || '  elsif p_kind = ''book'' then update public.book_orders'); execute d; end if;
  d := pg_get_functiondef('public.pay_points(text,uuid,boolean)'::regprocedure);
  if d not like '%style_orders%' then
    d := replace(d, '(''live'',''reading'',''book'')', '(''live'',''reading'',''book'',''style'')');
    d := replace(d, 'elsif p_kind = ''book'' then select', 'elsif p_kind = ''style'' then select user_id, status, points into v_owner, v_status, v_cost from public.style_orders where id = p_id for update;' || chr(10) || '  elsif p_kind = ''book'' then select');
    d := replace(d, 'elsif p_kind = ''book'' then update', 'elsif p_kind = ''style'' then update public.style_orders set status = ''paid'', method = ''points'', price = 0, consent_at = now(), paid_at = now() where id = p_id;' || chr(10) || '  elsif p_kind = ''book'' then update'); execute d; end if;
  d := pg_get_functiondef('public.account_join_tables()'::regprocedure);
  if d not like '%style_orders%' then execute replace(d, '(''client_words'', ''user_id'', '''')', '(''client_words'', ''user_id'', ''''), (''style_orders'', ''user_id'', ''readings'')'); end if;
  d := pg_get_functiondef('public.trials_collect()'::regprocedure);
  if d not like '%style_orders%' then execute replace(d, '''app_orders'', (select', '''style'', (select coalesce(jsonb_agg(to_jsonb(s) order by s.number), ''[]'') from public.style_orders s where s.is_test),' || chr(10) || '    ''app_orders'', (select'); end if;
  d := pg_get_functiondef('public.trials_clear(text[])'::regprocedure);
  if d not like '%style_orders%' then execute replace(d, 'if ''app_orders'' = any(p_what)', 'if ''style'' = any(p_what) then delete from public.style_orders where is_test; get diagnostics n = row_count; out := out || jsonb_build_object(''style'', n); end if;' || chr(10) || '  if ''app_orders'' = any(p_what)'); end if;
end $do$;

-- Who can call what.
do $do$ declare f text; begin
  foreach f in array array['style_team()','style_price()','matrix_pack()','style_order(text,text,text,text,jsonb,boolean)','style_mine(uuid,text,jsonb)','style_say(uuid,text)','style_do(uuid,text,jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon', f); execute format('grant execute on function public.%s to authenticated, service_role', f); end loop;
  grant execute on function public.style_price() to anon; grant execute on function public.matrix_pack() to anon;
  revoke all on function public.style_paid() from public, anon, authenticated;
end $do$;
grant select on public.style_orders, public.style_messages to authenticated;
notify pgrst, 'reload schema';

select 'OK: database aggiornato' as risultato, (select count(*) from information_schema.tables where table_schema = 'public' and table_name in ('style_orders','style_messages')) as tabelle_nuove, public.style_price() -> 'pack' as pacchetto;
