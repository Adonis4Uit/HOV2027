-- Staff without limits (owner's request 21/12 15:24): admin and staff skip the daily limit of each report
-- (products.perDay) unless Admin › AI › «Staff without limits» is off (site_settings ai.staffUnlimited = false).
-- Only the limit line of gen_order changes; everything else is as before.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.gen_order'::regproc);
  d := replace(d,
    'if (select count(*) from gen_orders where user_id = u and product = p_product and created_at > now() - interval ''1 day'') >= coalesce(nullif(pr ->> ''perDay'', '''')::int, 12) then',
    'if not (public.is_staff() and coalesce((select (value ->> ''staffUnlimited'')::boolean from site_settings where key = ''ai''), true))
     and (select count(*) from gen_orders where user_id = u and product = p_product and created_at > now() - interval ''1 day'') >= coalesce(nullif(pr ->> ''perDay'', '''')::int, 12) then');
  if position('staffUnlimited' in d) = 0 then raise exception 'gen_order: limit line not found'; end if;
  execute d;
end $$;
