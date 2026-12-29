-- House of Venus · N102 (29/12/2026): the database step for the ideas H2–H6, H8, H11, H35–H39, H49–H51, H55, H58, H59.
-- New tables and columns, nothing is deleted. Safe to run twice.

-- 1. Answers in the Salon: also under the spread of the week («2026-W53-spread») and in the book club («2027-M01-q1»).
alter table public.week_answers drop constraint if exists week_answers_week_check;
alter table public.week_answers add constraint week_answers_week_check check (week ~ '^\d{4}-(W\d{2}(-spread)?|M\d{2}-q[1-3])$');

-- 2. The live table: moving a meeting, the waiting list, three readings at one price, the reading written by hand.
alter table public.live_tables add column if not exists moved int not null default 0;
create table if not exists public.live_packs (
  id uuid primary key default gen_random_uuid(), number bigint generated always as identity,
  user_id uuid references public.profiles(id) on delete set null, n int not null default 3 check (n between 2 and 12), used int not null default 0 check (used >= 0),
  pln numeric not null check (pln >= 0), eur numeric not null check (eur >= 0), points int not null default 0, price numeric not null default 0, currency text not null default 'PLN' check (currency in ('PLN','EUR')),
  method text check (char_length(method) <= 20), status text not null default 'pending' check (status in ('pending','paid','cancelled','refunded')), months int not null default 6,
  is_test boolean not null default false, consent_at timestamptz, created_at timestamptz not null default now(), paid_at timestamptz, expires_at timestamptz, handled_by uuid);
create index if not exists live_packs_user on public.live_packs (user_id, status);
alter table public.live_orders add column if not exists pack uuid references public.live_packs(id) on delete set null;
create table if not exists public.live_waits (
  id uuid primary key default gen_random_uuid(), user_id uuid not null unique references public.profiles(id) on delete cascade, reader uuid references public.profiles(id) on delete set null,
  days int[] not null default '{}', part text not null default 'any' check (part in ('any','morning','afternoon','evening')), created_at timestamptz not null default now(), told_at timestamptz);
create table if not exists public.hand_letters (
  id uuid primary key default gen_random_uuid(), number bigint generated always as identity, user_id uuid references public.profiles(id) on delete set null, reading_id uuid references public.readings(id) on delete set null,
  address jsonb not null default '{}', note text check (char_length(note) <= 600), lang text not null default 'pl', pln numeric not null, eur numeric not null, currency text not null default 'PLN' check (currency in ('PLN','EUR')), price numeric not null default 0,
  status text not null default 'pending' check (status in ('pending','paid','writing','sent','cancelled')), tracking text check (char_length(tracking) <= 200), is_test boolean not null default false, consent_at timestamptz, created_at timestamptz not null default now(), paid_at timestamptz, sent_at timestamptz);
alter table public.live_packs enable row level security; alter table public.live_waits enable row level security; alter table public.hand_letters enable row level security;
drop policy if exists "live packs: read" on public.live_packs; create policy "live packs: read" on public.live_packs for select to authenticated using (user_id = (select auth.uid()) or (select public.can_read_cards()));
drop policy if exists "live waits: own" on public.live_waits; create policy "live waits: own" on public.live_waits for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "live waits: team" on public.live_waits; create policy "live waits: team" on public.live_waits for select to authenticated using ((select public.can_read_cards()));
drop policy if exists "hand letters: read" on public.hand_letters; create policy "hand letters: read" on public.hand_letters for select to authenticated using (user_id = (select auth.uid()) or (select public.can_read_cards()));

create or replace function public.live_pack_price() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare s jsonb := coalesce((select value -> 'price' from public.site_settings where key = 'live'), '{}'::jsonb); p jsonb := coalesce(s -> 'pack', '{}'::jsonb); one jsonb := public.live_price(false); v_n int; v_pln numeric;
begin
  if (one ->> 'free')::boolean or coalesce((p ->> 'on')::boolean, true) = false or not public.feature_on('livePack') then return jsonb_build_object('on', false); end if;
  v_n := least(12, greatest(2, coalesce((p ->> 'n')::int, 3)));
  v_pln := coalesce(nullif((p ->> 'pln')::numeric, 0), round((one ->> 'pln')::numeric * v_n * 0.85));
  return jsonb_build_object('on', true, 'n', v_n, 'months', least(24, greatest(1, coalesce((p ->> 'months')::int, 6))), 'pln', v_pln, 'eur', coalesce(nullif((p ->> 'eur')::numeric, 0), ceil(v_pln / public.eur_rate())), 'points', public.points_cost('live', v_pln, 'livePack'), 'one', one);
end $f$;

create or replace function public.live_pack_buy(p_method text default 'transfer', p_currency text default 'PLN', p_consent boolean default false) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); p jsonb := public.live_pack_price(); k public.live_packs; v_test boolean; v_cost int; bal int;
begin
  if u is null then raise exception 'auth_required'; end if;
  if (select blocked from public.profiles where id = u) then raise exception 'blocked'; end if;
  if not (p ->> 'on')::boolean then raise exception 'off'; end if;
  if not coalesce(p_consent, false) then raise exception 'consent'; end if;
  if public.emergency_on('pay') and not public.is_staff() then raise exception 'house_closed_pay'; end if;
  if exists (select 1 from public.live_packs where user_id = u and status = 'paid' and used < n and expires_at > now()) then raise exception 'already'; end if;
  update public.live_packs set status = 'cancelled' where user_id = u and status = 'pending';
  v_test := coalesce(public.is_tester(u, 'site'), false); v_cost := coalesce((p ->> 'points')::int, 0);
  insert into public.live_packs (user_id, n, months, pln, eur, points, price, currency, method, is_test, consent_at)
  values (u, (p ->> 'n')::int, (p ->> 'months')::int, (p ->> 'pln')::numeric, (p ->> 'eur')::numeric, v_cost, case when p_currency = 'EUR' then (p ->> 'eur')::numeric else (p ->> 'pln')::numeric end, case when p_currency = 'EUR' then 'EUR' else 'PLN' end, case when p_method in ('blik','points') then p_method else 'transfer' end, v_test, now()) returning * into k;
  if p_method = 'points' then
    if not public.points_on('live') or v_cost <= 0 then raise exception 'method'; end if;
    update public.app_profiles set credits = credits - v_cost, updated_at = now() where id = u and credits >= v_cost returning credits into bal;
    if bal is null then raise exception 'credits'; end if;
    insert into public.app_ledger (user_id, delta, balance, reason, ref) values (u, -v_cost, bal, 'pay', 'pack:' || k.id);
  end if;
  if p_method = 'points' or v_test then
    update public.live_packs set status = 'paid', method = case when p_method = 'points' then 'points' else 'test' end, price = case when p_method = 'points' then 0 else price end, paid_at = now(), expires_at = now() + make_interval(months => months) where id = k.id returning * into k;
  else perform public.admin_event('live', 'Pack · ' || k.number, '/admin/astro/live'); end if;
  return to_jsonb(k);
end $f$;

create or replace function public.live_pack_do(p_id uuid, p_do text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare k public.live_packs;
begin
  select * into k from public.live_packs where id = p_id for update; if not found then raise exception 'missing'; end if;
  if p_do = 'cancel' and k.status = 'pending' and (k.user_id = auth.uid() or public.is_admin()) then update public.live_packs set status = 'cancelled' where id = k.id returning * into k; return to_jsonb(k); end if;
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  if p_do = 'paid' and k.status = 'pending' then
    update public.live_packs set status = 'paid', paid_at = now(), expires_at = now() + make_interval(months => months), handled_by = auth.uid() where id = k.id returning * into k;
    perform public.notify(k.user_id, 'reading', jsonb_build_object('pl', 'Twoje czytania czekają', 'en', 'Your readings are ready', 'it', 'Le tue letture ti aspettano'), jsonb_build_object('pl', 'Liczba czytań: ' || k.n || '. Ważne do ' || to_char(k.expires_at, 'DD.MM.YYYY') || '.', 'en', 'Readings: ' || k.n || '. Valid until ' || to_char(k.expires_at, 'DD/MM/YYYY') || '.', 'it', 'Letture: ' || k.n || '. Valide fino al ' || to_char(k.expires_at, 'DD/MM/YYYY') || '.'), '/tarot/live', 'tarot');
  elsif p_do = 'refund' and k.status = 'paid' then
    update public.live_packs set status = 'refunded', handled_by = auth.uid() where id = k.id returning * into k;
    if k.method = 'points' then perform public.points_back('pack:' || k.id, k.user_id); end if;
  else raise exception 'state'; end if;
  return to_jsonb(k);
end $f$;

-- A reading at the table is taken from the three already paid, when there are some.
create or replace function public.live_charge(t public.live_tables) returns boolean language plpgsql security definer set search_path to '' as $f$
declare p jsonb := public.live_price(coalesce((t.state ->> 'pair')::boolean, false)); v_test boolean := coalesce(public.is_tester(t.host, 'site'), false); v_pack uuid;
begin
  if t.kind <> 'reader' or t.host is null or (p ->> 'free')::boolean then return false; end if;
  if exists (select 1 from public.profiles where id = t.host and (role in ('admin','astrologer') or 'reader' = any (coalesce(desks, '{}')))) then return false; end if;
  if exists (select 1 from public.live_orders where table_id = t.id and status in ('pending','paid')) then return public.live_due(t.id); end if;
  if not coalesce((t.state ->> 'pair')::boolean, false) then
    select id into v_pack from public.live_packs where user_id = t.host and status = 'paid' and used < n and expires_at > now() order by expires_at limit 1 for update;
    if v_pack is not null then
      update public.live_packs set used = used + 1 where id = v_pack;
      insert into public.live_orders (table_id, code, user_id, pln, eur, points, price, is_test, status, method, paid_at, pack) values (t.id, t.code, t.host, (p ->> 'pln')::numeric, (p ->> 'eur')::numeric, 0, 0, v_test, 'paid', 'pack', now(), v_pack);
      return false;
    end if;
  end if;
  insert into public.live_orders (table_id, code, user_id, pln, eur, points, price, is_test) values (t.id, t.code, t.host, (p ->> 'pln')::numeric, (p ->> 'eur')::numeric, (p ->> 'points')::int, (p ->> 'pln')::numeric, v_test);
  if v_test and not coalesce(public.test_simulates(t.host), false) then update public.live_orders set status = 'paid', method = 'test', paid_at = now() where table_id = t.id and status = 'pending'; return false; end if;
  return true;
end $f$;
create or replace function public.live_shut() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if new.status = 'closed' and old.status in ('pay','ask','wait','open') and jsonb_array_length(coalesce(new.state -> 'cards', '[]'::jsonb)) = 0 and jsonb_array_length(coalesce(new.state -> 'past', '[]'::jsonb)) = 0 then
    update public.live_orders set status = 'cancelled' where table_id = new.id and status = 'pending';
    -- A reading of the three goes back among them.
    update public.live_packs k set used = greatest(0, k.used - 1) from public.live_orders o where o.table_id = new.id and o.status = 'paid' and o.method = 'pack' and k.id = o.pack;
    update public.live_orders set status = 'refunded' where table_id = new.id and status = 'paid' and (is_test or coalesce(method, '') in ('points','gift','test','pack'));
    update public.live_orders set refund_due = true where table_id = new.id and status = 'paid' and not refund_due;
    if found then perform public.admin_event('live', 'Refund · ' || new.code, '/admin/astro/live'); end if;
  end if;
  return new;
end $f$;

create or replace function public.live_move(p_code text, p_at timestamptz) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); t public.live_tables; m jsonb := coalesce((select value -> 'shift' from public.site_settings where key = 'live'), '{}'::jsonb); v_hours int := greatest(1, coalesce((m ->> 'hours')::int, 24)); v_times int := greatest(1, coalesce((m ->> 'times')::int, 2)); v_who text; v_when text; v_was text;
begin
  if u is null then raise exception 'auth_required'; end if;
  if not public.feature_on('liveMove') then raise exception 'off'; end if;
  select * into t from public.live_tables where code = upper(trim(p_code)) and kind = 'reader' and host = u for update; if not found then raise exception 'missing'; end if;
  if t.status not in ('ask','wait') or t.at is null then raise exception 'state'; end if;
  if t.at < now() + make_interval(hours => v_hours) then raise exception 'late'; end if;
  if t.moved >= v_times then raise exception 'times'; end if;
  if p_at is null or p_at = t.at or not exists (select 1 from jsonb_array_elements(public.live_slots(90, coalesce(t.reader, t.wish))) x where (x ->> 'at')::timestamptz = p_at) then raise exception 'when'; end if;
  v_was := to_char(t.at at time zone 'Europe/Warsaw', 'DD/MM, HH24:MI'); v_when := to_char(p_at at time zone 'Europe/Warsaw', 'DD/MM, HH24:MI');
  update public.live_tables set at = p_at, moved = moved + 1, told_at = null where id = t.id returning * into t;
  v_who := coalesce((select nullif(full_name, '') from public.profiles where id = u), '');
  if t.reader is not null then insert into public.notifications (user_id, kind, title, body, href, icon) values (t.reader, 'house', jsonb_build_object('pl', 'Termin przeniesiony', 'en', 'A meeting has moved', 'it', 'Appuntamento spostato'), (select jsonb_build_object('pl', x, 'en', x, 'it', x) from (select v_who || ' · ' || v_was || ' → ' || v_when x) y), '/desk/reader/live', 'tarot'); end if;
  perform public.admin_event('live', v_who || ' · ' || v_was || ' → ' || v_when, '/desk/reader/live');
  return jsonb_build_object('ok', true, 'at', t.at, 'left', v_times - t.moved);
end $f$;

-- What the lobby needs to know in one call: how much can still be moved, her three readings, her place on the waiting list.
create or replace function public.live_extra() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare u uuid := auth.uid(); m jsonb := coalesce((select value -> 'shift' from public.site_settings where key = 'live'), '{}'::jsonb);
begin
  return jsonb_build_object('move', jsonb_build_object('on', public.feature_on('liveMove'), 'hours', greatest(1, coalesce((m ->> 'hours')::int, 24)), 'times', greatest(1, coalesce((m ->> 'times')::int, 2))),
    'moved', coalesce((select jsonb_object_agg(code, moved) from public.live_tables where host = u and kind = 'reader' and status in ('ask','wait')), '{}'::jsonb), 'pack', public.live_pack_price(),
    'mine', (select to_jsonb(k) from public.live_packs k where k.user_id = u and ((k.status = 'paid' and k.used < k.n and k.expires_at > now()) or (k.status = 'pending' and k.created_at > now() - interval '14 days')) order by (k.status = 'paid') desc, k.created_at desc limit 1),
    'wait', (select to_jsonb(w) from public.live_waits w where w.user_id = u));
end $f$;

create or replace function public.live_freed() returns trigger language plpgsql security definer set search_path to '' as $f$
declare w record; v_part text; v_when text; v_d int;
begin
  if old.kind <> 'reader' or old.at is null or old.at < now() + interval '45 minutes' or old.status not in ('ask','wait') or (new.status = old.status and new.at is not distinct from old.at) or new.status = 'open' then return new; end if;
  if not public.feature_on('liveWaitlist') then return new; end if;
  v_d := extract(dow from old.at at time zone 'Europe/Warsaw')::int; v_part := case when extract(hour from old.at at time zone 'Europe/Warsaw') < 13 then 'morning' when extract(hour from old.at at time zone 'Europe/Warsaw') < 18 then 'afternoon' else 'evening' end; v_when := to_char(old.at at time zone 'Europe/Warsaw', 'DD/MM, HH24:MI');
  for w in select * from public.live_waits x where x.user_id is distinct from old.host and (x.reader is null or x.reader = coalesce(old.reader, old.wish)) and (x.part = 'any' or x.part = v_part) and (x.days = '{}' or v_d = any(x.days)) and (x.told_at is null or x.told_at < now() - interval '12 hours') order by x.created_at limit 5 loop
    perform public.notify(w.user_id, 'reading', jsonb_build_object('pl', 'Zwolniło się miejsce przy stole', 'en', 'A place at the table is free', 'it', 'Si è liberato un posto al tavolo'), jsonb_build_object('pl', v_when || ' (Warszawa). Miejsce dostaje pierwsza osoba, która je zajmie.', 'en', v_when || ' (Warsaw). It goes to whoever books first.', 'it', v_when || ' (Varsavia). Va a chi lo prenota per primo.'), '/tarot/live', 'tarot');
    update public.live_waits set told_at = now() where id = w.id;
  end loop;
  return new;
exception when others then raise warning 'live_freed: %', sqlerrm; return new; end $f$;
drop trigger if exists live_freed on public.live_tables; create trigger live_freed after update of status, at on public.live_tables for each row execute function public.live_freed();

create or replace function public.hand_letter_price() returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object('on', public.feature_yes('handLetter'), 'pln', p, 'eur', coalesce(nullif((h ->> 'eur')::numeric, 0), ceil(p / public.eur_rate()))) from (select h, coalesce(nullif((h ->> 'pln')::numeric, 0), 89) p from (select coalesce((select value -> 'hand' from public.site_settings where key = 'live'), '{}'::jsonb) h) a) b $f$;
create or replace function public.hand_letter_ask(p_reading uuid, p_address jsonb, p_note text default null, p_lang text default 'pl', p_currency text default 'PLN', p_consent boolean default false) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); p jsonb := public.hand_letter_price(); h public.hand_letters; v_test boolean;
begin
  if u is null then raise exception 'auth_required'; end if;
  if not (p ->> 'on')::boolean then raise exception 'off'; end if;
  if not coalesce(p_consent, false) then raise exception 'consent'; end if;
  if not exists (select 1 from public.readings where id = p_reading and user_id = u and coalesce(body, '') <> '') then raise exception 'missing'; end if;
  if exists (select 1 from public.hand_letters where reading_id = p_reading and status <> 'cancelled') then raise exception 'already'; end if;
  if length(coalesce(p_address ->> 'name', '')) < 2 or length(coalesce(p_address ->> 'street', '')) < 3 or length(coalesce(p_address ->> 'city', '')) < 2 or length(p_address::text) > 1200 then raise exception 'address'; end if;
  v_test := coalesce(public.is_tester(u, 'site'), false);
  insert into public.hand_letters (user_id, reading_id, address, note, lang, pln, eur, currency, price, is_test, consent_at, status, paid_at)
  values (u, p_reading, p_address, nullif(left(trim(coalesce(p_note, '')), 600), ''), case when p_lang in ('pl','en','it') then p_lang else 'pl' end, (p ->> 'pln')::numeric, (p ->> 'eur')::numeric, case when p_currency = 'EUR' then 'EUR' else 'PLN' end, case when p_currency = 'EUR' then (p ->> 'eur')::numeric else (p ->> 'pln')::numeric end, v_test, now(), case when v_test then 'paid' else 'pending' end, case when v_test then now() end) returning * into h;
  perform public.admin_event('reading', 'Letter · ' || h.number, '/admin/astro/live');
  return to_jsonb(h);
end $f$;
create or replace function public.hand_letter_do(p_id uuid, p_do text, p_tracking text default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare h public.hand_letters;
begin
  select * into h from public.hand_letters where id = p_id for update; if not found then raise exception 'missing'; end if;
  if p_do = 'cancel' and h.status = 'pending' and (h.user_id = auth.uid() or public.is_admin()) then update public.hand_letters set status = 'cancelled' where id = h.id returning * into h; return to_jsonb(h); end if;
  if not public.can_read_cards() then raise exception 'not_allowed'; end if;
  if p_do = 'paid' and h.status = 'pending' and public.is_admin() then update public.hand_letters set status = 'paid', paid_at = now() where id = h.id returning * into h;
  elsif p_do = 'writing' and h.status = 'paid' then update public.hand_letters set status = 'writing' where id = h.id returning * into h;
  elsif p_do = 'sent' and h.status in ('paid','writing') then
    update public.hand_letters set status = 'sent', sent_at = now(), tracking = nullif(left(trim(coalesce(p_tracking, '')), 200), '') where id = h.id returning * into h;
    perform public.notify(h.user_id, 'reading', jsonb_build_object('pl', 'Twój list jest w drodze', 'en', 'Your letter is on its way', 'it', 'La tua lettera è in viaggio'), jsonb_build_object('pl', coalesce('Przesyłka: ' || h.tracking, 'Szukaj koperty z pieczęcią.'), 'en', coalesce('Tracking: ' || h.tracking, 'Look for an envelope with a seal.'), 'it', coalesce('Spedizione: ' || h.tracking, 'Cerca una busta con il sigillo.')), '/account/readings', 'mail');
  else raise exception 'state'; end if;
  return to_jsonb(h);
end $f$;

-- 3. The shop: the story of a piece in four photos, an offer for the price, «I like it, but in another size».
alter table public.products add column if not exists tale jsonb not null default '[]';
alter table public.discount_codes add column if not exists only_product uuid references public.products(id) on delete cascade;
create table if not exists public.piece_offers (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade,
  price numeric not null check (price > 0), currency text not null default 'PLN' check (currency in ('PLN','EUR')), note text check (char_length(note) <= 300), status text not null default 'open' check (status in ('open','counter','yes','no','dropped')),
  counter numeric check (counter > 0), words text check (char_length(words) <= 300), code text, until timestamptz, created_at timestamptz not null default now(), answered_at timestamptz, by_user uuid);
create index if not exists piece_offers_product on public.piece_offers (product_id, status); create index if not exists piece_offers_user on public.piece_offers (user_id, created_at desc);
create unique index if not exists piece_offers_one_open on public.piece_offers (product_id, user_id) where status in ('open','counter');
create table if not exists public.size_wishes (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade,
  size text not null check (char_length(size) between 1 and 20), note text check (char_length(note) <= 200), done boolean not null default false, created_at timestamptz not null default now(), unique (product_id, user_id));
alter table public.piece_offers enable row level security; alter table public.size_wishes enable row level security;
create or replace function public.shop_team() returns boolean language sql stable security definer set search_path to '' as $f$ select public.has_role(array['shop_manager']::public.app_role[]) or public.has_scope('shop') $f$;
drop policy if exists "offers: read" on public.piece_offers; create policy "offers: read" on public.piece_offers for select to authenticated using (user_id = (select auth.uid()) or (select public.shop_team()));
drop policy if exists "size wishes: own" on public.size_wishes; create policy "size wishes: own" on public.size_wishes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "size wishes: team" on public.size_wishes; create policy "size wishes: team" on public.size_wishes for all to authenticated using ((select public.shop_team())) with check ((select public.shop_team()));

create or replace function public.offer_rules() returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object('on', public.feature_on('pieceOffer'), 'min', least(95, greatest(10, coalesce((o ->> 'min')::int, 70))), 'days', least(14, greatest(1, coalesce((o ->> 'days')::int, 2))), 'per', least(10, greatest(1, coalesce((o ->> 'per')::int, 3)))) from (select coalesce((select value from public.site_settings where key = 'offers'), '{}'::jsonb) o) a $f$;
create or replace function public.offer_make(p_product uuid, p_price numeric, p_currency text default 'PLN', p_note text default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); r jsonb := public.offer_rules(); p public.products; v_now numeric; o public.piece_offers;
begin
  if u is null then raise exception 'auth_required'; end if;
  if (select blocked from public.profiles where id = u) then raise exception 'blocked'; end if;
  if not (r ->> 'on')::boolean then raise exception 'off'; end if;
  if p_currency not in ('PLN','EUR') then raise exception 'currency'; end if;
  select * into p from public.products where id = p_product; if p.id is null or p.status <> 'available' then raise exception 'gone'; end if;
  v_now := public.piece_price(p, p_currency, case when p_currency = 'EUR' then public.eur_rate() else 1 end);
  if p_price is null or p_price >= v_now then raise exception 'high'; end if;
  if p_price < v_now * (r ->> 'min')::int / 100.0 then raise exception 'low'; end if;
  if exists (select 1 from public.piece_offers where product_id = p.id and user_id = u and status in ('open','counter')) then raise exception 'already'; end if;
  if (select count(*) from public.piece_offers where product_id = p.id and user_id = u) >= (r ->> 'per')::int or (select count(*) from public.piece_offers where user_id = u and created_at > now() - interval '1 day') >= 10 then raise exception 'times'; end if;
  insert into public.piece_offers (product_id, user_id, price, currency, note) values (p.id, u, round(p_price, 2), p_currency, nullif(left(trim(coalesce(p_note, '')), 300), '')) returning * into o;
  perform public.admin_event('question', p.title || ' · ' || trim(to_char(o.price, 'FM999999990')) || ' ' || o.currency, '/admin/offers');
  return to_jsonb(o);
end $f$;
create or replace function public.offer_do(p_id uuid, p_do text, p_price numeric default null, p_words text default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); o public.piece_offers; p public.products; r jsonb := public.offer_rules(); v_rate numeric; v_deal numeric; v_now numeric; v_code text; v_until timestamptz;
begin
  select * into o from public.piece_offers where id = p_id for update; if not found then raise exception 'missing'; end if;
  select * into p from public.products where id = o.product_id for update;
  v_rate := case when o.currency = 'EUR' then public.eur_rate() else 1 end; v_now := public.piece_price(p, o.currency, v_rate); v_until := now() + make_interval(days => (r ->> 'days')::int);
  if p_do = 'drop' and o.user_id = u and o.status in ('open','counter') then update public.piece_offers set status = 'dropped', answered_at = now() where id = o.id returning * into o; return to_jsonb(o); end if;
  if p_do = 'take' and o.user_id = u and o.status = 'counter' then v_deal := o.counter; if o.until < now() then raise exception 'late'; end if;
  elsif not public.shop_team() then raise exception 'not_allowed';
  elsif p_do = 'no' and o.status in ('open','counter') then
    update public.piece_offers set status = 'no', words = nullif(left(trim(coalesce(p_words, '')), 300), ''), answered_at = now(), by_user = u where id = o.id returning * into o;
    perform public.notify(o.user_id, 'house', jsonb_build_object('pl', 'Tym razem nie możemy', 'en', 'Not this time', 'it', 'Questa volta non possiamo'), jsonb_build_object('pl', coalesce(o.words, public.piece_title(p, 'pl') || ' zostaje w swojej cenie.'), 'en', coalesce(o.words, public.piece_title(p, 'en') || ' stays at its price.'), 'it', coalesce(o.words, public.piece_title(p, 'it') || ' resta al suo prezzo.')), '/shop/' || p.slug, 'bag');
    return to_jsonb(o);
  elsif p_do = 'counter' and o.status = 'open' then
    if p_price is null or p_price <= o.price or p_price >= v_now then raise exception 'price'; end if;
    update public.piece_offers set status = 'counter', counter = round(p_price, 2), words = nullif(left(trim(coalesce(p_words, '')), 300), ''), answered_at = now(), until = v_until, by_user = u where id = o.id returning * into o;
    perform public.notify(o.user_id, 'house', jsonb_build_object('pl', 'Mamy dla Ciebie inną cenę', 'en', 'We have another price for you', 'it', 'Abbiamo un altro prezzo per te'), (select jsonb_build_object('pl', public.piece_title(p, 'pl') || x, 'en', public.piece_title(p, 'en') || x, 'it', public.piece_title(p, 'it') || x) from (select ': ' || trim(to_char(o.counter, 'FM999999990')) || ' ' || o.currency x) y), '/shop/' || p.slug, 'bag');
    return to_jsonb(o);
  elsif p_do = 'yes' and o.status = 'open' then v_deal := o.price;
  else raise exception 'state'; end if;
  if p.status <> 'available' then raise exception 'gone'; end if;
  -- The price agreed becomes a code only for her, only for this piece, used once; the piece waits for her until it expires.
  v_code := 'VENUS-' || upper(substr(md5(gen_random_uuid()::text), 1, 8));
  insert into public.discount_codes (code, kind, value, min_subtotal, starts_at, ends_at, max_uses, per_user, active, only_user, only_product, source, note)
  values (v_code, 'fixed', greatest(0, round((v_now - v_deal) * v_rate, 2)), 0, now(), v_until, 1, 1, true, o.user_id, p.id, 'manual', 'offer:' || o.id);
  update public.piece_offers set status = 'yes', code = v_code, until = v_until, answered_at = now(), by_user = case when p_do = 'yes' then u else by_user end, words = coalesce(nullif(left(trim(coalesce(p_words, '')), 300), ''), words) where id = o.id returning * into o;
  if not exists (select 1 from public.piece_holds where product_id = p.id and expires_at > now() and user_id <> o.user_id) then
    delete from public.piece_holds where product_id = p.id; insert into public.piece_holds (product_id, user_id, expires_at) values (p.id, o.user_id, v_until);
  end if;
  if p_do = 'yes' then perform public.notify(o.user_id, 'house', jsonb_build_object('pl', 'Zgoda, ta cena jest Twoja', 'en', 'Agreed: the price is yours', 'it', 'D''accordo, il prezzo è tuo'), jsonb_build_object('pl', public.piece_title(p, 'pl') || '. Kod ' || v_code || ', ważny do ' || to_char(v_until at time zone 'Europe/Warsaw', 'DD.MM, HH24:MI') || '.', 'en', public.piece_title(p, 'en') || '. Code ' || v_code || ', valid until ' || to_char(v_until at time zone 'Europe/Warsaw', 'DD/MM, HH24:MI') || '.', 'it', public.piece_title(p, 'it') || '. Codice ' || v_code || ', valido fino al ' || to_char(v_until at time zone 'Europe/Warsaw', 'DD/MM, HH24:MI') || '.'), '/shop/' || p.slug, 'bag');
  else perform public.admin_event('question', p.title || ' · OK', '/admin/offers'); end if;
  return to_jsonb(o);
end $f$;
-- A code made for one piece works only when that piece is in the bag.
do $do$ declare d text; begin
  d := pg_get_functiondef('public.place_order(uuid[],jsonb,text,text,text,text)'::regprocedure);
  if d not like '%only_product%' then execute replace(d, 'if v_kind = ''shipping'' then v_shipping := 0;', 'if exists (select 1 from public.discount_codes dc where dc.id = v_code_id and dc.only_product is not null and not (dc.only_product = any(p_product_ids))) then raise exception ''code_invalid''; end if;' || chr(10) || '    if v_kind = ''shipping'' then v_shipping := 0;'); end if;
  d := pg_get_functiondef('public.check_discount(text,uuid[],text)'::regprocedure);
  if d not like '%only_product%' then execute replace(d, 'return jsonb_build_object(''code'', v_code,', 'if v_error is null and exists (select 1 from public.discount_codes dc where dc.code = v_code and dc.only_product is not null and not (dc.only_product = any(p_product_ids))) then v_error := ''invalid''; v_amount := 0; end if;' || chr(10) || '  return jsonb_build_object(''code'', v_code,'); end if;
end $do$;

-- 4. Salon and Journal: most saved of the week, a question to the editors, the words of the clients.
create or replace function public.most_saved(p_days int default 7, p_n int default 8) returns jsonb language sql stable security definer set search_path to '' as $f$
  with w as (select product_id, count(*) n, count(*) filter (where created_at > now() - make_interval(days => p_days)) k from public.wishlist group by 1), a as (select ref, count(*) n, count(*) filter (where created_at > now() - make_interval(days => p_days)) k from public.member_items where kind = 'article' group by 1)
  select jsonb_build_object('pieces', coalesce((select jsonb_agg(x.slug order by x.k desc, x.n desc) from (select p.slug, w.k, w.n from w join public.products p on p.id = w.product_id and p.status in ('available','reserved') order by w.k desc, w.n desc limit least(20, p_n)) x), '[]'::jsonb),
    'articles', coalesce((select jsonb_agg(x.ref order by x.k desc, x.n desc) from (select a.ref, a.k, a.n from a join public.articles r on r.slug = a.ref and r.status = 'published' order by a.k desc, a.n desc limit least(20, p_n)) x), '[]'::jsonb)) $f$;
create table if not exists public.editor_questions (
  id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles(id) on delete set null, name text check (char_length(name) <= 40), body text not null check (char_length(body) between 10 and 600), locale text not null default 'pl',
  status text not null default 'new' check (status in ('new','chosen','answered','hidden')), answer jsonb not null default '{}', article_id uuid references public.articles(id) on delete set null, created_at timestamptz not null default now(), answered_at timestamptz);
create table if not exists public.client_words (
  id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles(id) on delete cascade, src text not null default 'other' check (src in ('review','message','reading','letter','other')), src_id text, quote text not null check (char_length(quote) between 5 and 400),
  lang text not null default 'pl', tr jsonb not null default '{}', name text check (char_length(name) <= 40), state text not null default 'asked' check (state in ('asked','yes','no','hidden')), sort int not null default 100, asked_at timestamptz not null default now(), answered_at timestamptz);
alter table public.editor_questions enable row level security; alter table public.client_words enable row level security;
create or replace function public.editor_team() returns boolean language sql stable security definer set search_path to '' as $f$ select public.has_role(array['editor']::public.app_role[]) or public.has_scope('social') $f$;
drop policy if exists "eq: read" on public.editor_questions; create policy "eq: read" on public.editor_questions for select using (status = 'answered' or user_id = (select auth.uid()) or (select public.editor_team()));
drop policy if exists "eq: write" on public.editor_questions; create policy "eq: write" on public.editor_questions for insert to authenticated with check (user_id = (select auth.uid()) and status = 'new' and article_id is null and answer = '{}'::jsonb and (select public.can_post()));
drop policy if exists "eq: team" on public.editor_questions; create policy "eq: team" on public.editor_questions for update to authenticated using ((select public.editor_team())) with check ((select public.editor_team()));
drop policy if exists "eq: delete" on public.editor_questions; create policy "eq: delete" on public.editor_questions for delete to authenticated using (user_id = (select auth.uid()) or (select public.editor_team()));
drop policy if exists "cw: read" on public.client_words; create policy "cw: read" on public.client_words for select using (state = 'yes' or user_id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists "cw: team" on public.client_words; create policy "cw: team" on public.client_words for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create or replace function public.editor_question_out() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if tg_op = 'INSERT' then perform public.admin_event('question', left(new.body, 120), '/admin/journal/ideas'); return new; end if;
  if new.status = 'answered' and old.status <> 'answered' then new.answered_at := now(); if new.user_id is not null then perform public.notify(new.user_id, 'house', jsonb_build_object('pl', 'Redakcja odpowiada', 'en', 'The editors answer', 'it', 'La redazione risponde'), jsonb_build_object('pl', left(new.body, 120), 'en', left(new.body, 120), 'it', left(new.body, 120)), '/journal/ask', 'journal'); end if; end if;
  return new;
end $f$;
drop trigger if exists editor_question_in on public.editor_questions; create trigger editor_question_in after insert on public.editor_questions for each row execute function public.editor_question_out();
drop trigger if exists editor_question_out on public.editor_questions; create trigger editor_question_out before update on public.editor_questions for each row execute function public.editor_question_out();
create or replace function public.word_ask(p_user uuid, p_quote text, p_src text default 'other', p_src_id text default null, p_lang text default 'pl') returns jsonb language plpgsql security definer set search_path to '' as $f$
declare w public.client_words;
begin
  if not public.is_staff() then raise exception 'not_allowed'; end if;
  if p_user is null then raise exception 'missing'; end if;
  insert into public.client_words (user_id, quote, src, src_id, lang) values (p_user, left(trim(p_quote), 400), p_src, p_src_id, case when p_lang in ('pl','en','it') then p_lang else 'pl' end) returning * into w;
  perform public.notify(p_user, 'house', jsonb_build_object('pl', 'Czy możemy zacytować Twoje słowa?', 'en', 'May we quote your words?', 'it', 'Possiamo citare le tue parole?'), jsonb_build_object('pl', '«' || left(w.quote, 160) || '»', 'en', '«' || left(w.quote, 160) || '»', 'it', '«' || left(w.quote, 160) || '»'), '/account/words', 'heart');
  return to_jsonb(w);
end $f$;
create or replace function public.word_answer(p_id uuid, p_yes boolean, p_name text default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare w public.client_words;
begin
  update public.client_words set state = case when p_yes then 'yes' else 'no' end, name = nullif(left(trim(coalesce(p_name, '')), 40), ''), answered_at = now() where id = p_id and user_id = auth.uid() and state <> 'hidden' returning * into w;
  if not found then raise exception 'missing'; end if;
  return to_jsonb(w);
end $f$;

-- 5. The notebook of the shop: every day in one line.
create or replace function public.shop_days(p_days int default 14) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if not public.is_staff() then raise exception 'not_allowed'; end if;
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.d desc) from (
    select g.d, (select count(*) from public.orders o where (o.created_at at time zone 'Europe/Warsaw')::date = g.d and o.status not in ('cancelled') and not coalesce(o.is_test, false)) orders,
      (select coalesce(sum(o.total * case when o.currency = 'EUR' then coalesce(o.fx_rate, public.eur_rate()) else 1 end), 0)::int from public.orders o where (o.created_at at time zone 'Europe/Warsaw')::date = g.d and o.status not in ('cancelled') and not coalesce(o.is_test, false)) pln,
      (select coalesce(jsonb_agg(i.title), '[]'::jsonb) from public.order_items i join public.orders o on o.id = i.order_id where (o.created_at at time zone 'Europe/Warsaw')::date = g.d and o.status not in ('cancelled') and not coalesce(o.is_test, false)) sold,
      (select count(*) from public.readings r where (r.created_at at time zone 'Europe/Warsaw')::date = g.d and not coalesce(r.is_test, false)) readings, (select count(*) from public.readings r where (r.body_at at time zone 'Europe/Warsaw')::date = g.d) written,
      (select count(*) from public.live_tables t where t.kind = 'reader' and (t.opened_at at time zone 'Europe/Warsaw')::date = g.d) live, (select count(*) from public.contact_messages m where (m.created_at at time zone 'Europe/Warsaw')::date = g.d) messages,
      (select count(*) from public.piece_questions q where (q.created_at at time zone 'Europe/Warsaw')::date = g.d) questions, (select count(*) from public.piece_offers f where (f.created_at at time zone 'Europe/Warsaw')::date = g.d) offers,
      (select count(*) from public.profiles p where (p.created_at at time zone 'Europe/Warsaw')::date = g.d) people, (select coalesce(sum(s.n), 0)::int from public.site_stats s where s.day = g.d and s.kind = 'visit') visits
    from (select (now() at time zone 'Europe/Warsaw')::date - k d from generate_series(0, least(90, greatest(1, p_days)) - 1) k) g) x), '[]'::jsonb);
end $f$;

-- 6. How fast the pages open on real phones: only sums by page and by week, nothing about who visits.
create table if not exists public.page_speed (
  week date not null, path text not null, dev text not null check (dev in ('phone','desktop')), n int not null default 0, lcp bigint not null default 0, slow int not null default 0, ttfb bigint not null default 0, inp bigint not null default 0, cls numeric not null default 0, kb bigint not null default 0, what jsonb not null default '{}', primary key (week, path, dev));
alter table public.page_speed enable row level security;
drop policy if exists "speed: team" on public.page_speed; create policy "speed: team" on public.page_speed for select to authenticated using ((select public.is_staff()));
create or replace function public.speed_mark(p jsonb) returns void language plpgsql security definer set search_path to '' as $f$
declare d date := date_trunc('week', now() at time zone 'Europe/Warsaw')::date; v_path text := left(regexp_replace(coalesce(p ->> 'path', ''), '[?#].*$', ''), 120); v_dev text := case when p ->> 'dev' = 'phone' then 'phone' else 'desktop' end; v_lcp int := least(60000, greatest(0, coalesce((p ->> 'lcp')::numeric, 0)))::int; v_what text := case when p ->> 'what' in ('image','text','video') then p ->> 'what' else 'other' end;
begin
  if not public.feature_on('speedWatch') or v_path !~ '^/' or v_lcp = 0 then return; end if;
  if (select count(*) from public.page_speed where week = d) > 3000 and not exists (select 1 from public.page_speed where week = d and path = v_path and dev = v_dev) then return; end if;
  insert into public.page_speed as s (week, path, dev, n, lcp, slow, ttfb, inp, cls, kb, what)
  values (d, v_path, v_dev, 1, v_lcp, case when v_lcp > 2500 then 1 else 0 end, least(60000, greatest(0, coalesce((p ->> 'ttfb')::numeric, 0)))::int, least(10000, greatest(0, coalesce((p ->> 'inp')::numeric, 0)))::int, least(5, greatest(0, coalesce((p ->> 'cls')::numeric, 0))), least(100000, greatest(0, coalesce((p ->> 'kb')::numeric, 0)))::int, jsonb_build_object(v_what, 1))
  on conflict (week, path, dev) do update set n = s.n + 1, lcp = s.lcp + excluded.lcp, slow = s.slow + excluded.slow, ttfb = s.ttfb + excluded.ttfb, inp = s.inp + excluded.inp, cls = s.cls + excluded.cls, kb = s.kb + excluded.kb, what = jsonb_set(s.what, array[v_what], to_jsonb(coalesce((s.what ->> v_what)::int, 0) + 1));
end $f$;
create or replace function public.speed_weekly() returns void language plpgsql security definer set search_path to '' as $f$
declare r record; d date := date_trunc('week', now() at time zone 'Europe/Warsaw')::date - 7;
begin
  delete from public.page_speed where week < d - 180;
  if not public.feature_on('speedWatch') then return; end if;
  select path, lcp / n ms, n into r from public.page_speed where week = d and dev = 'phone' and n >= 3 order by lcp / n desc limit 1;
  if found and r.ms > 2500 then perform public.admin_event('site_check', r.path || ' · ' || round(r.ms / 1000.0, 1) || ' s', '/admin/speed'); end if;
end $f$;
select cron.schedule('hov-speed', '35 6 * * 1', 'select public.speed_weekly()');

-- 7. Joining two accounts: the new tables follow.
do $do$ declare d text := pg_get_functiondef('public.account_join_tables()'::regprocedure); begin
  if d not like '%live_packs%' then execute replace(d, '(''contact_messages'', ''user_id'', '''')', '(''contact_messages'', ''user_id'', ''''), (''live_packs'', ''user_id'', ''readings''), (''live_waits'', ''user_id'', ''''), (''hand_letters'', ''user_id'', ''readings''), (''piece_offers'', ''user_id'', ''requests''), (''size_wishes'', ''user_id'', ''wishes''), (''editor_questions'', ''user_id'', ''requests''), (''client_words'', ''user_id'', '''')'); end if;
end $do$;

-- 8. Who can call what.
do $do$ declare f text; begin
  foreach f in array array['live_pack_price()','live_pack_buy(text,text,boolean)','live_pack_do(uuid,text)','live_move(text,timestamptz)','live_extra()','hand_letter_price()','hand_letter_ask(uuid,jsonb,text,text,text,boolean)','hand_letter_do(uuid,text,text)','shop_team()','editor_team()','offer_rules()','offer_make(uuid,numeric,text,text)','offer_do(uuid,text,numeric,text)','most_saved(int,int)','word_ask(uuid,text,text,text,text)','word_answer(uuid,boolean,text)','shop_days(int)','speed_mark(jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon', f); execute format('grant execute on function public.%s to authenticated, service_role', f); end loop;
  foreach f in array array['live_pack_price()','offer_rules()','most_saved(int,int)','shop_team()','editor_team()','speed_mark(jsonb)'] loop execute format('grant execute on function public.%s to anon', f); end loop;
  foreach f in array array['live_freed()','editor_question_out()','live_charge(public.live_tables)','live_shut()','speed_weekly()'] loop execute format('revoke all on function public.%s from public, anon, authenticated', f); end loop;
end $do$;
grant select on public.page_speed, public.live_packs, public.hand_letters, public.piece_offers to authenticated;
grant select, insert, update, delete on public.live_waits, public.size_wishes, public.client_words, public.editor_questions to authenticated;
grant select on public.editor_questions, public.client_words to anon;
notify pgrst, 'reload schema';

select 'OK: database aggiornato' as risultato, (select count(*) from information_schema.tables where table_schema = 'public' and table_name in ('live_packs','live_waits','hand_letters','piece_offers','size_wishes','editor_questions','client_words','page_speed')) as tabelle_nuove;
