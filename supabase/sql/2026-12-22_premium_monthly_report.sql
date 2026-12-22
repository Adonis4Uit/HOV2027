-- One report a month in Premium (owner's list, point 14). Setting: site_settings.app_plans.reportsPerMonth (0 = off, default 1).
-- gen_premium(): what the buttons show. gen_order(): the new method «premium». A refunded or cancelled order gives the month back.
create or replace function public.gen_premium()
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $function$
declare u uuid := auth.uid(); per int; used int; act boolean; m0 timestamptz;
begin
  select greatest(0, least(31, coalesce(nullif(value ->> 'reportsPerMonth', '')::int, 1))) into per from site_settings where key = 'app_plans';
  per := coalesce(per, 1);
  if u is null then return jsonb_build_object('active', false, 'per', per, 'left', 0); end if;
  select coalesce(premium_until > now(), false) into act from app_profiles where id = u;
  m0 := date_trunc('month', now() at time zone 'Europe/Warsaw') at time zone 'Europe/Warsaw';
  select count(*) into used from gen_orders where user_id = u and method = 'premium' and status not in ('refunded', 'cancelled') and created_at >= m0;
  return jsonb_build_object('active', coalesce(act, false), 'per', per, 'left', case when coalesce(act, false) then greatest(0, per - used) else 0 end);
end $function$;
revoke all on function public.gen_premium() from public, anon;
grant execute on function public.gen_premium() to authenticated, service_role;

create or replace function public.gen_order(p_product text, p_input jsonb, p_lang text default 'pl'::text, p_voice text default 'f'::text, p_gift jsonb default null::jsonb, p_invoice jsonb default null::jsonb, p_consent boolean default false, p_method text default 'transfer'::text, p_currency text default 'PLN'::text, p_email text default null::text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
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
