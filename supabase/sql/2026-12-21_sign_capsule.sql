-- Sign capsule (idea 10): when the bag holds at least `min` available pieces of the same Venus sign, those pieces
-- get `percent` off. Setting site_settings 'capsule' {on, percent, min}; off by default.
create or replace function public.capsule_discount(p_product_ids uuid[], p_currency text, p_rate numeric)
returns table(sign text, n int, amount numeric) language sql stable security definer set search_path = '' as $$
  with cfg as (
    select coalesce((value->>'on')::boolean, false) as on_, least(50, greatest(1, coalesce((value->>'percent')::int, 10))) as pct, greatest(2, coalesce((value->>'min')::int, 3)) as mn
    from public.site_settings where key = 'capsule'
  ), items as (
    select p.*, public.piece_price(p, p_currency, p_rate) as pr from public.products p where p.id = any(p_product_ids) and p.status = 'available'
  ), by_sign as (
    select s as sign, count(*)::int as n, sum(i.pr) as total from items i, unnest(i.venus) s group by s
  )
  select b.sign, b.n, round(b.total * c.pct / 100.0) from by_sign b, cfg c
  where c.on_ and b.n >= c.mn order by b.total desc limit 1;
$$;
revoke all on function public.capsule_discount(uuid[], text, numeric) from public, anon;
grant execute on function public.capsule_discount(uuid[], text, numeric) to authenticated;

-- The capsule of a bag, for the checkout summary.
create or replace function public.capsule_quote(p_product_ids uuid[], p_currency text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('sign', c.sign, 'n', c.n, 'amount', c.amount)
    from public.capsule_discount(p_product_ids, p_currency, case when p_currency = 'EUR' then public.eur_rate() else 1 end) c), '{}'::jsonb);
$$;
revoke all on function public.capsule_quote(uuid[], text) from public;
grant execute on function public.capsule_quote(uuid[], text) to anon, authenticated;

create or replace function public.place_order(p_product_ids uuid[], p_address jsonb, p_shipping_method text, p_notes text, p_currency text default 'PLN', p_code text default null)
returns table(order_id uuid, order_number bigint) language plpgsql security definer set search_path = '' as $fn$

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

  -- Sign capsule (Admin › Venus Lab): pieces of the same Venus sign together get a special price.
  select coalesce(max(c.amount), 0) into v_capsule from public.capsule_discount(p_product_ids, p_currency, v_rate) c;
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
$fn$;
