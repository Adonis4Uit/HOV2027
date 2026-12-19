-- AI generators: paid (or free) reports and texts written by the AI chosen for each product.
-- Products live in site_settings key `ai_gen` ({products: {<key>: {...}}}); defaults in apps/web/src/lib/gen-defaults.json.
create table if not exists public.gen_orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity,
  user_id uuid references auth.users on delete set null,
  email text,
  product text not null,
  lang text not null default 'pl',
  input jsonb not null default '{}',
  voice text not null default 'f',
  gift jsonb,
  invoice jsonb,
  consent_at timestamptz,
  status text not null default 'pending' check (status in ('pending','paid','generating','ready','failed','cancelled','refunded')),
  method text,
  price numeric(10,2) not null default 0,
  currency text not null default 'PLN',
  credits integer not null default 0,
  title text,
  body text,
  model text,
  error text,
  tries integer not null default 0,
  is_test boolean not null default false,
  reading_id uuid,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  ready_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists gen_orders_user on public.gen_orders (user_id, created_at desc);
create index if not exists gen_orders_status on public.gen_orders (status, created_at desc);
create unique index if not exists gen_orders_reading on public.gen_orders (reading_id) where reading_id is not null;
alter table public.gen_orders enable row level security;
drop policy if exists gen_orders_own on public.gen_orders;
create policy gen_orders_own on public.gen_orders for select using (user_id = auth.uid() or public.is_staff());
drop policy if exists gen_orders_own_del on public.gen_orders;
create policy gen_orders_own_del on public.gen_orders for delete using (user_id = auth.uid() and status in ('ready','failed','cancelled'));

create table if not exists public.gen_reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid unique references public.gen_orders on delete cascade,
  user_id uuid references auth.users on delete set null,
  product text not null,
  stars smallint not null check (stars between 1 and 5),
  body text,
  name text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.gen_reviews enable row level security;
drop policy if exists gen_reviews_read on public.gen_reviews;
create policy gen_reviews_read on public.gen_reviews for select using (approved or user_id = auth.uid() or public.is_staff());
drop policy if exists gen_reviews_staff on public.gen_reviews;
create policy gen_reviews_staff on public.gen_reviews for all using (public.is_staff()) with check (public.is_staff());

-- A member orders a product. Staff and testers: free and paid at once (is_test). Price 0: free.
-- Venus Point: paid at once from the HOV APP wallet. Transfer / BLIK: pending until the house marks it paid.
create or replace function public.gen_order(p_product text, p_input jsonb, p_lang text default 'pl', p_voice text default 'f',
  p_gift jsonb default null, p_invoice jsonb default null, p_consent boolean default false, p_method text default 'transfer',
  p_currency text default 'PLN', p_email text default null)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare u uuid := auth.uid(); pr jsonb; pln numeric; eurf numeric; cr int; rate numeric; price numeric; st text := 'pending';
  meth text; test boolean := false; bal int; oid uuid; num bigint; em text; acc text;
begin
  if u is null then raise exception 'auth'; end if;
  if p_product !~ '^[a-z0-9_]{2,40}$' then raise exception 'product'; end if;
  select value -> 'products' -> p_product into pr from site_settings where key = 'ai_gen';
  if pr is null then raise exception 'product'; end if;
  if coalesce((pr ->> 'active')::boolean, true) = false then raise exception 'off'; end if;
  if length(coalesce(p_input, '{}')::text) > 20000 then raise exception 'input'; end if;
  if p_currency not in ('PLN', 'EUR') then raise exception 'currency'; end if;
  if (select count(*) from gen_orders where user_id = u and created_at > now() - interval '1 day') >= coalesce(nullif(pr ->> 'perDay', '')::int, 12) then
    raise exception 'limit';
  end if;
  acc := coalesce(pr ->> 'access', 'paid');
  pln := coalesce(nullif(pr -> 'price' ->> 'pln', '')::numeric, 0);
  eurf := nullif(pr -> 'price' ->> 'eur', '')::numeric;
  cr := coalesce(nullif(pr ->> 'credits', '')::int, 0);
  rate := case when p_currency = 'EUR' then public.eur_rate() else 1 end;
  price := case when p_currency = 'EUR' then coalesce(nullif(eurf, 0), round(pln / rate)) else pln end;
  if acc = 'free' then price := 0; cr := 0; end if;
  if public.is_admin() or public.is_tester(u, 'site') or public.is_tester(u, 'app') then
    st := 'paid'; meth := 'test'; test := true;
  elsif price = 0 and cr = 0 then
    st := 'paid'; meth := 'free';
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
    st, meth, case when meth in ('test', 'free', 'credits') then 0 else price end, p_currency,
    case when meth = 'credits' then cr else 0 end, test, case when st = 'paid' then now() end)
  returning id, number into oid, num;
  if meth = 'credits' then insert into app_ledger (user_id, delta, balance, reason, ref) values (u, -cr, bal, 'report', 'gen:' || oid); end if;
  return jsonb_build_object('ok', true, 'id', oid, 'number', num, 'status', st, 'price', price, 'currency', p_currency, 'method', meth);
end $$;
revoke all on function public.gen_order(text, jsonb, text, text, jsonb, jsonb, boolean, text, text, text) from public, anon;
grant execute on function public.gen_order(text, jsonb, text, text, jsonb, jsonb, boolean, text, text, text) to authenticated;

-- The house changes the state of an order (paid, cancelled, refunded). Venus Point go back on refund.
create or replace function public.gen_set_status(p_id uuid, p_status text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare o gen_orders; bal int;
begin
  if not public.is_staff() then raise exception 'forbidden'; end if;
  if p_status not in ('pending', 'paid', 'cancelled', 'refunded', 'failed') then raise exception 'status'; end if;
  select * into o from gen_orders where id = p_id for update;
  if not found then raise exception 'order'; end if;
  if p_status = 'refunded' and o.method = 'credits' and o.credits > 0 and o.status <> 'refunded' and o.user_id is not null then
    update app_profiles set credits = credits + o.credits, updated_at = now() where id = o.user_id returning credits into bal;
    if bal is not null then insert into app_ledger (user_id, delta, balance, reason, ref) values (o.user_id, o.credits, bal, 'refund', 'gen:' || o.id || ':refund'); end if;
  end if;
  update gen_orders set status = p_status, paid_at = case when p_status = 'paid' then coalesce(paid_at, now()) else paid_at end, updated_at = now() where id = p_id;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.gen_set_status(uuid, text) from public, anon;
grant execute on function public.gen_set_status(uuid, text) to authenticated;

-- A member reviews her own ready report (the house approves it before it is shown).
create or replace function public.gen_review(p_order uuid, p_stars int, p_body text, p_name text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare o gen_orders;
begin
  select * into o from gen_orders where id = p_order and user_id = auth.uid() and status = 'ready';
  if not found then raise exception 'order'; end if;
  insert into gen_reviews (order_id, user_id, product, stars, body, name)
  values (o.id, o.user_id, o.product, greatest(1, least(5, p_stars)), nullif(left(trim(coalesce(p_body, '')), 1500), ''), nullif(left(trim(coalesce(p_name, '')), 60), ''))
  on conflict (order_id) do update set stars = excluded.stars, body = excluded.body, name = excluded.name, approved = false;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.gen_review(uuid, int, text, text) from public, anon;
grant execute on function public.gen_review(uuid, int, text, text) to authenticated;
