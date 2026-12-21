-- Gift voucher (idea 15): a single-use fixed discount code with a gift card (from, to, sign, message).
alter table public.discount_codes add column if not exists gift jsonb;
alter table public.discount_codes drop constraint if exists discount_codes_source_check;
alter table public.discount_codes add constraint discount_codes_source_check check (source = any (array['manual', 'referral', 'reward', 'gift']));

-- The card page /gift/<code>: only the gift fields of a gift code, for whoever has the code.
create or replace function public.gift_card(p_code text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object(
      'code', c.code, 'value', c.value, 'from', c.gift->>'from', 'to', c.gift->>'to', 'sign', c.gift->>'sign',
      'message', c.gift->>'message', 'theme', c.gift->>'theme', 'ends_at', c.ends_at,
      'used', c.uses >= coalesce(c.max_uses, 1), 'active', c.active)
    from public.discount_codes c where c.code = upper(trim(p_code)) and c.source = 'gift'), '{}'::jsonb);
$$;
revoke all on function public.gift_card(text) from public;
grant execute on function public.gift_card(text) to anon, authenticated;
notify pgrst, 'reload schema';
