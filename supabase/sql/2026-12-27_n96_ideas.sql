-- House of Venus · N96 · 27/12/2026 · one file for the ideas G1–G50
-- 1. Venus Points or money only: one rule for everything that is paid.  2. The live table is paid.  3. Two people at the same table (off).
-- 4. The reading as a film, how it went, one more question.  5. Hours of who reads, her page, a pause.  6. Passing a reading, phrases that work.
-- 7. Shop: parcel, arrival of a piece, mending (off).  8. Moderation, ideas, notes, sentinel, access of the team.  9. Photos of cards, unclear passages, novelties.
-- Safe to run twice.
set check_function_bodies = off;
-- Changes a few words of a function that exists already: says so when the words are not found, does nothing when it was done before.
create or replace function pg_temp.fix(p_name text, p text[]) returns void language plpgsql as $f$
declare d text; i int := 1;
begin
  select pg_get_functiondef(oid) into strict d from pg_proc where pronamespace = 'public'::regnamespace and proname = p_name;
  while i < array_length(p, 1) loop
    if strpos(d, p[i + 1]) = 0 then
      if strpos(d, p[i]) = 0 then raise exception 'fix %: words not found: %', p_name, left(p[i], 80); end if;
      d := replace(d, p[i], p[i + 1]);
    end if;
    i := i + 2;
  end loop;
  execute d;
end $f$;

-- 1 · THE RULE OF PAYMENT ────────────────────────────────────────────
create or replace function public.feature_yes(p_key text) returns boolean language sql stable security definer set search_path to '' as $f$
  select coalesce(((select value from public.site_settings where key = 'features') ->> p_key)::boolean, false) $f$;
-- Setting «pay»: {points, rate, items {live, reading, book, report, app}, costs {live, book, astral…}}.
create or replace function public.points_on(p_what text) returns boolean language sql stable security definer set search_path to '' as $f$
  select coalesce((v ->> 'points')::boolean, true) and coalesce((v -> 'items' ->> p_what)::boolean, true) from (select coalesce((select value from public.site_settings where key = 'pay'), '{}'::jsonb) v) x $f$;
create or replace function public.points_cost(p_what text, p_pln numeric, p_key text default null) returns integer language sql stable security definer set search_path to '' as $f$
  select case when not public.points_on(p_what) or coalesce(p_pln, 0) <= 0 then 0
    else greatest(1, coalesce(case when v -> 'costs' ->> coalesce(p_key, p_what) ~ '^[1-9][0-9]{0,6}$' then (v -> 'costs' ->> coalesce(p_key, p_what))::int end, ceil(p_pln * least(100, greatest(0.1, coalesce(case when v ->> 'rate' ~ '^[0-9]+(\.[0-9]+)?$' then (v ->> 'rate')::numeric end, 3))))::int)) end
  from (select coalesce((select value from public.site_settings where key = 'pay'), '{}'::jsonb) v) x $f$;
grant execute on function public.feature_yes(text), public.points_on(text), public.points_cost(text, numeric, text) to anon, authenticated;

select pg_temp.fix('app_gate', array[
  $q$m := coalesce(a->>'mode', 'open');$q$, $q$m := coalesce(a->>'mode', 'open');
    if m in ('credits', 'either') and not public.points_on('app') then m := 'premium'; end if; -- money only: what cost points comes with Premium$q$,
  $q$'mode', case when g->>'mode' in ('free', 'premium', 'credits', 'either') then g->>'mode' else 'either' end$q$, $q$'mode', case when coalesce(g->>'mode', 'either') not in ('free', 'premium') and not public.points_on('app') then 'premium' when g->>'mode' in ('free', 'premium', 'credits', 'either') then g->>'mode' else 'either' end$q$]);

select pg_temp.fix('app_order', array[
  $q$if p_kind not in ('premium_monthly','premium_yearly','credits') then raise exception 'kind'; end if;$q$, $q$if p_kind not in ('premium_monthly','premium_yearly','credits') then raise exception 'kind'; end if;
  if p_kind = 'credits' and coalesce((select (value ->> 'points')::boolean from public.site_settings where key = 'pay'), true) = false then raise exception 'closed'; end if;$q$]);

select pg_temp.fix('gen_order', array[
  $q$if cr <= 0 then raise exception 'method'; end if;$q$, $q$if cr <= 0 or not public.points_on('report') then raise exception 'method'; end if;$q$]);

-- 2 · THE LIVE TABLE IS PAID ─────────────────────────────────────────
alter table public.live_tables add column if not exists wish uuid references public.profiles(id) on delete set null;
alter table public.live_tables drop constraint if exists live_tables_status_check;
alter table public.live_tables add constraint live_tables_status_check check (status in ('pay','ask','wait','open','done','closed'));
create table if not exists public.live_orders (
  id uuid primary key default gen_random_uuid(), number bigint generated always as identity, table_id uuid references public.live_tables(id) on delete set null, code text not null,
  user_id uuid references public.profiles(id) on delete set null, pln numeric(10,2) not null check (pln >= 0), eur numeric(10,2) not null check (eur >= 0), points integer not null default 0 check (points >= 0),
  price numeric(10,2) not null default 0, currency text not null default 'PLN' check (currency in ('PLN','EUR')), method text check (char_length(method) <= 20),
  status text not null default 'pending' check (status in ('pending','paid','cancelled','refunded')), refund_due boolean not null default false, is_test boolean not null default false,
  consent_at timestamptz, created_at timestamptz not null default now(), paid_at timestamptz, handled_by uuid references public.profiles(id) on delete set null);
create index if not exists live_orders_table on public.live_orders (table_id);
create index if not exists live_orders_user on public.live_orders (user_id, created_at desc);
create index if not exists live_orders_by on public.live_orders (handled_by);
create index if not exists live_tables_wish on public.live_tables (wish);
alter table public.live_orders enable row level security;
revoke all on public.live_orders from anon, authenticated; grant select on public.live_orders to authenticated;
drop policy if exists "live orders: read" on public.live_orders;
create policy "live orders: read" on public.live_orders for select to authenticated using (user_id = (select auth.uid()) or (select public.can_read_cards()));

-- Setting «live» → price {on, pln, eur, pairPln}. Points follow the rule above.
create or replace function public.live_price(p_pair boolean default false) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare s jsonb := coalesce((select value -> 'price' from public.site_settings where key = 'live'), '{}'::jsonb); v_pln numeric; v_eur numeric;
begin
  if coalesce((s ->> 'on')::boolean, true) = false then return jsonb_build_object('free', true, 'pln', 0, 'eur', 0, 'points', 0); end if;
  v_pln := greatest(0, coalesce((s ->> 'pln')::numeric, 149)); v_eur := nullif((s ->> 'eur')::numeric, 0);
  if p_pair and coalesce((s ->> 'pairPln')::numeric, 0) > 0 then v_pln := (s ->> 'pairPln')::numeric; v_eur := null; end if;
  if v_pln = 0 then return jsonb_build_object('free', true, 'pln', 0, 'eur', 0, 'points', 0); end if;
  return jsonb_build_object('free', false, 'pln', v_pln, 'eur', coalesce(v_eur, ceil(v_pln / public.eur_rate())), 'points', public.points_cost('live', v_pln, case when p_pair then 'livePair' else 'live' end));
end $f$;
grant execute on function public.live_price(boolean) to anon, authenticated;

create or replace function public.live_due(p_table uuid) returns boolean language sql stable security definer set search_path to '' as $f$
  select exists (select 1 from public.live_orders where table_id = p_table and status = 'pending') $f$;
revoke all on function public.live_due(uuid) from public, anon, authenticated;

-- An order for a table: nothing for the team, for a free table, or when there is one already. A tester who does not simulate has paid at once.
create or replace function public.live_charge(t public.live_tables) returns boolean language plpgsql security definer set search_path to '' as $f$
declare p jsonb := public.live_price(coalesce((t.state ->> 'pair')::boolean, false)); v_test boolean := coalesce(public.is_tester(t.host, 'site'), false);
begin
  if t.kind <> 'reader' or t.host is null or (p ->> 'free')::boolean then return false; end if;
  if exists (select 1 from public.profiles where id = t.host and (role in ('admin','astrologer') or 'reader' = any (coalesce(desks, '{}')))) then return false; end if;
  if exists (select 1 from public.live_orders where table_id = t.id and status in ('pending','paid')) then return public.live_due(t.id); end if;
  insert into public.live_orders (table_id, code, user_id, pln, eur, points, price, is_test) values (t.id, t.code, t.host, (p ->> 'pln')::numeric, (p ->> 'eur')::numeric, (p ->> 'points')::int, (p ->> 'pln')::numeric, v_test);
  if v_test and not coalesce(public.test_simulates(t.host), false) then update public.live_orders set status = 'paid', method = 'test', paid_at = now() where table_id = t.id and status = 'pending'; return false; end if;
  return true;
end $f$;
revoke all on function public.live_charge(public.live_tables) from public, anon, authenticated;

create or replace function public.points_back(p_ref text, p_user uuid) returns void language plpgsql security definer set search_path to '' as $f$
declare v int; bal int;
begin
  select -delta into v from public.app_ledger where ref = p_ref and user_id = p_user and delta < 0 order by id desc limit 1;
  if v is null or exists (select 1 from public.app_ledger where ref = p_ref || ':refund' and user_id = p_user) then return; end if;
  update public.app_profiles set credits = credits + v, updated_at = now() where id = p_user returning credits into bal;
  if bal is not null then insert into public.app_ledger (user_id, delta, balance, reason, ref) values (p_user, v, bal, 'refund', p_ref || ':refund'); end if;
end $f$;
revoke all on function public.points_back(text, uuid) from public, anon, authenticated;
create or replace function public.points_refund() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if new.status in ('refunded','cancelled') and old.status is distinct from new.status then
    perform public.points_back(case tg_table_name when 'live_orders' then 'live:' when 'book_orders' then 'book:' else 'reading:' end || new.id, new.user_id);
  end if;
  return new;
end $f$;
revoke all on function public.points_refund() from public, anon, authenticated;
drop trigger if exists points_refund on public.live_orders; create trigger points_refund after update of status on public.live_orders for each row execute function public.points_refund();
drop trigger if exists points_refund on public.book_orders; create trigger points_refund after update of status on public.book_orders for each row execute function public.points_refund();
drop trigger if exists points_refund on public.readings; create trigger points_refund after update of status on public.readings for each row execute function public.points_refund();
drop trigger if exists a_emergency on public.live_orders; create trigger a_emergency before insert on public.live_orders for each row execute function public.emergency_guard();

create or replace function public.test_wallet_refund() returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare r text := case tg_table_name when 'orders' then 'order:' when 'live_orders' then 'live:' else 'reading:' end || new.id; e public.test_wallet_ledger; bal numeric;
begin
  if not coalesce(new.is_test, false) or new.status not in ('refunded','cancelled') or old.status = new.status then return new; end if;
  select * into e from public.test_wallet_ledger where ref = r and reason = 'pay' order by id desc limit 1;
  if not found or exists (select 1 from public.test_wallet_ledger where ref = r and reason = 'refund') then return new; end if;
  if e.currency = 'EUR' then update public.test_wallets set eur = eur - e.delta, updated_at = now() where user_id = e.user_id returning eur into bal;
  else update public.test_wallets set pln = pln - e.delta, updated_at = now() where user_id = e.user_id returning pln into bal; end if;
  insert into public.test_wallet_ledger (user_id, currency, delta, balance, reason, ref, method) values (e.user_id, e.currency, -e.delta, bal, 'refund', r, e.method);
  return new;
end $f$;
drop trigger if exists live_orders_test_refund on public.live_orders; create trigger live_orders_test_refund after update of status on public.live_orders for each row execute function public.test_wallet_refund();

-- Paid: a table that was waiting for it calls the team.
create or replace function public.live_paid() returns trigger language plpgsql security definer set search_path to '' as $f$
declare t public.live_tables; v_who text;
begin
  if new.status = 'paid' and old.status is distinct from 'paid' and new.table_id is not null then
    update public.live_tables set status = 'wait' where id = new.table_id and status = 'pay' returning * into t;
    if found then
      v_who := coalesce((select nullif(full_name, '') from public.profiles where id = t.host), 'House of Venus');
      perform public.admin_event('live', v_who, '/desk/reader/live?t=' || t.code);
      perform public.live_tell_team(t, v_who, t.host);
    end if;
  end if;
  return new;
end $f$;
revoke all on function public.live_paid() from public, anon, authenticated;
drop trigger if exists live_paid on public.live_orders; create trigger live_paid after update of status on public.live_orders for each row execute function public.live_paid();

-- A table that closes before a card is drawn: points and play money go back at once; real money is marked as to be given back.
create or replace function public.live_shut() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if new.status = 'closed' and old.status in ('pay','ask','wait','open') and jsonb_array_length(coalesce(new.state -> 'cards', '[]'::jsonb)) = 0 and jsonb_array_length(coalesce(new.state -> 'past', '[]'::jsonb)) = 0 then
    update public.live_orders set status = 'cancelled' where table_id = new.id and status = 'pending';
    update public.live_orders set status = 'refunded' where table_id = new.id and status = 'paid' and (is_test or coalesce(method, '') in ('points','gift','test'));
    update public.live_orders set refund_due = true where table_id = new.id and status = 'paid' and not refund_due;
    if found then perform public.admin_event('live', 'Refund · ' || new.code, '/admin/astro/live'); end if;
  end if;
  return new;
end $f$;
revoke all on function public.live_shut() from public, anon, authenticated;
drop trigger if exists live_shut on public.live_tables; create trigger live_shut after update of status on public.live_tables for each row execute function public.live_shut();

-- The client chooses how to pay (the money itself arrives later, or with the play money of the tests).
create or replace function public.live_pay(p_code text, p_method text default 'transfer', p_currency text default 'PLN', p_consent boolean default false) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); o public.live_orders;
begin
  if u is null then raise exception 'auth_required'; end if;
  select * into o from public.live_orders where code = upper(trim(p_code)) and user_id = u and status in ('pending','paid') order by created_at desc limit 1 for update;
  if not found then raise exception 'missing'; end if;
  if o.status = 'paid' then return to_jsonb(o); end if;
  if not coalesce(p_consent, false) then raise exception 'consent'; end if;
  update public.live_orders set method = case when p_method = 'blik' then 'blik' else 'transfer' end, currency = case when p_currency = 'EUR' then 'EUR' else 'PLN' end, price = case when p_currency = 'EUR' then o.eur else o.pln end, consent_at = now() where id = o.id returning * into o;
  return to_jsonb(o);
end $f$;
revoke all on function public.live_pay(text, text, text, boolean) from public, anon; grant execute on function public.live_pay(text, text, text, boolean) to authenticated;
-- The team: the money has arrived, the reading is offered, the money was given back.
create or replace function public.live_order_do(p_id uuid, p_do text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare o public.live_orders;
begin
  if not public.can_read_cards() then raise exception 'not_allowed'; end if;
  select * into o from public.live_orders where id = p_id for update; if not found then raise exception 'missing'; end if;
  if p_do = 'gift' and o.status = 'pending' then update public.live_orders set status = 'paid', method = 'gift', price = 0, paid_at = now(), handled_by = auth.uid() where id = o.id returning * into o;
  elsif not public.is_admin() then raise exception 'not_allowed';
  elsif p_do = 'paid' and o.status = 'pending' then update public.live_orders set status = 'paid', paid_at = now(), handled_by = auth.uid() where id = o.id returning * into o;
  elsif p_do = 'refund' and o.status = 'paid' then update public.live_orders set status = 'refunded', refund_due = false, handled_by = auth.uid() where id = o.id returning * into o;
  else raise exception 'state'; end if;
  return to_jsonb(o);
end $f$;
revoke all on function public.live_order_do(uuid, text) from public, anon; grant execute on function public.live_order_do(uuid, text) to authenticated;

-- Venus Points for anything that is paid: the live table, a written reading, the book.
create or replace function public.pay_points(p_kind text, p_id uuid, p_consent boolean default false) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); v_owner uuid; v_status text; v_cost int; v_key text; bal int; r text := p_kind || ':' || p_id;
begin
  if u is null then raise exception 'auth_required'; end if;
  if (select blocked from public.profiles where id = u) then raise exception 'blocked'; end if;
  if p_kind not in ('live','reading','book') then raise exception 'kind'; end if;
  if not public.points_on(p_kind) then raise exception 'method'; end if;
  if not coalesce(p_consent, false) then raise exception 'consent'; end if;
  if public.emergency_on('pay') and not public.is_staff() then raise exception 'house_closed_pay'; end if;
  if p_kind = 'live' then select user_id, status, points into v_owner, v_status, v_cost from public.live_orders where id = p_id for update;
  elsif p_kind = 'book' then select user_id, status, public.points_cost('book', (public.book_price() ->> 'pln')::numeric) into v_owner, v_status, v_cost from public.book_orders where id = p_id for update;
  else select user_id, status, kind into v_owner, v_status, v_key from public.readings where id = p_id for update;
    v_cost := public.points_cost('reading', (select (value -> v_key ->> 'PLN')::numeric from public.site_settings where key = 'reading_prices'), v_key); end if;
  if v_owner is distinct from u then raise exception 'missing'; end if;
  if v_status <> 'pending' then return jsonb_build_object('ok', v_status = 'paid', 'status', v_status); end if;
  if coalesce(v_cost, 0) <= 0 then raise exception 'method'; end if;
  update public.app_profiles set credits = credits - v_cost, updated_at = now() where id = u and credits >= v_cost returning credits into bal;
  if bal is null then return jsonb_build_object('ok', false, 'need', 'credits', 'cost', v_cost, 'credits', coalesce((select credits from public.app_profiles where id = u), 0)); end if;
  insert into public.app_ledger (user_id, delta, balance, reason, ref) values (u, -v_cost, bal, 'pay', r);
  if p_kind = 'live' then update public.live_orders set status = 'paid', method = 'points', price = 0, consent_at = now(), paid_at = now() where id = p_id;
  elsif p_kind = 'book' then update public.book_orders set status = 'paid', method = 'points', price = 0, consent_at = now(), paid_at = now() where id = p_id;
  else update public.readings set status = 'paid', price = 0 where id = p_id; end if;
  return jsonb_build_object('ok', true, 'credits', bal, 'cost', v_cost);
end $f$;
revoke all on function public.pay_points(text, uuid, boolean) from public, anon; grant execute on function public.pay_points(text, uuid, boolean) to authenticated;

select pg_temp.fix('test_pay', array[
  $q$  else raise exception 'kind'; end if;
  if owner is null$q$, $q$  elsif p_kind = 'live' then
    select user_id, status, price, currency, is_test into owner, st, amt, cur, t from public.live_orders where id = p_id for update;
  else raise exception 'kind'; end if;
  if owner is null$q$,
  $q$  else update public.readings set status = 'paid' where id = p_id; end if;$q$, $q$  elsif p_kind = 'live' then update public.live_orders set status = 'paid', method = left(p_method, 20), paid_at = now() where id = p_id;
  else update public.readings set status = 'paid' where id = p_id; end if;$q$]);

-- 3 · THE TABLE: PRICE, TWO PEOPLE, THE FILM, A PAUSE ───────────────
alter table public.staff_cards add column if not exists slug text, add column if not exists langs text[] not null default '{}', add column if not exists how jsonb not null default '{}', add column if not exists page boolean not null default true, add column if not exists back_at timestamptz;
create unique index if not exists staff_cards_slug on public.staff_cards (slug) where slug is not null;

select pg_temp.fix('live_view', array[
  $q$'own', p_side = 'reader' and t.host = auth.uid(),$q$, $q$'own', p_side = 'reader' and t.host = auth.uid(), 'pair', coalesce((t.state ->> 'pair')::boolean, false),
    'back', (select s.back_at from public.staff_cards s where s.user_id = t.reader and s.back_at > now()),
    'pay', case when p_side <> 'guest' then (select jsonb_build_object('id', o.id, 'n', o.number, 'status', o.status, 'pln', o.pln, 'eur', o.eur, 'points', o.points, 'method', o.method, 'test', o.is_test) from public.live_orders o where o.table_id = t.id and o.status in ('pending','paid') order by o.created_at desc limit 1) end,$q$,
  $q$'bio', s.bio)$q$, $q$'bio', s.bio, 'slug', case when s.shown and s.page then s.slug end)$q$]);

select pg_temp.fix('live_new', array[
  $q$v_ask boolean := coalesce((p_state ->> 'ask')::boolean, false);$q$, $q$v_ask boolean := coalesce((p_state ->> 'ask')::boolean, false); v_pair boolean := p_kind = 'reader' and coalesce((p_state ->> 'pair')::boolean, false); v_wish uuid; v_due boolean;$q$,
  $q$  v_n := coalesce((p_state ->> 'n')::int, 3);$q$, $q$  if v_pair and not public.feature_yes('liveDuo') then raise exception 'off'; end if;
  if p_state ->> 'wish' ~ '^[0-9a-f-]{36}$' then select user_id into v_wish from public.staff_cards where user_id = (p_state ->> 'wish')::uuid and live and shown; end if;
  v_n := coalesce((p_state ->> 'n')::int, 3);$q$,
  $q$    if exists (select 1 from public.live_tables where host = v_uid and kind = 'reader' and status = 'ask') then raise exception 'already'; end if;$q$, $q$    if exists (select 1 from public.live_tables where host = v_uid and kind = 'reader' and status = 'ask') then raise exception 'already'; end if;
    if not exists (select 1 from jsonb_array_elements(public.live_slots(90, v_wish)) x where (x ->> 'at')::timestamptz = p_at) then raise exception 'when'; end if;$q$,
  $q$status in ('wait','open')$q$, $q$status in ('pay','wait','open')$q$,
  $q$'names', jsonb_build_object($q$, $q$'pair', case when v_pair then true end, 'names', jsonb_build_object($q$,
  $q$reader, is_test, status)$q$, $q$reader, is_test, status, wish)$q$,
  $q$case when v_ask then 'ask' else 'wait' end)$q$, $q$case when v_ask then 'ask' else 'wait' end, v_wish)$q$,
  $q$  if p_kind = 'reader' then
    v_who$q$, $q$  if p_kind = 'reader' and not v_ask then
    -- Paid first: the team is called when the money, or the points, are there.
    v_due := public.live_charge(t);
    if v_due then update public.live_tables set status = 'pay' where id = t.id returning * into t; return public.live_view(t, 'host') || jsonb_build_object('key', t.host_key); end if;
  end if;
  if p_kind = 'reader' then
    v_who$q$]);

select pg_temp.fix('live_join', array[
  $q$if t.reader is null then update public.live_tables set reader = v_uid$q$, $q$if t.status = 'pay' then return jsonb_build_object('full', true, 'pay', true, 'kind', t.kind, 'status', t.status); end if;
    if t.reader is null then update public.live_tables set reader = v_uid$q$,
  $q$    if v_side is null and t.kind = 'two' and t.status in$q$, $q$    -- Two people with the same reader: the second sits down with the link, without opening the table.
    if v_side is null and t.kind = 'reader' and coalesce((t.state ->> 'pair')::boolean, false) and t.status in ('pay','wait','open') and v_uid is not null and not coalesce((t.state ->> 'guest_in')::boolean, false) then
      update public.live_tables set guest = v_uid, state = jsonb_set(state || '{"guest_in": true}', '{names,guest}', to_jsonb(coalesce(left(nullif(trim(p_name), ''), 40), ''))) where id = t.id returning * into t;
      v_side := 'guest';
    end if;
    if v_side is null and t.kind = 'two' and t.status in$q$]);

create or replace function public.live_film(p_table uuid) returns jsonb language sql stable security definer set search_path to '' as $f$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('s', left(side, 1), 'c', card, 'r', nullif(round, 0), 'b', left(body, 1500), 'at', extract(epoch from at)::bigint, 'm', mark)) order by id), '[]'::jsonb)
  from (select * from public.live_lines where table_id = p_table order by id limit 240) x $f$;
revoke all on function public.live_film(uuid) from public, anon, authenticated;
select pg_temp.fix('live_do', array[
  $q$  c := coalesce(t.state -> 'cards', '[]'::jsonb);$q$, $q$  if p_act in ('pick','turn','round','more') and t.kind = 'reader' and (t.status = 'pay' or public.live_due(t.id)) then raise exception 'unpaid'; end if;
  c := coalesce(t.state -> 'cards', '[]'::jsonb);$q$,
  $q$if t.kind <> 'reader' then raise exception 'act'; end if;
    t.state := t.state || jsonb_build_object('hands'$q$, $q$if t.kind <> 'reader' or v_side = 'guest' then raise exception 'act'; end if;
    t.state := t.state || jsonb_build_object('hands'$q$,
  $q$then x || '{"up": true}' else x end$q$, $q$then x || jsonb_build_object('up', true, 't', coalesce((x ->> 't')::bigint, extract(epoch from now())::bigint)) else x end$q$,
  $q$  elsif p_act = 'end' then
$q$, $q$  elsif p_act = 'end' then
    if t.kind = 'reader' and v_side = 'guest' then raise exception 'not_allowed'; end if;
    if t.kind = 'reader' and v_side = 'reader' and public.live_due(t.id) then raise exception 'unpaid'; end if;
$q$,
  $q$|| jsonb_build_object('table', public.live_kept(t)), v_body$q$, $q$|| jsonb_build_object('table', public.live_kept(t), 'film', public.live_film(t.id)), v_body$q$,
  $q$        perform set_config('hov.no_mail', '', true);
$q$, $q$        -- The second person of a table for two keeps the same reading.
        if coalesce((t.state ->> 'pair')::boolean, false) and t.guest is not null and t.guest <> t.host then
          insert into public.readings (user_id, kind, status, currency, price, subject, body, body_at, written_by, is_test)
          select t.guest, r.kind, r.status, r.currency, 0, r.subject || jsonb_build_object('name', (select full_name from public.profiles where id = t.guest)) - 'date', r.body, r.body_at, r.written_by, r.is_test from public.readings r where r.id = v_rid;
          perform public.notify(t.guest, 'reading', jsonb_build_object('pl', 'Wasz odczyt jest gotowy', 'en', 'Your reading together is ready', 'it', 'La vostra lettura è pronta'), jsonb_build_object('pl', 'Karty i słowa są na Twoim koncie.', 'en', 'The cards and the words are in your account.', 'it', 'Le carte e le parole sono nel tuo account.'), '/account/readings', 'reading');
        end if;
        perform set_config('hov.no_mail', '', true);
$q$]);

select pg_temp.fix('live_plan', array[
  $q$t.host is distinct from u or t.status not in ('ask','wait')$q$, $q$t.host is distinct from u or t.status not in ('pay','ask','wait')$q$,
  $q$v_moved boolean;$q$, $q$v_moved boolean; v_due boolean := false;$q$,
  $q$    v_when := jsonb_build_object($q$, $q$    v_due := public.live_charge(t);
    v_when := jsonb_build_object($q$,
  $q$|| ' (Warszawa). ' || v_note, 'en'$q$, $q$|| ' (Warszawa). ' || case when v_due then 'Zapłać wcześniej, a stół otworzy się o czasie. ' else '' end || v_note, 'en'$q$,
  $q$|| ' (Warsaw). ' || v_note, 'it'$q$, $q$|| ' (Warsaw). ' || case when v_due then 'Pay before, and the table opens on time. ' else '' end || v_note, 'it'$q$,
  $q$|| ' (Varsavia). ' || v_note), '/tarot/live'$q$, $q$|| ' (Varsavia). ' || case when v_due then 'Paga prima, così il tavolo si apre in orario. ' else '' end || v_note), '/tarot/live'$q$]);

select pg_temp.fix('live_mine', array[
  $q$'test', t.is_test)$q$, $q$'test', t.is_test, 'pay', (select o.status from public.live_orders o where o.table_id = t.id order by o.created_at desc limit 1), 'wish', case when p_desk and t.wish is not null then (select s.name from public.staff_cards s where s.user_id = t.wish) end)$q$,
  $q$status in ('ask','wait','open')$q$, $q$status in ('pay','ask','wait','open')$q$,
  $q$case when p_desk then x.kind = 'reader'$q$, $q$case when p_desk then x.kind = 'reader' and x.status <> 'pay'$q$]);

select pg_temp.fix('live_tick', array[
  $q$or (status = 'ask' and at < now());$q$, $q$or (status = 'ask' and at < now()) or (status = 'pay' and created_at < now() - interval '2 days');$q$]);

-- 4 · AFTER THE READING ──────────────────────────────────────────────
create table if not exists public.reading_after (
  reading_id uuid primary key references public.readings(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade, reader uuid references public.profiles(id) on delete set null,
  asked_at timestamptz, stars smallint check (stars between 1 and 5), words text check (char_length(words) <= 1200), said_at timestamptz, show boolean not null default false, ok boolean,
  q text check (char_length(q) <= 800), q_at timestamptz, a text check (char_length(a) <= 6000), a_at timestamptz, a_by uuid references public.profiles(id) on delete set null);
create index if not exists reading_after_reader on public.reading_after (reader); create index if not exists reading_after_user on public.reading_after (user_id); create index if not exists reading_after_by on public.reading_after (a_by);
alter table public.reading_after enable row level security;
revoke all on public.reading_after from anon, authenticated; grant select on public.reading_after to authenticated;
drop policy if exists "after: read" on public.reading_after;
create policy "after: read" on public.reading_after for select to authenticated using (user_id = (select auth.uid()) or (select public.can_read_cards()) or (select public.is_staff()));
-- Setting «after» {days, hours}. p_do: say (stars, words, show), ask (one question more), answer, ok / hide (the words on the page of who reads).
create or replace function public.reading_after_do(p_reading uuid, p_do text, p jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); r public.readings; a public.reading_after; v text; v_h int := least(720, greatest(1, coalesce((select (value ->> 'hours')::int from public.site_settings where key = 'after'), 24))); v_reader uuid;
begin
  if u is null then raise exception 'auth_required'; end if;
  select * into r from public.readings where id = p_reading; if not found or r.body_at is null then raise exception 'missing'; end if;
  v_reader := coalesce(r.written_by, r.taken_by);
  if p_do in ('say','ask') then
    if r.user_id <> u then raise exception 'not_allowed'; end if;
    insert into public.reading_after (reading_id, user_id, reader) values (r.id, u, v_reader) on conflict (reading_id) do nothing;
    if p_do = 'say' then
      v := nullif(left(trim(coalesce(p ->> 'words', '')), 1200), '');
      update public.reading_after set stars = least(5, greatest(1, (p ->> 'stars')::int)), words = v, show = coalesce((p ->> 'show')::boolean, false) and v is not null, ok = null, said_at = now() where reading_id = r.id returning * into a;
    else
      if not public.feature_on('oneMore') then raise exception 'off'; end if;
      if r.body_at < now() - make_interval(hours => v_h) then raise exception 'late'; end if;
      v := nullif(left(trim(coalesce(p ->> 'q', '')), 800), ''); if v is null then raise exception 'empty'; end if;
      update public.reading_after set q = v, q_at = now() where reading_id = r.id and q is null returning * into a; if not found then raise exception 'already'; end if;
      perform public.admin_event('reading', '#' || r.number || ' · ' || left(v, 120), '/desk/reader/after');
      if v_reader is not null then insert into public.notifications (user_id, kind, title, body, href, icon) values (v_reader, 'staff', jsonb_build_object('pl', 'Jeszcze jedno pytanie do odczytu', 'en', 'One more question about a reading', 'it', 'Una domanda in più su una lettura'), (select jsonb_build_object('pl', x, 'en', x, 'it', x) from (select left(v, 160) x) y), '/desk/reader/after', 'tarot'); end if;
    end if;
  else
    if not public.can_read_cards() then raise exception 'not_allowed'; end if;
    if p_do = 'answer' then
      v := nullif(left(trim(coalesce(p ->> 'a', '')), 6000), ''); if v is null then raise exception 'empty'; end if;
      update public.reading_after set a = v, a_at = now(), a_by = u where reading_id = r.id and q is not null returning * into a; if not found then raise exception 'missing'; end if;
      perform public.notify(r.user_id, 'reading', jsonb_build_object('pl', 'Jest odpowiedź na Twoje pytanie', 'en', 'Your question has an answer', 'it', 'C''è la risposta alla tua domanda'), jsonb_build_object('pl', 'Czeka przy Twoim odczycie.', 'en', 'It is next to your reading.', 'it', 'È accanto alla tua lettura.'), '/readings/view/' || r.id, 'reading');
    elsif p_do in ('ok','hide') then update public.reading_after set ok = (p_do = 'ok') where reading_id = r.id returning * into a;
    else raise exception 'act'; end if;
  end if;
  return to_jsonb(a);
end $f$;
revoke all on function public.reading_after_do(uuid, text, jsonb) from public, anon; grant execute on function public.reading_after_do(uuid, text, jsonb) to authenticated;
create or replace function public.after_tick() returns integer language plpgsql security definer set search_path to '' as $f$
declare r record; n int := 0; v_d int := least(60, greatest(1, coalesce((select (value ->> 'days')::int from public.site_settings where key = 'after'), 2)));
begin
  if not public.feature_yes('afterCare') then return 0; end if;
  for r in select x.id, x.user_id, x.written_by, x.taken_by from public.readings x left join public.reading_after a on a.reading_id = x.id
    where x.body_at between now() - make_interval(days => v_d + 14) and now() - make_interval(days => v_d) and x.status = 'paid' and x.user_id is not null and a.asked_at is null and a.said_at is null limit 500 loop
    insert into public.reading_after (reading_id, user_id, reader, asked_at) values (r.id, r.user_id, coalesce(r.written_by, r.taken_by), now()) on conflict (reading_id) do update set asked_at = now();
    perform public.notify(r.user_id, 'reading', jsonb_build_object('pl', 'Jak Ci z tym odczytem?', 'en', 'How did your reading go?', 'it', 'Com''è andata con la tua lettura?'), jsonb_build_object('pl', 'Dwa słowa wystarczą. Przeczyta je osoba, która dla Ciebie czytała.', 'en', 'Two words are enough. The person who read for you will see them.', 'it', 'Bastano due parole. Le legge la persona che ha letto per te.'), '/readings/view/' || r.id || '#after', 'reading');
    n := n + 1;
  end loop;
  return n;
end $f$;
revoke all on function public.after_tick() from public, anon, authenticated;
-- Who reads finds, before starting, what was said the last time.
create or replace function public.live_before(p_id uuid, p_key uuid) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare t public.live_tables;
begin
  select * into t from public.live_tables where id = p_id; if not found or public.live_side(t, p_key) is distinct from 'reader' or not public.can_read_cards() then return null; end if;
  return (select jsonb_build_object('n', (select count(*) from public.readings z where z.user_id = t.host and z.body_at is not null), 'id', r.id, 'at', r.body_at, 'kind', r.kind, 'q', left(r.subject ->> 'question', 300), 'body', left(r.body, 2400), 'note', left(r.astrologer_note, 600), 'by', (select nullif(s.name, '') from public.staff_cards s where s.user_id = r.written_by), 'stars', a.stars, 'words', a.words)
    from public.readings r left join public.reading_after a on a.reading_id = r.id where r.user_id = t.host and r.body_at is not null order by r.body_at desc limit 1);
end $f$;
revoke all on function public.live_before(uuid, uuid) from public, anon; grant execute on function public.live_before(uuid, uuid) to authenticated;

-- 5 · HOURS, PAGE AND PAUSE OF WHO READS ─────────────────────────────
create table if not exists public.staff_hours (user_id uuid primary key references public.profiles(id) on delete cascade, week jsonb not null default '{}' check (jsonb_typeof(week) = 'object' and length(week::text) < 3000), off jsonb not null default '[]' check (jsonb_typeof(off) = 'array' and length(off::text) < 6000), updated_at timestamptz not null default now());
alter table public.staff_hours enable row level security;
revoke all on public.staff_hours from anon, authenticated; grant select on public.staff_hours to authenticated;
drop policy if exists "hours: team reads" on public.staff_hours;
create policy "hours: team reads" on public.staff_hours for select to authenticated using (user_id = (select auth.uid()) or (select public.can_read_cards()));
create or replace function public.staff_hours_set(p_week jsonb, p_off jsonb, p_user uuid default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v uuid := coalesce(p_user, auth.uid()); r public.staff_hours; d text; x jsonb;
begin
  if auth.uid() is null or not public.can_read_cards() or (v <> auth.uid() and not public.is_admin()) then raise exception 'not_allowed'; end if;
  for d, x in select * from jsonb_each(coalesce(p_week, '{}')) loop
    if d !~ '^[0-6]$' or jsonb_typeof(x) <> 'array' or exists (select 1 from jsonb_array_elements(x) y where not (y ->> 0 ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and y ->> 1 ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and y ->> 0 < y ->> 1)) then raise exception 'hours'; end if;
  end loop;
  if exists (select 1 from jsonb_array_elements(coalesce(p_off, '[]')) y where not (coalesce(y ->> 'from', '') ~ '^\d{4}-\d{2}-\d{2}$' and coalesce(y ->> 'to', '') ~ '^\d{4}-\d{2}-\d{2}$')) then raise exception 'days'; end if;
  insert into public.staff_hours (user_id, week, off) values (v, coalesce(p_week, '{}'), coalesce(p_off, '[]')) on conflict (user_id) do update set week = excluded.week, off = excluded.off, updated_at = now() returning * into r;
  return to_jsonb(r);
end $f$;
revoke all on function public.staff_hours_set(jsonb, jsonb, uuid) from public, anon; grant execute on function public.staff_hours_set(jsonb, jsonb, uuid) to authenticated;
-- The free hours: those of each person who reads (or the general ones), without what is already taken.
create or replace function public.live_slots(p_days integer default 30, p_reader uuid default null) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare v jsonb := coalesce((select value from public.site_settings where key = 'live'), '{}'::jsonb); a jsonb := coalesce(v -> 'ask', '{}'::jsonb); v_step int := case when a ->> 'step' = '60' then 60 else 30 end; v_mins int := least(240, greatest(15, coalesce(nullif((v ->> 'mins')::int, 0), 30)));
  v_days int := least(90, greatest(1, coalesce(p_days, 30)), coalesce((a ->> 'days')::int, 30)); v_from text := coalesce(a ->> 'from', '10:00'); v_to text := coalesce(a ->> 'to', '20:00'); v_closed jsonb := coalesce(a -> 'closed', '[0]'::jsonb);
begin
  return coalesce((with who as (
      select s.user_id, h.week, h.off from public.staff_cards s join public.profiles p on p.id = s.user_id and not coalesce(p.blocked, false) left join public.staff_hours h on h.user_id = s.user_id where s.live and s.shown and (p_reader is null or s.user_id = p_reader)
      union all select null::uuid, null::jsonb, null::jsonb where p_reader is null and not exists (select 1 from public.staff_cards where live and shown)),
    days as (select (now() at time zone 'Europe/Warsaw')::date + g d from generate_series(0, v_days) g),
    spans as (select w.user_id, d.d, coalesce(y ->> 0, v_from) f, coalesce(y ->> 1, v_to) t from who w cross join days d
      left join lateral (select y from jsonb_array_elements(case when coalesce(w.week, '{}'::jsonb) = '{}'::jsonb then case when v_closed @> to_jsonb(extract(dow from d.d)::int) then '[]'::jsonb else jsonb_build_array(jsonb_build_array(v_from, v_to)) end else coalesce(w.week -> (extract(dow from d.d)::int)::text, '[]'::jsonb) end) y) z on true
      where z.y is not null and not exists (select 1 from jsonb_array_elements(coalesce(w.off, '[]'::jsonb)) o where d.d between (o ->> 'from')::date and (o ->> 'to')::date)),
    times as (select s.user_id, ((s.d + s.f::time) + make_interval(mins => g * v_step)) at time zone 'Europe/Warsaw' at_ from spans s cross join generate_series(0, 95) g where (s.d + s.f::time) + make_interval(mins => g * v_step + least(v_mins, 30)) <= s.d + s.t::time)
    select jsonb_agg(jsonb_build_object('at', x.at_, 'r', x.r) order by x.at_) from (select t.at_, coalesce(jsonb_agg(distinct t.user_id) filter (where t.user_id is not null), '[]'::jsonb) r from times t
      where t.at_ > now() + interval '30 minutes' and (t.user_id is null or not exists (select 1 from public.live_tables b where b.kind = 'reader' and b.at is not null and ((b.status = 'wait' and b.reader = t.user_id) or (b.status = 'ask' and b.wish = t.user_id)) and b.at < t.at_ + make_interval(mins => v_mins) and b.at + make_interval(mins => v_mins) > t.at_))
      group by t.at_) x), '[]'::jsonb);
end $f$;
grant execute on function public.live_slots(integer, uuid) to anon, authenticated;
create or replace function public.staff_page_set(p jsonb, p_user uuid default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v uuid := coalesce(p_user, auth.uid()); r public.staff_cards; s text; i int := 1; b text;
begin
  if auth.uid() is null or not (public.is_staff() or public.can_read_cards()) or (v <> auth.uid() and not public.is_admin()) then raise exception 'not_allowed'; end if;
  insert into public.staff_cards (user_id, name) values (v, coalesce((select left(full_name, 80) from public.profiles where id = v), '')) on conflict (user_id) do nothing;
  select * into r from public.staff_cards where user_id = v for update;
  if r.slug is null or p ? 'slug' then
    b := trim(both '-' from regexp_replace(translate(lower(coalesce(nullif(p ->> 'slug', ''), nullif(split_part(r.name, ' ', 1), ''), 'reader')), 'ąćęłńóśźżàèéìòùüöä', 'acelnoszzaeeiouuoa'), '[^a-z0-9]+', '-', 'g')); b := coalesce(nullif(left(b, 40), ''), 'reader'); s := b;
    while exists (select 1 from public.staff_cards where slug = s and user_id <> v) loop i := i + 1; s := b || '-' || i; end loop;
    r.slug := s;
  end if;
  if length(coalesce(p -> 'how', '{}')::text) > 9000 then raise exception 'too_long'; end if;
  update public.staff_cards set slug = r.slug, langs = case when jsonb_typeof(p -> 'langs') = 'array' then (select coalesce(array_agg(left(x, 5)), '{}') from (select x from jsonb_array_elements_text(p -> 'langs') x limit 12) y) else langs end,
    how = case when jsonb_typeof(p -> 'how') = 'object' then p -> 'how' else how end, page = coalesce((p ->> 'page')::boolean, page), updated_at = now() where user_id = v returning * into r;
  return to_jsonb(r);
end $f$;
revoke all on function public.staff_page_set(jsonb, uuid) from public, anon; grant execute on function public.staff_page_set(jsonb, uuid) to authenticated;
create or replace function public.staff_pause(p_mins integer default 0) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare r public.staff_cards;
begin
  if auth.uid() is null or not public.can_read_cards() then raise exception 'not_allowed'; end if;
  update public.staff_cards set back_at = case when coalesce(p_mins, 0) > 0 then now() + make_interval(mins => least(180, p_mins)) end, at_table = case when at_table is not null or coalesce(p_mins, 0) > 0 then greatest(coalesce(at_table, now()), now() + make_interval(mins => least(180, greatest(0, coalesce(p_mins, 0))) + 60)) end where user_id = auth.uid() returning * into r;
  return to_jsonb(r);
end $f$;
revoke all on function public.staff_pause(integer) from public, anon; grant execute on function public.staff_pause(integer) to authenticated;
create or replace function public.reader_words(p_slug text) returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object('n', (select count(*) from public.readings r where r.written_by = s.user_id and r.body_at is not null and not r.is_test), 'avg', (select round(avg(a.stars), 1) from public.reading_after a where a.reader = s.user_id and a.stars is not null having count(*) >= 3),
    'list', coalesce((select jsonb_agg(jsonb_build_object('stars', x.stars, 'words', x.words, 'at', x.said_at, 'name', x.name)) from (select a.stars, a.words, a.said_at, split_part(coalesce(p.full_name, ''), ' ', 1) name from public.reading_after a join public.profiles p on p.id = a.user_id where a.reader = s.user_id and a.show and a.ok and a.words is not null order by a.said_at desc limit 24) x), '[]'::jsonb))
  from public.staff_cards s where s.slug = p_slug and s.shown and s.page $f$;
grant execute on function public.reader_words(text) to anon, authenticated;

-- 6 · PASS A READING · PHRASES ───────────────────────────────────────
create table if not exists public.reading_passes (id bigint generated always as identity primary key, reading_id uuid not null references public.readings(id) on delete cascade, from_id uuid references public.profiles(id) on delete set null, to_id uuid references public.profiles(id) on delete set null, note text check (char_length(note) <= 600), at timestamptz not null default now());
create index if not exists reading_passes_r on public.reading_passes (reading_id); create index if not exists reading_passes_f on public.reading_passes (from_id); create index if not exists reading_passes_t on public.reading_passes (to_id);
alter table public.reading_passes enable row level security;
revoke all on public.reading_passes from anon, authenticated; grant select on public.reading_passes to authenticated;
drop policy if exists "passes: team reads" on public.reading_passes;
create policy "passes: team reads" on public.reading_passes for select to authenticated using ((select public.can_read_cards()));
create or replace function public.reading_team() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if not public.can_read_cards() then raise exception 'not_allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', coalesce(nullif(s.name, ''), nullif(p.full_name, ''), split_part(p.email, '@', 1)), 'photo', coalesce(nullif(s.photo, ''), s.face), 'busy', (select count(*) from public.readings r where r.taken_by = p.id and r.status = 'paid' and coalesce(r.body, '') = '')) order by s.sort nulls last, p.full_name)
    from public.profiles p left join public.staff_cards s on s.user_id = p.id where not coalesce(p.blocked, false) and (p.role in ('admin','astrologer') or 'reader' = any (coalesce(p.desks, '{}')) or p.team_scope = 'readings')), '[]'::jsonb);
end $f$;
revoke all on function public.reading_team() from public, anon; grant execute on function public.reading_team() to authenticated;
create or replace function public.reading_pass(p_id uuid, p_to uuid, p_note text default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare r public.readings; v_note text := nullif(left(trim(coalesce(p_note, '')), 600), ''); v_from text;
begin
  if not public.can_read_cards() then raise exception 'not_allowed'; end if;
  select * into r from public.readings where id = p_id for update; if not found then raise exception 'missing'; end if;
  if not exists (select 1 from public.profiles p where p.id = p_to and not coalesce(p.blocked, false) and (p.role in ('admin','astrologer') or 'reader' = any (coalesce(p.desks, '{}')) or p.team_scope = 'readings')) then raise exception 'who'; end if;
  update public.readings set taken_by = p_to where id = r.id;
  insert into public.reading_passes (reading_id, from_id, to_id, note) values (r.id, auth.uid(), p_to, v_note);
  v_from := coalesce((select nullif(name, '') from public.staff_cards where user_id = auth.uid()), (select nullif(full_name, '') from public.profiles where id = auth.uid()), 'House of Venus');
  if p_to <> auth.uid() then insert into public.notifications (user_id, kind, title, body, href, icon) select p_to, 'staff', jsonb_build_object('pl', 'Odczyt dla Ciebie od: ' || v_from, 'en', 'A reading for you from ' || v_from, 'it', 'Una lettura per te da ' || v_from), jsonb_build_object('pl', x, 'en', x, 'it', x), '/desk/reader/queue', 'reading' from (select '#' || r.number || coalesce(' · ' || v_note, '') x) y; end if;
  return jsonb_build_object('ok', true);
end $f$;
revoke all on function public.reading_pass(uuid, uuid, text) from public, anon; grant execute on function public.reading_pass(uuid, uuid, text) to authenticated;
create table if not exists public.reader_phrases (id bigint generated always as identity primary key, user_id uuid not null references public.profiles(id) on delete cascade, h text not null, body text not null check (char_length(body) <= 600), lang text, uses integer not null default 1, thanks integer not null default 0, pinned boolean not null default false, hidden boolean not null default false, last_at timestamptz not null default now(), unique (user_id, h));
alter table public.reader_phrases enable row level security;
revoke all on public.reader_phrases from anon, authenticated; grant select, delete on public.reader_phrases to authenticated; grant update (pinned, hidden) on public.reader_phrases to authenticated;
drop policy if exists "phrases: own" on public.reader_phrases;
create policy "phrases: own" on public.reader_phrases for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create or replace function public.live_phrase() returns trigger language plpgsql security definer set search_path to '' as $f$
declare v text; v_h text;
begin
  if new.side <> 'reader' or new.author is null then return new; end if;
  -- One phrase at a time: long texts are read sentence by sentence.
  for v in select trim(s) from regexp_split_to_table(new.body, '(?<=[.!?…])\s+|\n+') s loop
    continue when char_length(v) not between 18 and 400;
    v_h := md5(lower(regexp_replace(v, '[^[:alnum:]]+', ' ', 'g')));
    if tg_op = 'INSERT' then insert into public.reader_phrases (user_id, h, body, lang) values (new.author, v_h, v, (select lang from public.live_tables where id = new.table_id)) on conflict (user_id, h) do update set uses = public.reader_phrases.uses + 1, last_at = now();
    elsif new.mark = 'yes' and old.mark is distinct from 'yes' then update public.reader_phrases set thanks = thanks + 1 where user_id = new.author and h = v_h; end if;
  end loop;
  return new;
exception when others then return new;
end $f$;
revoke all on function public.live_phrase() from public, anon, authenticated;
drop trigger if exists live_phrase on public.live_lines; create trigger live_phrase after insert or update of mark on public.live_lines for each row execute function public.live_phrase();

-- 7 · SHOP ───────────────────────────────────────────────────────────
alter table public.orders add column if not exists packing jsonb;
create table if not exists public.piece_steps (product_id uuid primary key references public.products(id) on delete cascade, steps jsonb not null default '{}' check (length(steps::text) < 4000), note text check (char_length(note) <= 1000), updated_at timestamptz not null default now());
create table if not exists public.mendings (id bigint generated always as identity primary key, product_id uuid references public.products(id) on delete cascade, what text not null check (char_length(what) between 1 and 200), who text check (char_length(who) <= 120), cost numeric(10,2) check (cost >= 0), before text check (char_length(before) <= 500), after text check (char_length(after) <= 500), note text check (char_length(note) <= 1000), state text not null default 'todo' check (state in ('todo','out','done')), due date, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists mendings_product on public.mendings (product_id);
do $d$ declare t text; begin foreach t in array array['piece_steps','mendings'] loop
  execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon', t); execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  execute format('drop policy if exists "shop team" on public.%I', t); execute format('create policy "shop team" on public.%I for all to authenticated using ((select public.has_role(array[''shop_manager'']::public.app_role[]))) with check ((select public.has_role(array[''shop_manager'']::public.app_role[])))', t);
end loop; end $d$;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('packing', 'packing', false, 6000000, array['image/webp','image/jpeg','image/png']), ('memories', 'memories', false, 4000000, array['image/webp','image/jpeg','image/png']) on conflict (id) do nothing;
drop policy if exists "packing: shop team" on storage.objects;
create policy "packing: shop team" on storage.objects for all to authenticated using (bucket_id = 'packing' and (select public.has_role(array['shop_manager']::public.app_role[]))) with check (bucket_id = 'packing' and (select public.has_role(array['shop_manager']::public.app_role[])));
drop policy if exists "packing: the client looks" on storage.objects;
create policy "packing: the client looks" on storage.objects for select to authenticated using (bucket_id = 'packing' and exists (select 1 from public.orders o where o.id::text = (storage.foldername(objects.name))[1] and o.user_id = (select auth.uid()) and coalesce((o.packing ->> 'share')::boolean, false)));
drop policy if exists "memories: own" on storage.objects;
create policy "memories: own" on storage.objects for all to authenticated using (bucket_id = 'memories' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id = 'memories' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 8 · MODERATION, IDEAS, NOTES, SENTINEL, ACCESS ─────────────────────
create or replace function public.person_story(p_user uuid) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if not public.has_role(array['moderator']::public.app_role[]) then raise exception 'not_allowed'; end if;
  return (select jsonb_build_object('id', p.id, 'name', coalesce(nullif(p.full_name, ''), nullif(c.display_name, ''), split_part(p.email, '@', 1)), 'since', p.created_at, 'blocked', coalesce(p.blocked, false), 'why', p.blocked_reason, 'banned', coalesce(c.banned, false),
    'threads', (select count(*) from public.forum_threads where author_id = p.id), 'posts', (select count(*) from public.forum_posts where author_id = p.id), 'reviews', (select count(*) from public.reviews where author_id = p.id),
    'line', coalesce((select jsonb_agg(x order by x ->> 'at' desc) from (
      select jsonb_build_object('at', r.created_at, 'k', 'report', 's', r.status, 'on', r.target_type, 't', left(r.reason, 300), 'x', left(coalesce(h.title, f.body, w.body, v.body, m.body), 240)) x from public.reports r
        left join public.forum_threads h on r.target_type = 'thread' and h.id = r.target_id left join public.forum_posts f on r.target_type = 'post' and f.id = r.target_id left join public.wall_posts w on r.target_type = 'wall' and w.id = r.target_id left join public.reviews v on r.target_type = 'review' and v.id = r.target_id left join public.direct_messages m on r.target_type = 'message' and m.id = r.target_id
        where p.id in (h.author_id, f.author_id, w.author_id, v.author_id, m.sender_id) or (r.target_type = 'profile' and r.target_id = p.id)
      union all select jsonb_build_object('at', r.created_at, 'k', 'reported', 's', r.status, 'on', r.target_type, 't', left(r.reason, 300)) from public.reports r where r.reporter_id = p.id
      union all select jsonb_build_object('at', f.created_at, 'k', 'hidden', 't', left(f.body, 240)) from public.forum_posts f where f.author_id = p.id and f.hidden
      union all select jsonb_build_object('at', h.created_at, 'k', 'hidden', 't', left(h.title, 240)) from public.forum_threads h where h.author_id = p.id and h.hidden
      union all select jsonb_build_object('at', a.at, 'k', 'team', 'by', (select full_name from public.profiles z where z.id = a.user_id), 't', case when a.after ->> 'blocked' = 'true' then 'blocked' else 'unblocked' end, 'x', a.after ->> 'blocked_reason') from public.admin_changes a where a.tbl = 'profiles' and a.row_key = p.id::text and a.before ->> 'blocked' is distinct from a.after ->> 'blocked'
      union all select jsonb_build_object('at', q.created_at, 'k', 'request', 's', q.status, 't', left(q.title, 200), 'x', left(q.reply, 300)) from public.house_requests q where q.user_id = p.id
      union all select jsonb_build_object('at', m.created_at, 'k', 'message', 's', m.status, 't', left(m.body, 240)) from public.contact_messages m where m.user_id = p.id
    ) z), '[]'::jsonb)) from public.profiles p left join public.community_profiles c on c.id = p.id where p.id = p_user);
end $f$;
revoke all on function public.person_story(uuid) from public, anon; grant execute on function public.person_story(uuid) to authenticated;

create table if not exists public.content_ideas (id bigint generated always as identity primary key, title text not null check (char_length(title) between 1 and 200), body text check (char_length(body) <= 12000), photo text check (char_length(photo) <= 500), link text check (char_length(link) <= 500), tags text[] not null default '{}', state text not null default 'new' check (state in ('new','doing','used','away')), data jsonb not null default '{}' check (length(data::text) < 60000), article_id uuid references public.articles(id) on delete set null, by_user uuid references public.profiles(id) on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists content_ideas_article on public.content_ideas (article_id); create index if not exists content_ideas_by on public.content_ideas (by_user);
alter table public.content_ideas enable row level security; revoke all on public.content_ideas from anon; grant select, insert, update, delete on public.content_ideas to authenticated;
drop policy if exists "ideas: editors" on public.content_ideas;
create policy "ideas: editors" on public.content_ideas for all to authenticated using ((select public.has_role(array['editor']::public.app_role[]))) with check ((select public.has_role(array['editor']::public.app_role[])));

create table if not exists public.admin_notes (id bigint generated always as identity primary key, path text not null check (path ~ '^/[a-z0-9/_?=&.-]{0,200}$'), body text not null check (char_length(body) between 1 and 800), color text not null default 'sun' check (color in ('sun','rose','sage','sky')), team boolean not null default true, by_user uuid not null default auth.uid() references public.profiles(id) on delete cascade, by_name text check (char_length(by_name) <= 80), done_at timestamptz, created_at timestamptz not null default now());
create index if not exists admin_notes_path on public.admin_notes (path) where done_at is null; create index if not exists admin_notes_by on public.admin_notes (by_user);
alter table public.admin_notes enable row level security; revoke all on public.admin_notes from anon; grant select, insert, update, delete on public.admin_notes to authenticated;
drop policy if exists "notes: read" on public.admin_notes; create policy "notes: read" on public.admin_notes for select to authenticated using ((select public.tg_team()) and (team or by_user = (select auth.uid())));
drop policy if exists "notes: write" on public.admin_notes; create policy "notes: write" on public.admin_notes for insert to authenticated with check ((select public.tg_team()) and by_user = (select auth.uid()));
drop policy if exists "notes: change" on public.admin_notes; create policy "notes: change" on public.admin_notes for update to authenticated using ((select public.tg_team()) and (team or by_user = (select auth.uid()))) with check ((select public.tg_team()) and (by_user = (select auth.uid()) or team));
drop policy if exists "notes: remove" on public.admin_notes; create policy "notes: remove" on public.admin_notes for delete to authenticated using (by_user = (select auth.uid()) or (select public.is_admin()));

create table if not exists public.sentinel_log (id bigint generated always as identity primary key, kind text not null, title jsonb not null, body jsonb not null default '{}', href text, at timestamptz not null default now(), seen_at timestamptz, seen_by uuid references public.profiles(id) on delete set null);
create index if not exists sentinel_kind on public.sentinel_log (kind, at desc); create index if not exists sentinel_by on public.sentinel_log (seen_by);
alter table public.sentinel_log enable row level security; revoke all on public.sentinel_log from anon, authenticated; grant select on public.sentinel_log to authenticated; grant update (seen_at, seen_by) on public.sentinel_log to authenticated;
drop policy if exists "sentinel: admin" on public.sentinel_log; create policy "sentinel: admin" on public.sentinel_log for select to authenticated using ((select public.is_admin()));
drop policy if exists "sentinel: seen" on public.sentinel_log; create policy "sentinel: seen" on public.sentinel_log for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create or replace function public.sentinel_say(p_kind text, p_title jsonb, p_body jsonb, p_href text) returns void language plpgsql security definer set search_path to '' as $f$
begin
  if coalesce(((select value -> 'kinds' from public.site_settings where key = 'sentinel') ->> p_kind)::boolean, true) = false then return; end if;
  if exists (select 1 from public.sentinel_log where kind = p_kind and at > now() - interval '12 hours') then return; end if;
  insert into public.sentinel_log (kind, title, body, href) values (p_kind, p_title, p_body, p_href);
  insert into public.notifications (user_id, kind, title, body, href, icon) select id, 'staff', p_title, p_body, p_href, 'bell' from public.profiles where role = 'admin' and not coalesce(blocked, false);
end $f$;
revoke all on function public.sentinel_say(text, jsonb, jsonb, text) from public, anon, authenticated;
-- Every hour: what has changed all at once. Setting «sentinel» {kinds {visits, drop, mail, joins, errors, reports, refunds}, errors, joins, mail}.
create or replace function public.sentinel_tick() returns void language plpgsql security definer set search_path to '' as $f$
declare s jsonb := coalesce((select value from public.site_settings where key = 'sentinel'), '{}'::jsonb); d date := (now() at time zone 'Europe/Warsaw')::date; h int := extract(hour from now() at time zone 'Europe/Warsaw'); v_avg numeric; n int; x numeric;
begin
  if not public.feature_on('sentinel') then return; end if;
  select coalesce(sum(st.n), 0) / 7.0 into v_avg from public.site_stats st where st.kind = 'visit' and st.key = '' and st.day between d - 7 and d - 1;
  if h >= 14 and v_avg >= 10 and not exists (select 1 from public.site_stats st where st.kind = 'visit' and st.key = '' and st.day = d and st.n > 0) then
    perform public.sentinel_say('visits', '{"pl":"Dziś nikt nie wszedł na stronę","en":"Nobody has visited the site today","it":"Oggi nessuno è entrato nel sito"}', jsonb_build_object('pl', 'Zwykle jest ok. ' || round(v_avg) || ' wizyt dziennie. Sprawdź, czy strona się otwiera.', 'en', 'Usually there are about ' || round(v_avg) || ' visits a day. Check that the site opens.', 'it', 'Di solito sono circa ' || round(v_avg) || ' visite al giorno. Controlla che il sito si apra.'), '/admin/stats'); end if;
  select coalesce(sum(st.n), 0) into n from public.site_stats st where st.kind = 'visit' and st.key = '' and st.day = d - 1;
  select coalesce(sum(st.n), 0) / 7.0 into x from public.site_stats st where st.kind = 'visit' and st.key = '' and st.day between d - 8 and d - 2;
  if h between 8 and 12 and x >= 20 and n > 0 and n < x * 0.3 then perform public.sentinel_say('drop', '{"pl":"Wizyty mocno spadły","en":"Visits have dropped a lot","it":"Le visite sono calate molto"}', jsonb_build_object('pl', 'Wczoraj ' || n || ', zwykle ' || round(x) || '.', 'en', 'Yesterday ' || n || ', usually ' || round(x) || '.', 'it', 'Ieri ' || n || ', di solito ' || round(x) || '.'), '/admin/stats'); end if;
  select count(*) into n from public.email_log where status in ('error','failed','bounced') and created_at > now() - interval '3 hours';
  if n >= greatest(1, coalesce((s ->> 'mail')::int, 3)) then perform public.sentinel_say('mail', '{"pl":"E-maile nie wychodzą","en":"E-mails are not going out","it":"Le e-mail non partono"}', jsonb_build_object('pl', n || ' błędów w ostatnich 3 godzinach.', 'en', n || ' errors in the last 3 hours.', 'it', n || ' errori nelle ultime 3 ore.'), '/admin/emails'); end if;
  select count(*) into n from public.profiles where created_at > now() - interval '1 hour';
  select count(*) / 336.0 into x from public.profiles where created_at > now() - interval '14 days';
  if n >= greatest(coalesce((s ->> 'joins')::int, 10), ceil(x * 6)) then perform public.sentinel_say('joins', '{"pl":"Dużo nowych kont naraz","en":"Many new accounts at once","it":"Tante iscrizioni tutte insieme"}', jsonb_build_object('pl', n || ' w ciągu godziny. Sprawdź, czy to prawdziwe osoby.', 'en', n || ' in one hour. Check that they are real people.', 'it', n || ' in un''ora. Controlla che siano persone vere.'), '/admin/users'); end if;
  select count(*) into n from public.client_errors where at > now() - interval '1 hour';
  if n >= greatest(3, coalesce((s ->> 'errors')::int, 20)) then perform public.sentinel_say('errors', '{"pl":"Strona pokazuje dużo błędów","en":"The site shows many errors","it":"Il sito dà tanti errori"}', jsonb_build_object('pl', n || ' w ostatniej godzinie.', 'en', n || ' in the last hour.', 'it', n || ' nell''ultima ora.'), '/admin/control'); end if;
  select count(*) into n from public.gen_orders where status = 'error' and updated_at > now() - interval '6 hours' and not coalesce(is_test, false);
  if n >= 2 then perform public.sentinel_say('reports', '{"pl":"Raporty się nie piszą","en":"Reports are not being written","it":"I report non vengono scritti"}', jsonb_build_object('pl', n || ' zatrzymanych.', 'en', n || ' stopped.', 'it', n || ' fermi.'), '/admin/reports-ai'); end if;
  select (select count(*) from public.gen_orders where refund_due) + (select count(*) from public.live_orders where refund_due) into n;
  if n > 0 then perform public.sentinel_say('refunds', '{"pl":"Pieniądze do oddania","en":"Money to give back","it":"Soldi da restituire"}', jsonb_build_object('pl', 'Czeka: ' || n || '.', 'en', 'Waiting: ' || n || '.', 'it', 'In attesa: ' || n || '.'), '/admin/astro/live'); end if;
  delete from public.sentinel_log where at < now() - interval '180 days';
end $f$;
revoke all on function public.sentinel_tick() from public, anon, authenticated;

-- Who of the team is signed in, from where, and the way to sign a device out.
create or replace function public.team_access() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'user', p.id, 'name', coalesce(nullif(p.full_name, ''), p.email), 'super', p.super, 'role', p.role, 'desks', p.desks, 'started', s.created_at, 'seen', greatest(s.updated_at, s.created_at, s.refreshed_at at time zone 'utc'), 'agent', left(coalesce(s.user_agent, ''), 400), 'here', s.id::text = coalesce(auth.jwt() ->> 'session_id', '')) order by greatest(s.updated_at, s.created_at) desc)
    from auth.sessions s join public.profiles p on p.id = s.user_id where (p.role <> 'customer' or coalesce(cardinality(p.desks), 0) > 0 or p.team_scope is not null) and (s.not_after is null or s.not_after > now())), '[]'::jsonb);
end $f$;
revoke all on function public.team_access() from public, anon; grant execute on function public.team_access() to authenticated;
create or replace function public.team_access_end(p_id uuid) returns boolean language plpgsql security definer set search_path to '' as $f$
declare v uuid;
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  select user_id into v from auth.sessions where id = p_id; if v is null then return false; end if;
  if exists (select 1 from public.profiles where id = v and super) and v <> auth.uid() then raise exception 'super only'; end if;
  if not exists (select 1 from public.profiles where id = v and (role <> 'customer' or coalesce(cardinality(desks), 0) > 0 or team_scope is not null)) then raise exception 'not_allowed'; end if;
  delete from auth.sessions where id = p_id; return true;
end $f$;
revoke all on function public.team_access_end(uuid) from public, anon; grant execute on function public.team_access_end(uuid) to authenticated;
-- The name of the room where the team sees who else is on the same page: only the team knows it.
create table if not exists public.team_rooms (id boolean primary key default true check (id), room uuid not null default gen_random_uuid());
alter table public.team_rooms enable row level security; revoke all on public.team_rooms from anon, authenticated; insert into public.team_rooms default values on conflict do nothing;
create or replace function public.team_room() returns uuid language sql stable security definer set search_path to '' as $f$ select room from public.team_rooms where public.tg_team() $f$;
revoke all on function public.team_room() from public, anon; grant execute on function public.team_room() to authenticated;

-- 9 · UNCLEAR PASSAGES · NOVELTIES ───────────────────────────────────
alter table public.page_feedback add column if not exists passage text check (char_length(passage) <= 700);
create or replace function public.mark_unclear(p_page text, p_passage text, p_why text default null, p_locale text default 'pl') returns boolean language plpgsql security definer set search_path to '' as $f$
begin
  if not public.feature_on('unclear') or char_length(trim(coalesce(p_passage, ''))) < 3 then return false; end if;
  if (select count(*) from public.page_feedback where passage is not null and created_at > now() - interval '1 hour') > 200 then return false; end if;
  insert into public.page_feedback (page, useful, passage, question, locale, user_id, status) values (left(p_page, 160), false, left(trim(p_passage), 700), nullif(left(trim(coalesce(p_why, '')), 500), ''), case when p_locale in ('pl','en','it') then p_locale else 'pl' end, auth.uid(), 'new');
  return true;
exception when check_violation then return false;
end $f$;
revoke all on function public.mark_unclear(text, text, text, text) from public; grant execute on function public.mark_unclear(text, text, text, text) to anon, authenticated;
create or replace function public.my_used() returns jsonb language sql stable security definer set search_path to '' as $f$
  select coalesce(jsonb_object_agg(feature, n), '{}'::jsonb) from (select feature, count(*) n from public.feature_events where user_id = auth.uid() group by 1 order by 2 desc limit 200) x $f$;
revoke all on function public.my_used() from public, anon; grant execute on function public.my_used() to authenticated;
create or replace function public.novelty_tick() returns integer language plpgsql security definer set search_path to '' as $f$
declare r record; n int := 0;
begin
  if not public.feature_on('monthNew') or extract(day from now() at time zone 'Europe/Warsaw') <> 1 then return 0; end if;
  if exists (select 1 from public.notifications where href = '/new' and created_at > now() - interval '20 days') then return 0; end if;
  for r in select distinct e.user_id from public.feature_events e join public.profiles p on p.id = e.user_id and p.role = 'customer' and not coalesce(p.blocked, false) and (p.paused_until is null or p.paused_until < current_date) where e.created_at > now() - interval '90 days' limit 5000 loop
    perform public.notify(r.user_id, 'reminder', jsonb_build_object('pl', 'Trzy nowe rzeczy dla Ciebie', 'en', 'Three new things for you', 'it', 'Tre cose nuove per te'), jsonb_build_object('pl', 'Wybrane według tego, co lubisz otwierać.', 'en', 'Chosen by what you like to open.', 'it', 'Scelte su quello che ti piace aprire.'), '/new', 'star'); n := n + 1;
  end loop;
  return n;
end $f$;
revoke all on function public.novelty_tick() from public, anon, authenticated;

select pg_temp.fix('desk_todo', array[
  $q$    'live', (select count(*)$q$, $q$    'extra', (select count(*) from public.reading_after where q is not null and a is null),
    'live', (select count(*)$q$]);

select pg_temp.fix('account_join_tables', array[
  $q$('book_orders', 'user_id', 'reports'),$q$, $q$('book_orders', 'user_id', 'reports'), ('live_orders', 'user_id', 'readings'), ('reading_after', 'user_id', 'readings'),$q$]);

do $d$ begin
  perform cron.schedule('hov-after', '21 9 * * *', 'select public.after_tick(), public.novelty_tick()');
  perform cron.schedule('hov-sentinel', '41 * * * *', 'select public.sentinel_tick()');
exception when undefined_function or invalid_schema_name then null; end $d$;

notify pgrst, 'reload schema';
select 'OK: database aggiornato' as risultato;
