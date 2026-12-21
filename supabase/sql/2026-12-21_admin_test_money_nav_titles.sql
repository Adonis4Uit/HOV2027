-- APPLIED on 22/12/2026 at 00:05 (approved by the owner; see docs/HANDOFF.md, session 38).
alter table public.tarot_decks add column if not exists titles jsonb not null default '{}'::jsonb;
alter table public.admin_prefs add column if not exists nav jsonb;
alter table public.test_wallets add column if not exists points_unlimited boolean not null default false;

create or replace function public.my_test_money() returns jsonb
language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
declare u uuid := auth.uid();
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'super', public.is_super(),
    'pln', coalesce((select pln from test_wallets where user_id = u), 0),
    'eur', coalesce((select eur from test_wallets where user_id = u), 0),
    'unlimited', coalesce((select points_unlimited from test_wallets where user_id = u), false),
    'points', coalesce((select credits from app_profiles where id = u), 0),
    'tester', coalesce((select site from testers where user_id = u), false),
    'simulate', coalesce((select simulate from testers where user_id = u), false),
    'mode', coalesce((select (value->>'site')::boolean from site_settings where key = 'test_mode'), false));
end $$;

create or replace function public.set_my_test_money(p_pln numeric, p_eur numeric, p_points integer, p_unlimited boolean, p_tester boolean default true) returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare u uuid := auth.uid(); w public.test_wallets; old int; em text;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_pln is null or p_eur is null or p_points is null or p_pln not between 0 and 10000000 or p_eur not between 0 and 10000000 or p_points not between 0 and 10000000 then raise exception 'range'; end if;
  insert into test_wallets (user_id, pln, eur, points_unlimited) values (u, p_pln, p_eur, coalesce(p_unlimited, false))
    on conflict (user_id) do update set pln = excluded.pln, eur = excluded.eur, points_unlimited = excluded.points_unlimited, updated_at = now() returning * into w;
  insert into test_wallet_ledger (user_id, currency, delta, balance, reason) values (u, 'PLN', 0, w.pln, 'set'), (u, 'EUR', 0, w.eur, 'set');
  select email into em from profiles where id = u;
  insert into app_profiles (id, email) values (u, em) on conflict (id) do nothing;
  select credits into old from app_profiles where id = u for update;
  if old is distinct from p_points then
    update app_profiles set credits = p_points, updated_at = now() where id = u;
    insert into app_ledger (user_id, delta, balance, reason, ref) values (u, p_points - coalesce(old, 0), p_points, 'grant', 'admin test');
  end if;
  insert into testers (user_id, site, app, added_by, simulate) values (u, coalesce(p_tester, true), false, u, true)
    on conflict (user_id) do update set site = excluded.site;
  return public.my_test_money();
end $$;
revoke all on function public.my_test_money() from public, anon;
revoke all on function public.set_my_test_money(numeric, numeric, integer, boolean, boolean) from public, anon;
grant execute on function public.my_test_money() to authenticated;
grant execute on function public.set_my_test_money(numeric, numeric, integer, boolean, boolean) to authenticated;

-- Whoever becomes an administrator starts with 10,000 EUR and 800,000 PLN of play money.
create or replace function public.admin_test_start() returns trigger
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  if new.role = 'admin' and (tg_op = 'INSERT' or old.role is distinct from new.role) then
    insert into test_wallets (user_id, pln, eur) values (new.id, 800000, 10000) on conflict (user_id) do nothing;
    insert into testers (user_id, site, app, added_by, simulate) values (new.id, true, false, new.id, true) on conflict (user_id) do nothing;
  end if;
  return new;
end $$;
revoke all on function public.admin_test_start() from public, anon, authenticated;
drop trigger if exists admin_test_start on public.profiles;
create trigger admin_test_start after insert or update of role on public.profiles for each row execute function public.admin_test_start();

insert into public.test_wallets (user_id, pln, eur, points_unlimited)
  select id, case when super then 1000000 else 800000 end, case when super then 100000 else 10000 end, coalesce(super, false) from public.profiles where role = 'admin'
  on conflict (user_id) do update set pln = excluded.pln, eur = excluded.eur, points_unlimited = excluded.points_unlimited, updated_at = now();
insert into public.testers (user_id, site, app, added_by, simulate)
  select id, true, false, id, true from public.profiles where role = 'admin' on conflict (user_id) do nothing;
