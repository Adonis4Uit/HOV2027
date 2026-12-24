-- House of Venus, 24/12/2026 (session 41): ideas 17, 26, 34, 35, 36, 40, 48, 49, approved by the owner at 16:43.
-- Only additions: two columns on profiles, one on readings, four tables with RLS, new functions, place_order and gen_order extended.

-- 34 the bag that waits + 40 the look of the site chosen by the member ------------------------------------------------
alter table public.profiles add column if not exists bag_reminders boolean not null default false;
alter table public.profiles add column if not exists look jsonb;
alter table public.profiles drop constraint if exists profiles_look_size;
alter table public.profiles add constraint profiles_look_size check (look is null or length(look::text) <= 400);

create table if not exists public.saved_bags (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  product_ids uuid[] not null default '{}',
  locale text not null default 'pl' check (locale in ('pl', 'en', 'it')),
  updated_at timestamptz not null default now(),
  reminded_at timestamptz,
  last_mail timestamptz,
  check (coalesce(array_length(product_ids, 1), 0) <= 40)
);
alter table public.saved_bags enable row level security;
drop policy if exists "bags: own" on public.saved_bags;
create policy "bags: own" on public.saved_bags for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "bags: own delete" on public.saved_bags;
create policy "bags: own delete" on public.saved_bags for delete to authenticated using (user_id = (select auth.uid()));
revoke insert, update on public.saved_bags from anon, authenticated;

-- The bag is kept on our side only after the member's yes; without it nothing is stored and what was there goes.
create or replace function public.save_bag(p_ids uuid[], p_locale text default 'pl', p_on boolean default null)
returns boolean language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); ok boolean; ids uuid[];
begin
  if u is null then return false; end if;
  if p_on is not null then update public.profiles set bag_reminders = p_on where id = u and bag_reminders is distinct from p_on; end if;
  select bag_reminders into ok from public.profiles where id = u;
  ids := array(select distinct p.id from public.products p where p.id = any(coalesce(p_ids, '{}')) order by p.id limit 40);
  if not coalesce(ok, false) or coalesce(array_length(ids, 1), 0) = 0 then
    -- The date of the last e-mail stays (never two letters in the same week), the pieces do not.
    update public.saved_bags set product_ids = '{}', reminded_at = null, updated_at = now() where user_id = u and last_mail is not null;
    delete from public.saved_bags where user_id = u and last_mail is null;
    return coalesce(ok, false);
  end if;
  insert into public.saved_bags as b (user_id, product_ids, locale) values (u, ids, case when p_locale in ('pl', 'en', 'it') then p_locale else 'pl' end)
  on conflict (user_id) do update set locale = excluded.locale,
    updated_at = case when b.product_ids = excluded.product_ids then b.updated_at else now() end,
    reminded_at = case when b.product_ids = excluded.product_ids then b.reminded_at end,
    product_ids = excluded.product_ids;
  return true;
end $f$;
revoke all on function public.save_bag(uuid[], text, boolean) from public, anon;
grant execute on function public.save_bag(uuid[], text, boolean) to authenticated;

-- Every hour: one letter for a bag left alone (after bag_mail.hours, 24 by default; never after four days, never twice in a week).
create or replace function public.bag_tick() returns integer language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare b record; n int := 0; h int;
begin
  if coalesce((select (value->>'bagReminder')::boolean from site_settings where key = 'features'), true) = false then return 0; end if;
  if coalesce((select (value #>> '{}')::boolean from site_settings where key = 'shop_enabled'), true) = false then return 0; end if;
  h := greatest(1, least(72, coalesce((select nullif(value->>'hours', '')::int from site_settings where key = 'bag_mail'), 24)));
  for b in select s.user_id from saved_bags s join profiles p on p.id = s.user_id
    where p.bag_reminders and not coalesce(p.blocked, false) and coalesce(array_length(s.product_ids, 1), 0) > 0
      and s.reminded_at is null and s.updated_at < now() - make_interval(hours => h) and s.updated_at > now() - interval '4 days' - make_interval(hours => h)
      and (s.last_mail is null or s.last_mail < now() - interval '7 days')
      and exists (select 1 from products x where x.id = any(s.product_ids) and x.status = 'available')
      and not exists (select 1 from orders o where o.user_id = s.user_id and o.created_at > s.updated_at)
    limit 200
  loop
    update saved_bags set reminded_at = now(), last_mail = now() where user_id = b.user_id;
    perform mail_event('bag_reminder', b.user_id::text);
    n := n + 1;
  end loop;
  return n;
end $f$;
revoke all on function public.bag_tick() from public, anon, authenticated;

-- 17 back on the rail: pieces that came free in the last days and pieces on hold with the hour they come free. No member is ever shown. ----
create table if not exists public.piece_freed (
  product_id uuid primary key references public.products(id) on delete cascade,
  at timestamptz not null default now()
);
alter table public.piece_freed enable row level security;
revoke all on public.piece_freed from anon, authenticated;

create or replace function public.piece_freed_mark() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if tg_table_name = 'products' then
    if new.status = 'available' and old.status in ('reserved', 'sold') then
      insert into public.piece_freed (product_id) values (new.id) on conflict (product_id) do update set at = now();
    end if;
    return null;
  end if;
  -- A hold that goes: expired, or given back. A hold that ends in an order goes too, but then the piece is reserved and is not shown.
  insert into public.piece_freed (product_id, at) select old.product_id, least(now(), old.expires_at) where exists (select 1 from public.products where id = old.product_id)
  on conflict (product_id) do update set at = excluded.at;
  return null;
end $f$;
revoke all on function public.piece_freed_mark() from public, anon, authenticated;
drop trigger if exists piece_freed_products on public.products;
create trigger piece_freed_products after update of status on public.products for each row execute function public.piece_freed_mark();
drop trigger if exists piece_freed_holds on public.piece_holds;
create trigger piece_freed_holds after delete on public.piece_holds for each row execute function public.piece_freed_mark();

create or replace function public.freed_pieces(p_days integer default 10)
returns table(product_id uuid, state text, at timestamptz) language sql stable security definer set search_path to '' as $f$
  with held as (
    select h.product_id, h.expires_at as at from public.piece_holds h where h.expires_at > now()
  ), free as (
    select f.product_id, f.at from public.piece_freed f where f.at > now() - make_interval(days => greatest(1, least(60, coalesce(p_days, 10))))
    union all select h.product_id, h.expires_at from public.piece_holds h where h.expires_at <= now()
  )
  select p.id, 'held'::text, h.at from held h join public.products p on p.id = h.product_id and p.status = 'available'
  union all
  select p.id, 'free'::text, max(f.at) from free f join public.products p on p.id = f.product_id and p.status = 'available'
    where not exists (select 1 from held h where h.product_id = f.product_id) group by p.id
  order by 2, 3 desc limit 24;
$f$;
revoke all on function public.freed_pieces(integer) from public;
grant execute on function public.freed_pieces(integer) to anon, authenticated;

-- 35 the whole look: three pieces of different kinds together cost less -------------------------------------------------
create or replace function public.look_discount(p_product_ids uuid[], p_currency text, p_rate numeric)
returns table(kinds integer, percent integer, amount numeric) language sql stable security definer set search_path to '' as $f$
  with raw as (select coalesce((select value from public.site_settings where key = 'look_price'), '{}'::jsonb) as v, coalesce((select (value->>'lookPrice')::boolean from public.site_settings where key = 'features'), true) as f),
  cfg as (select f as on_, least(50, greatest(1, coalesce(nullif(v->>'percent', '')::int, 8))) as pct, greatest(2, least(8, coalesce(nullif(v->>'pieces', '')::int, 3))) as mn from raw),
  items as (select p.category, public.piece_price(p, p_currency, p_rate) as pr from public.products p where p.id = any(p_product_ids) and p.status = 'available')
  select t.k, c.pct, round(t.total * c.pct / 100.0) from (select count(distinct category)::int as k, sum(pr) as total from items) t, cfg c where c.on_ and t.k >= c.mn;
$f$;
revoke all on function public.look_discount(uuid[], text, numeric) from public, anon, authenticated;

-- What the bag shows: the better of the two together prices, never both.
create or replace function public.together_quote(p_product_ids uuid[], p_currency text default 'PLN') returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare r numeric := case when p_currency = 'EUR' then public.eur_rate() else 1 end; c record; l record; v jsonb; f boolean;
begin
  if p_currency not in ('PLN', 'EUR') or coalesce(array_length(p_product_ids, 1), 0) not between 1 and 60 then return '{}'::jsonb; end if;
  select * into c from public.capsule_discount(p_product_ids, p_currency, r);
  select * into l from public.look_discount(p_product_ids, p_currency, r);
  if coalesce(l.amount, 0) > coalesce(c.amount, 0) then return jsonb_build_object('kind', 'look', 'n', l.kinds, 'percent', l.percent, 'amount', l.amount); end if;
  if coalesce(c.amount, 0) > 0 then return jsonb_build_object('kind', 'capsule', 'sign', c.sign, 'n', c.n, 'amount', c.amount); end if;
  -- Nothing yet: how many kinds are missing for the look.
  select coalesce((select value from public.site_settings where key = 'look_price'), '{}'::jsonb), coalesce((select (value->>'lookPrice')::boolean from public.site_settings where key = 'features'), true) into v, f;
  if not f then return '{}'::jsonb; end if;
  return jsonb_build_object('kind', 'soon', 'percent', least(50, greatest(1, coalesce(nullif(v->>'percent', '')::int, 8))),
    'missing', greatest(2, least(8, coalesce(nullif(v->>'pieces', '')::int, 3))) - (select count(distinct category)::int from public.products where id = any(p_product_ids) and status = 'available'));
end $f$;
revoke all on function public.together_quote(uuid[], text) from public;
grant execute on function public.together_quote(uuid[], text) to anon, authenticated;

-- 26 the answers to the questions of the matrix: only for the person who writes them -----------------------------------
create table if not exists public.matrix_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  point text not null check (point ~ '^[a-z0-9_]{1,24}$'),
  arcanum integer not null check (arcanum between 1 and 22),
  question text not null check (length(question) between 1 and 400),
  answer text not null check (length(answer) between 1 and 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists matrix_notes_user on public.matrix_notes (user_id, created_at desc);
alter table public.matrix_notes enable row level security;
drop policy if exists "matrix notes: own" on public.matrix_notes;
create policy "matrix notes: own" on public.matrix_notes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.matrix_notes from anon;

-- 36 every new circle of the club brings a present: a code and Venus Points ---------------------------------------------
create table if not exists public.club_gifts (
  user_id uuid not null references public.profiles(id) on delete cascade,
  tier integer not null check (tier between 1 and 4),
  code text, percent integer not null default 0, points integer not null default 0,
  ends_at timestamptz, created_at timestamptz not null default now(), seen_at timestamptz,
  primary key (user_id, tier)
);
alter table public.club_gifts enable row level security;
drop policy if exists "club gifts: own" on public.club_gifts;
create policy "club gifts: own" on public.club_gifts for select to authenticated using (user_id = (select auth.uid()) or (select public.is_staff()));
revoke all on public.club_gifts from anon;
revoke insert, update, delete on public.club_gifts from authenticated;

create or replace function public.club_pieces(p_user uuid) returns integer language sql stable security definer set search_path to '' as $f$
  -- As on the page of the club: only pieces that carry a Venus sign, only orders that were paid.
  select count(*)::int from public.orders o join public.order_items i on i.order_id = o.id join public.products p on p.id = i.product_id
  where o.user_id = p_user and o.status in ('paid', 'shipped', 'delivered') and coalesce(array_length(p.venus, 1), 0) > 0;
$f$;
revoke all on function public.club_pieces(uuid) from public, anon, authenticated;

create or replace function public.club_give(p_user uuid) returns integer language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare cfg jsonb; n int; i int; mins int[] := array[1, 3, 6, 10]; pct int; vp int; days int; c text; e timestamptz; bal int; given int := 0; em text;
begin
  if coalesce((select (value->>'clubGifts')::boolean from site_settings where key = 'features'), true) = false then return 0; end if;
  perform pg_advisory_xact_lock(hashtextextended('club:' || p_user::text, 0));
  if exists (select 1 from profiles where id = p_user and blocked) then return 0; end if;
  cfg := coalesce((select value from site_settings where key = 'club_gifts'), '{}'::jsonb);
  days := greatest(7, least(730, coalesce(nullif(cfg->>'days', '')::int, 180)));
  n := club_pieces(p_user);
  select email into em from profiles where id = p_user;
  for i in 1..4 loop
    c := 'KLUB' || i || '-' || upper(substr(md5('club' || p_user::text || i), 1, 6));
    if n < mins[i] then
      -- Pieces sent back: an unused code of a circle no longer reached goes to sleep.
      update discount_codes set active = false where code = c and only_user = p_user and uses = 0 and active and exists (select 1 from club_gifts g where g.user_id = p_user and g.tier = i and g.code = c);
      continue;
    end if;
    if exists (select 1 from club_gifts g where g.user_id = p_user and g.tier = i) then
      update discount_codes set active = true where code = c and only_user = p_user and uses = 0 and not active;
      continue;
    end if;
    pct := greatest(0, least(50, coalesce(nullif(cfg->'percent'->>(i - 1), '')::int, (array[5, 7, 10, 15])[i])));
    vp := greatest(0, least(2000, coalesce(nullif(cfg->'points'->>(i - 1), '')::int, (array[20, 40, 80, 150])[i])));
    e := now() + make_interval(days => days);
    if pct > 0 then
      insert into discount_codes (code, kind, value, min_subtotal, starts_at, ends_at, max_uses, per_user, first_order_only, active, only_user, source, note)
      select c, 'percent', pct, 0, now(), e, 1, 1, false, true, p_user, 'reward', 'Klub ' || i || ' · ' || coalesce(em, p_user::text) where not exists (select 1 from discount_codes where code = c);
    end if;
    if vp > 0 then
      insert into app_profiles (id) values (p_user) on conflict (id) do nothing;
      update app_profiles set credits = credits + vp, updated_at = now() where id = p_user returning credits into bal;
      insert into app_ledger (user_id, delta, balance, reason, ref) values (p_user, vp, bal, 'club', 'club:' || i);
    end if;
    insert into club_gifts (user_id, tier, code, percent, points, ends_at) values (p_user, i, case when pct > 0 then c end, pct, vp, case when pct > 0 then e end);
    given := given + 1;
    if pct > 0 or vp > 0 then
      perform notify(p_user, 'club',
        jsonb_build_object('pl', 'Nowy krąg klubu: mamy dla Ciebie prezent', 'en', 'A new circle of the club: a present for you', 'it', 'Un nuovo cerchio del club: un regalo per te'),
        jsonb_build_object('pl', concat_ws(' · ', case when pct > 0 then 'kod ' || c || ' (−' || pct || '%)' end, case when vp > 0 then '+' || vp || ' Venus Points' end),
          'en', concat_ws(' · ', case when pct > 0 then 'code ' || c || ' (−' || pct || '%)' end, case when vp > 0 then '+' || vp || ' Venus Points' end),
          'it', concat_ws(' · ', case when pct > 0 then 'codice ' || c || ' (−' || pct || '%)' end, case when vp > 0 then '+' || vp || ' Venus Points' end)),
        '/account/club', 'gift');
    end if;
  end loop;
  return given;
end $f$;
revoke all on function public.club_give(uuid) from public, anon, authenticated;

-- The page of the club asks for the presents of the member who is signed in.
create or replace function public.club_mine(p_seen boolean default false) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid();
begin
  if u is null then return '[]'::jsonb; end if;
  if p_seen then update public.club_gifts set seen_at = now() where user_id = u and seen_at is null; else perform public.club_give(u); end if;
  return coalesce((select jsonb_agg(jsonb_build_object('tier', g.tier, 'code', g.code, 'percent', g.percent, 'points', g.points, 'ends_at', g.ends_at, 'fresh', g.seen_at is null,
    'used', coalesce(d.uses, 0) > 0, 'live', coalesce(d.active, false) and (d.ends_at is null or d.ends_at > now())) order by g.tier)
    from public.club_gifts g left join public.discount_codes d on d.code = g.code where g.user_id = u), '[]'::jsonb);
end $f$;
revoke all on function public.club_mine(boolean) from public, anon;
grant execute on function public.club_mine(boolean) to authenticated;

create or replace function public.club_tick() returns integer language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare r record; n int := 0;
begin
  for r in select distinct o.user_id from orders o where o.user_id is not null and o.updated_at > now() - interval '40 days' loop n := n + club_give(r.user_id); end loop;
  return n;
end $f$;
revoke all on function public.club_tick() from public, anon, authenticated;

-- 48 the same report a year later ----------------------------------------------------------------------------------------
create or replace function public.gen_again_for(p_user uuid, p_product text) returns integer language sql stable security definer set search_path to '' as $f$
  with v as (select coalesce((select value->'again' from public.site_settings where key = 'ai_gen'), '{}'::jsonb) as a, coalesce((select (value->>'reportAgain')::boolean from public.site_settings where key = 'features'), true) as f)
  select case when v.f and exists (select 1 from public.gen_orders g where g.user_id = p_user and g.product = p_product and g.status = 'ready' and not g.refund_due
        and g.created_at <= now() - make_interval(days => greatest(30, least(730, coalesce(nullif(v.a->>'days', '')::int, 335)))))
      -- once a year: a newer one of the same kind starts the year again
      and not exists (select 1 from public.gen_orders g where g.user_id = p_user and g.product = p_product and g.status in ('paid', 'generating', 'retry', 'ready')
        and g.created_at > now() - make_interval(days => greatest(30, least(730, coalesce(nullif(v.a->>'days', '')::int, 335)))))
    then greatest(0, least(90, coalesce(nullif(v.a->>'percent', '')::int, 20))) else 0 end from v;
$f$;
revoke all on function public.gen_again_for(uuid, text) from public, anon, authenticated;

create or replace function public.gen_again() returns jsonb language sql stable security definer set search_path to '' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('product', x.product, 'id', x.id, 'at', x.created_at, 'percent', x.pct) order by x.created_at desc), '[]'::jsonb) from (
    select distinct on (g.product) g.product, g.id, g.created_at, public.gen_again_for(auth.uid(), g.product) as pct
    from public.gen_orders g where g.user_id = auth.uid() and auth.uid() is not null and g.status = 'ready' order by g.product, g.created_at desc) x where x.pct > 0;
$f$;
revoke all on function public.gen_again() from public, anon;
grant execute on function public.gen_again() to authenticated;

create table if not exists public.gen_again_sent (order_id uuid primary key references public.gen_orders(id) on delete cascade, at timestamptz not null default now());
alter table public.gen_again_sent enable row level security;
revoke all on public.gen_again_sent from anon, authenticated;

create or replace function public.gen_again_tick() returns integer language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare r record; n int := 0;
begin
  for r in select distinct on (g.user_id, g.product) g.id, g.user_id, g.product, gen_again_for(g.user_id, g.product) as pct
    from gen_orders g join profiles p on p.id = g.user_id and not coalesce(p.blocked, false)
    where g.status = 'ready' and not g.is_test and g.created_at between now() - interval '400 days' and now() - interval '30 days' order by g.user_id, g.product, g.created_at desc
  loop
    if r.pct <= 0 or exists (select 1 from gen_again_sent s where s.order_id = r.id) then continue; end if;
    insert into gen_again_sent (order_id) values (r.id);
    perform notify(r.user_id, 'report',
      jsonb_build_object('pl', 'Minął rok od Twojego raportu', 'en', 'A year since your report', 'it', 'È passato un anno dal tuo report'),
      jsonb_build_object('pl', 'Ten sam raport, nowy rok: −' || r.pct || '%, z danymi już wpisanymi.', 'en', 'The same report, a new year: −' || r.pct || '%, with your details already filled in.', 'it', 'Lo stesso report, un anno nuovo: −' || r.pct || '%, con i tuoi dati già scritti.'),
      '/reports?again=' || r.id, 'letters');
    n := n + 1;
  end loop;
  return n;
end $f$;
revoke all on function public.gen_again_tick() from public, anon, authenticated;

-- 49 who wrote a reading -------------------------------------------------------------------------------------------------
alter table public.readings add column if not exists written_by uuid references public.profiles(id) on delete set null;
create or replace function public.reading_writer() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if new.body is distinct from old.body and coalesce(new.body, '') <> '' and auth.uid() is not null and (old.written_by is null or old.body is null) then new.written_by := auth.uid(); end if;
  return new;
end $f$;
revoke all on function public.reading_writer() from public, anon, authenticated;
drop trigger if exists reading_writer on public.readings;
create trigger reading_writer before update of body on public.readings for each row execute function public.reading_writer();

-- Two clocks: every hour the bags, every morning the club and the reports of a year ago.
select cron.schedule('hov-bags', '47 * * * *', 'select public.bag_tick()');
select cron.schedule('hov-club', '19 7 * * *', 'select public.club_tick(), public.gen_again_tick()');

-- place_order: the better of the two together prices. gen_order: the price of a year later.
CREATE OR REPLACE FUNCTION public.place_order(p_product_ids uuid[], p_address jsonb, p_shipping_method text, p_notes text, p_currency text DEFAULT 'PLN'::text, p_code text DEFAULT NULL::text)
 RETURNS TABLE(order_id uuid, order_number bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_count int;
  v_rate numeric := case when p_currency = 'EUR' then public.eur_rate() else 1 end;
  v_subtotal numeric(10,2);
  v_shipping numeric(10,2);
  v_discount numeric(10,2) := 0;
  v_rates jsonb;
  v_order uuid;
  v_number bigint;
  v_code_id uuid;
  v_code text;
  v_kind text;
  v_amount numeric;
  v_error text;
  v_capsule numeric := 0;
begin
  if v_uid is null then raise exception 'auth_required'; end if;
  if p_currency not in ('PLN', 'EUR') then raise exception 'bad_currency'; end if;
  if p_product_ids is null or array_length(p_product_ids, 1) is null then raise exception 'empty_cart'; end if;
  if not coalesce((select (value)::text::boolean from public.site_settings where key = 'shop_enabled'), true) then
    raise exception 'shop_closed';
  end if;
  select email into v_email from public.profiles where id = v_uid;

  perform 1 from public.products where id = any(p_product_ids) for update;
  if exists (select 1 from public.piece_holds h where h.product_id = any(p_product_ids) and h.user_id <> v_uid and h.expires_at > now()) then
    raise exception 'held';
  end if;
  select count(*), coalesce(sum(public.piece_price(p, p_currency, v_rate)), 0)
    into v_count, v_subtotal
    from public.products p where p.id = any(p_product_ids) and p.status = 'available';
  if v_count <> (select count(distinct x) from unnest(p_product_ids) x) then raise exception 'unavailable'; end if;

  select value into v_rates from public.site_settings where key = 'shipping';
  v_shipping := case
    when p_shipping_method = 'pickup' then 0
    when v_subtotal >= round(coalesce((v_rates ->> 'free_over')::numeric, 1e9) / v_rate) then 0
    when p_shipping_method = 'eu' then round(coalesce((v_rates ->> 'eu')::numeric, 60) / v_rate)
    else round(coalesce((v_rates ->> 'pl')::numeric, 25) / v_rate) end;

  if nullif(trim(coalesce(p_code, '')), '') is not null then
    select f.code_id, f.code, f.kind, f.amount, f.error into v_code_id, v_code, v_kind, v_amount, v_error
      from public.discount_for(p_code, v_uid, v_subtotal, p_currency, v_rate) f;
    if v_error is not null then raise exception 'code_%', v_error; end if;
    if v_kind = 'shipping' then v_shipping := 0; else v_discount := v_amount; end if;
  end if;

  -- Together prices: the sign capsule (Admin › Venus Lab) or the whole look (three kinds of pieces); the better one, never both.
  select greatest(coalesce((select max(c.amount) from public.capsule_discount(p_product_ids, p_currency, v_rate) c), 0), coalesce((select max(l.amount) from public.look_discount(p_product_ids, p_currency, v_rate) l), 0)) into v_capsule;
  v_discount := least(v_subtotal, v_discount + v_capsule);

  insert into public.orders (user_id, email, currency, fx_rate, subtotal, shipping, discount, discount_code, total, shipping_method, shipping_address, notes)
  values (v_uid, v_email, p_currency, case when p_currency = 'EUR' then v_rate end, v_subtotal, v_shipping, v_discount, v_code, greatest(v_subtotal - v_discount, 0) + v_shipping, p_shipping_method, p_address, left(p_notes, 2000))
  returning id, number into v_order, v_number;

  if v_code_id is not null then
    insert into public.discount_redemptions (code_id, user_id, order_id, amount, currency) values (v_code_id, v_uid, v_order, greatest(v_discount - v_capsule, 0), p_currency);
    update public.discount_codes set uses = uses + 1 where id = v_code_id;
    update public.profiles set referred_by = (select owner_id from public.discount_codes where id = v_code_id)
      where id = v_uid and referred_by is null and exists (select 1 from public.discount_codes where id = v_code_id and source = 'referral');
  end if;

  insert into public.order_items (order_id, product_id, slug, title, price, image)
  select v_order, p.id, p.slug, p.title, public.piece_price(p, p_currency, v_rate), p.images[1]
  from public.products p where p.id = any(p_product_ids);

  update public.products set status = 'reserved' where id = any(p_product_ids);
  delete from public.piece_holds where product_id = any(p_product_ids);
  return query select v_order, v_number;
end;
$function$;

CREATE OR REPLACE FUNCTION public.gen_order(p_product text, p_input jsonb, p_lang text DEFAULT 'pl'::text, p_voice text DEFAULT 'f'::text, p_gift jsonb DEFAULT NULL::jsonb, p_invoice jsonb DEFAULT NULL::jsonb, p_consent boolean DEFAULT false, p_method text DEFAULT 'transfer'::text, p_currency text DEFAULT 'PLN'::text, p_email text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare u uuid := auth.uid(); pr jsonb; pln numeric; eurf numeric; cr int; rate numeric; price numeric; st text := 'pending';
  meth text; test boolean := false; bal int; again int; oid uuid; num bigint; em text; acc text;
begin
  if u is null then raise exception 'auth'; end if;
  if p_product !~ '^[a-z0-9_]{2,40}$' then raise exception 'product'; end if;
  select value -> 'products' -> p_product into pr from site_settings where key = 'ai_gen';
  if pr is null then raise exception 'product'; end if;
  if coalesce((pr ->> 'active')::boolean, true) = false then raise exception 'off'; end if;
  if length(coalesce(p_input, '{}')::text) > 20000 then raise exception 'input'; end if;
  if p_currency not in ('PLN', 'EUR') then raise exception 'currency'; end if;
  if not (public.is_staff() and coalesce((select (value ->> 'staffUnlimited')::boolean from site_settings where key = 'ai'), true))
     and (select count(*) from gen_orders where user_id = u and product = p_product and created_at > now() - interval '1 day') >= coalesce(nullif(pr ->> 'perDay', '')::int, 12) then
    raise exception 'limit';
  end if;
  acc := coalesce(pr ->> 'access', 'paid');
  pln := coalesce(nullif(pr -> 'price' ->> 'pln', '')::numeric, 0);
  eurf := nullif(pr -> 'price' ->> 'eur', '')::numeric;
  cr := coalesce(nullif(pr ->> 'credits', '')::int, 0);
  rate := case when p_currency = 'EUR' then public.eur_rate() else 1 end;
  price := case when p_currency = 'EUR' then coalesce(nullif(eurf, 0), round(pln / rate)) else pln end;
  if acc = 'free' then price := 0; cr := 0; end if;
  -- The same report a year later costs less (ai_gen.again).
  again := public.gen_again_for(u, p_product);
  if again > 0 then price := round(price * (100 - again) / 100.0); cr := round(cr * (100 - again) / 100.0); end if;
  if public.is_admin() or public.is_tester(u, 'site') or public.is_tester(u, 'app') then
    st := 'paid'; meth := 'test'; test := true;
  elsif price = 0 and cr = 0 then
    st := 'paid'; meth := 'free';
  elsif p_method = 'premium' then
    if not p_consent then raise exception 'consent'; end if;
    -- One at a time per member: two quick taps can never take two reports.
    perform pg_advisory_xact_lock(hashtextextended('gen_premium:' || u::text, 0));
    if coalesce((public.gen_premium() ->> 'left')::int, 0) < 1 then raise exception 'premium'; end if;
    st := 'paid'; meth := 'premium';
  elsif p_method = 'credits' then
    if cr <= 0 then raise exception 'method'; end if;
    if not p_consent then raise exception 'consent'; end if;
    update app_profiles set credits = credits - cr, updated_at = now() where id = u and credits >= cr returning credits into bal;
    if bal is null then return jsonb_build_object('ok', false, 'need', 'credits', 'cost', cr); end if;
    st := 'paid'; meth := 'credits';
  else
    if price <= 0 then raise exception 'method'; end if;
    if not p_consent then raise exception 'consent'; end if;
    meth := case when p_method in ('transfer', 'blik') then p_method else 'transfer' end;
  end if;
  em := nullif(lower(trim(coalesce(p_email, ''))), '');
  if em is not null and (length(em) > 200 or em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then raise exception 'email'; end if;
  insert into gen_orders (user_id, email, product, lang, input, voice, gift, invoice, consent_at, status, method, price, currency, credits, is_test, paid_at)
  values (u, coalesce(em, (select email from auth.users where id = u)), p_product,
    case when p_lang in ('pl', 'en', 'it') then p_lang else 'pl' end, coalesce(p_input, '{}'),
    case when p_voice in ('f', 'm', 'n') then p_voice else 'f' end, p_gift, p_invoice, case when p_consent then now() end,
    st, meth, case when meth in ('test', 'free', 'credits', 'premium') then 0 else price end, p_currency,
    case when meth = 'credits' then cr else 0 end, test, case when st = 'paid' then now() end)
  returning id, number into oid, num;
  if meth = 'credits' then insert into app_ledger (user_id, delta, balance, reason, ref) values (u, -cr, bal, 'report', 'gen:' || oid); end if;
  return jsonb_build_object('ok', true, 'id', oid, 'number', num, 'status', st, 'price', price, 'currency', p_currency, 'method', meth);
end $function$;
