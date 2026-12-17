-- HOV APP areas, deep readings and promotions (session 23). Additive: replaces app_gate / app_unlock /
-- app_persona_unlock / app_join with the same signatures, adds app_birthday_gift, app_invite_redeem, app_deep_readings.

-- 1. app_gate: kinds "area.<key>" read site_settings.app_areas; "deep.<kind>" have their own defaults.
create or replace function public.app_gate(p_kind text)
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
declare k text := left(p_kind, 40); a jsonb; m text; c int; s jsonb; d jsonb; g jsonb; saved boolean; cc text;
begin
  if k like 'area.%' then
    a := (select value from public.site_settings where key = 'app_areas') -> 'rules' -> substr(k, 6);
    m := coalesce(a->>'mode', 'open');
    c := case when (a->>'cost') ~ '^\d{1,6}$' then (a->>'cost')::int else 10 end;
    return jsonb_build_object('mode', case when m in ('open', 'account') then 'free' when m in ('credits', 'premium', 'either') then m else 'closed' end,
      'cost', greatest(0, least(100000, c)));
  end if;
  s := coalesce((select value from public.site_settings where key = 'app_plans'), '{}'::jsonb);
  d := '{"selfscan":{"mode":"either","cost":10},"scanCompare":{"mode":"either","cost":5},"scanLive":{"mode":"either","cost":8},"scanCouple":{"mode":"either","cost":5},"wardrobeScan":{"mode":"either","cost":3},"scanHistory":{"mode":"free","cost":0},"paletteShop":{"mode":"free","cost":0},"matrix":{"mode":"either","cost":20},"compat":{"mode":"either","cost":10},"tarot":{"mode":"either","cost":5},"natalWheel":{"mode":"either","cost":10},"solarReturn":{"mode":"either","cost":15},"weeklyAudio":{"mode":"premium","cost":0},"course":{"mode":"either","cost":30},"cardStats":{"mode":"premium","cost":0},"voiceReading":{"mode":"free","cost":0},"venusTwin":{"mode":"premium","cost":0},"rituals":{"mode":"free","cost":0},"wallpaper":{"mode":"free","cost":0},"boards":{"mode":"free","cost":0},"deep.matrix":{"mode":"credits","cost":15},"deep.compat":{"mode":"credits","cost":12},"deep.tarot":{"mode":"credits","cost":8},"deep.solar":{"mode":"credits","cost":12},"deep.scan":{"mode":"credits","cost":10}}'::jsonb;
  g := coalesce(s->'gates'->k, d->k);
  saved := s->'gates' ? k;
  cc := s->'costs'->>k;
  return jsonb_build_object(
    'mode', case when g->>'mode' in ('free', 'premium', 'credits', 'either') then g->>'mode' else 'either' end,
    'cost', greatest(0, least(100000, coalesce(
      case when saved and (g->>'cost') ~ '^\d{1,6}$' then (g->>'cost')::int end,
      case when cc ~ '^\d{1,6}$' then cc::int end,
      case when (g->>'cost') ~ '^\d{1,6}$' then (g->>'cost')::int end, 10))));
end $$;

-- 2. Unlock: a closed area (coming soon / hidden) cannot be bought.
create or replace function public.app_unlock(p_kind text, p_key text default '')
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare u uuid := auth.uid(); a public.app_profiles; g jsonb; m text; cost integer; bal integer;
  r text := 'unlock:' || left(p_kind, 40) || ':' || left(coalesce(p_key, ''), 80);
begin
  if u is null then raise exception 'auth'; end if;
  if public.is_admin() then
    return jsonb_build_object('ok', true, 'admin', true, 'credits', coalesce((select credits from public.app_profiles where id = u), 0));
  end if;
  select * into a from public.app_profiles where id = u for update;
  if not found then raise exception 'join'; end if;
  g := public.app_gate(p_kind); m := g->>'mode'; cost := (g->>'cost')::int;
  if m = 'closed' then return jsonb_build_object('ok', false, 'need', 'closed', 'credits', a.credits); end if;
  if public.is_tester(u, 'app') then return jsonb_build_object('ok', true, 'credits', a.credits, 'test', true); end if;
  if m = 'free' then return jsonb_build_object('ok', true, 'credits', a.credits, 'free', true); end if;
  if exists (select 1 from public.app_ledger where user_id = u and ref = r) then
    return jsonb_build_object('ok', true, 'credits', a.credits, 'already', true);
  end if;
  if m in ('premium', 'either') and a.premium_until is not null and a.premium_until > now() then
    return jsonb_build_object('ok', true, 'credits', a.credits, 'premium', true);
  end if;
  if m = 'premium' then return jsonb_build_object('ok', false, 'need', 'premium', 'credits', a.credits); end if;
  if a.credits < cost then return jsonb_build_object('ok', false, 'credits', a.credits, 'cost', cost); end if;
  update public.app_profiles set credits = credits - cost, updated_at = now() where id = u returning credits into bal;
  insert into public.app_ledger (user_id, delta, balance, reason, ref) values (u, -cost, bal, 'unlock', r);
  return jsonb_build_object('ok', true, 'credits', bal, 'cost', cost);
end $$;

create or replace function public.app_persona_unlock(p_persona uuid, p_kind text, p_key text default '')
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare a public.app_personas; g jsonb; m text; cost integer; bal integer;
  r text := 'unlock:' || left(p_kind, 40) || ':' || left(coalesce(p_key, ''), 80);
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select * into a from public.app_personas where id = p_persona for update;
  if not found then raise exception 'persona'; end if;
  g := public.app_gate(p_kind); m := g->>'mode'; cost := (g->>'cost')::int;
  if m = 'closed' then return jsonb_build_object('ok', false, 'need', 'closed', 'credits', a.credits); end if;
  if m = 'free' then return jsonb_build_object('ok', true, 'credits', a.credits, 'free', true); end if;
  if exists (select 1 from public.app_persona_ledger where persona_id = p_persona and ref = r) then
    return jsonb_build_object('ok', true, 'credits', a.credits, 'already', true);
  end if;
  if m in ('premium', 'either') and a.premium_until is not null and a.premium_until > now() then
    return jsonb_build_object('ok', true, 'credits', a.credits, 'premium', true);
  end if;
  if m = 'premium' then return jsonb_build_object('ok', false, 'need', 'premium', 'credits', a.credits); end if;
  if a.credits < cost then return jsonb_build_object('ok', false, 'credits', a.credits, 'cost', cost); end if;
  update public.app_personas set credits = credits - cost, updated_at = now() where id = p_persona returning credits into bal;
  insert into public.app_persona_ledger (persona_id, delta, balance, reason, ref) values (p_persona, -cost, bal, 'unlock', r);
  return jsonb_build_object('ok', true, 'credits', bal, 'cost', cost);
end $$;

-- 3. Join: same as before, plus the Premium trial days of app_promo.
create or replace function public.app_join(p_locale text default 'en', p_origin text default 'web')
returns public.app_profiles language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare u uuid := auth.uid(); r public.app_profiles; w integer; td integer;
begin
  if u is null then raise exception 'auth'; end if;
  select * into r from public.app_profiles where id = u;
  if found then return r; end if;
  select greatest(0, least(500, coalesce((value->>'welcome')::integer, 10))) into w from public.site_settings where key = 'app_plans';
  w := coalesce(w, 10);
  insert into public.app_profiles (id, email, display_name, locale, birth_date, birth_time, birth_city_name, birth_tz, birth_lat, birth_lng, sun_sign, moon_sign, venus_sign, origin, credits)
  select p.id, p.email, p.full_name, case when p_locale in ('en','pl','it') then p_locale else 'en' end,
         p.birth_date, p.birth_time, p.birth_city_name, p.birth_tz, p.birth_lat, p.birth_lng, p.sun_sign, p.moon_sign, p.venus_sign,
         case when p_origin in ('web','apk','ios') then p_origin else 'web' end, w
  from public.profiles p where p.id = u
  on conflict (id) do nothing;
  if not found then
    insert into public.app_profiles (id, locale, origin, credits)
    values (u, case when p_locale in ('en','pl','it') then p_locale else 'en' end, case when p_origin in ('web','apk','ios') then p_origin else 'web' end, w)
    on conflict (id) do nothing;
  end if;
  if w > 0 then insert into public.app_ledger (user_id, delta, balance, reason) values (u, w, w, 'welcome'); end if;
  select greatest(0, least(90, coalesce((value->>'trialDays')::integer, 0))) into td from public.site_settings where key = 'app_promo';
  if coalesce(td, 0) > 0 and not exists (select 1 from public.app_ledger where user_id = u and ref = 'trial') then
    update public.app_profiles set premium_until = greatest(coalesce(premium_until, now()), now()) + make_interval(days => td), updated_at = now() where id = u;
    insert into public.app_ledger (user_id, delta, balance, reason, ref) values (u, 0, w, 'trial', 'trial');
  end if;
  select * into r from public.app_profiles where id = u;
  return r;
end $$;

-- 4. Birthday gift: once a year, in the 7 days from the birthday (Warsaw time).
create or replace function public.app_birthday_gift()
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare u uuid := auth.uid(); a public.app_profiles; vp integer; today date := (now() at time zone 'Europe/Warsaw')::date; b date; bal integer; v_ref text;
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select greatest(0, least(500, coalesce((value->>'birthdayVp')::integer, 0))) into vp from public.site_settings where key = 'app_promo';
  if coalesce(vp, 0) = 0 then return jsonb_build_object('ok', true, 'given', 0); end if;
  select * into a from public.app_profiles where id = u for update;
  if not found or a.birth_date is null then return jsonb_build_object('ok', true, 'given', 0); end if;
  b := (date_trunc('year', today::timestamp) + (a.birth_date - date_trunc('year', a.birth_date::timestamp)::date) * interval '1 day')::date;
  if today < b or today > b + 7 then
    b := (date_trunc('year', today::timestamp) - interval '1 year' + (a.birth_date - date_trunc('year', a.birth_date::timestamp)::date) * interval '1 day')::date;
    if today < b or today > b + 7 then return jsonb_build_object('ok', true, 'given', 0); end if;
  end if;
  v_ref := 'bday:' || extract(year from b)::int;
  if exists (select 1 from public.app_ledger l where l.user_id = u and l.ref = v_ref) then return jsonb_build_object('ok', true, 'given', 0); end if;
  update public.app_profiles set credits = credits + vp, updated_at = now() where id = u returning credits into bal;
  insert into public.app_ledger (user_id, delta, balance, reason, ref) values (u, vp, bal, 'birthday', v_ref);
  return jsonb_build_object('ok', true, 'given', vp, 'credits', bal);
end $$;

-- 5. Invite a friend: the new member enters (or arrives with) the code of who invited, within 14 days of joining.
create or replace function public.app_invite_redeem(p_code text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare u uuid := auth.uid(); me public.app_profiles; host uuid; pr jsonb; mine integer; theirs integer; mx integer; n integer; bal integer;
  code text := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Fa-f]', '', 'g'));
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  pr := coalesce((select value from public.site_settings where key = 'app_promo'), '{}'::jsonb);
  mine := greatest(0, least(500, coalesce((pr->>'friendVp')::int, 0)));
  theirs := greatest(0, least(500, coalesce((pr->>'inviteVp')::int, 0)));
  mx := greatest(0, least(100, coalesce((pr->>'inviteMax')::int, 10)));
  if mine = 0 and theirs = 0 then return jsonb_build_object('ok', false, 'error', 'off'); end if;
  if length(code) <> 10 then return jsonb_build_object('ok', false, 'error', 'code'); end if;
  select * into me from public.app_profiles where id = u for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'join'); end if;
  if me.created_at < now() - interval '14 days' then return jsonb_build_object('ok', false, 'error', 'late'); end if;
  if exists (select 1 from public.app_ledger where user_id = u and ref like 'invited:%') then return jsonb_build_object('ok', false, 'error', 'used'); end if;
  select id into host from public.app_profiles where upper(left(replace(id::text, '-', ''), 10)) = code and id <> u limit 1;
  if host is null then return jsonb_build_object('ok', false, 'error', 'code'); end if;
  select count(*) into n from public.app_ledger where user_id = host and ref like 'invite:%';
  if mine > 0 then
    update public.app_profiles set credits = credits + mine, updated_at = now() where id = u returning credits into bal;
    insert into public.app_ledger (user_id, delta, balance, reason, ref) values (u, mine, bal, 'invited', 'invited:' || host);
  else
    insert into public.app_ledger (user_id, delta, balance, reason, ref) values (u, 0, me.credits, 'invited', 'invited:' || host);
  end if;
  if theirs > 0 and n < mx then
    update public.app_profiles set credits = credits + theirs, updated_at = now() where id = host returning credits into bal;
    insert into public.app_ledger (user_id, delta, balance, reason, ref) values (host, theirs, bal, 'invite', 'invite:' || u);
  end if;
  return jsonb_build_object('ok', true, 'given', mine);
end $$;

revoke all on function public.app_birthday_gift() from public, anon;
revoke all on function public.app_invite_redeem(text) from public, anon;
grant execute on function public.app_birthday_gift() to authenticated;
grant execute on function public.app_invite_redeem(text) to authenticated;

-- 6. Deep readings: written by the edge function hov-deep (service role), read and deleted by their owner.
create table if not exists public.app_deep_readings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('matrix', 'compat', 'tarot', 'solar', 'scan')),
  subject text not null default '',
  lang text not null default 'en',
  title text not null default '',
  body text not null default '',
  model text,
  cost integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists app_deep_readings_user on public.app_deep_readings (user_id, created_at desc);
alter table public.app_deep_readings enable row level security;
drop policy if exists "own deep readings" on public.app_deep_readings;
create policy "own deep readings" on public.app_deep_readings for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "delete own deep readings" on public.app_deep_readings;
create policy "delete own deep readings" on public.app_deep_readings for delete to authenticated using (user_id = (select auth.uid()));

-- 7. Refund of a deep reading the AI could not write (hov-deep, service role only).
create or replace function public.app_deep_refund(p_user uuid, p_n integer, p_ref text)
returns integer language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare bal integer;
begin
  if p_n <= 0 or exists (select 1 from public.app_ledger where user_id = p_user and ref = p_ref) then return null; end if;
  update public.app_profiles set credits = credits + p_n, updated_at = now() where id = p_user returning credits into bal;
  insert into public.app_ledger (user_id, delta, balance, reason, ref) values (p_user, p_n, bal, 'refund', p_ref);
  return bal;
end $$;
revoke all on function public.app_deep_refund(uuid, integer, text) from public, anon, authenticated;
grant execute on function public.app_deep_refund(uuid, integer, text) to service_role;
