-- B36 · Joining two accounts of the same person (25/12/2026).
-- Who: the client herself, signed in to the account she KEEPS, with a code sent to the e-mail of the other one.
-- What moves: orders, readings, reports, saved things, wardrobe, diaries, Salon posts, paid Venus Points and Premium.
-- What does not: welcome points, sign-in, newsletter. The other account is closed, and removed after some days (Admin › Users).
-- An administrator can take it apart again until that day.

create table if not exists public.account_joins (
  id uuid primary key default gen_random_uuid(),
  keep_id uuid not null references public.profiles(id) on delete cascade,
  old_id uuid references public.profiles(id) on delete set null,
  old_email text not null,
  locale text not null default 'pl',
  code text,
  tries smallint not null default 0,
  status text not null default 'asked' check (status in ('asked', 'proved', 'done', 'undone', 'dropped')),
  moved jsonb not null default '[]'::jsonb,
  counts jsonb not null default '{}'::jsonb,
  points integer not null default 0,
  premium interval,
  handle text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '20 minutes',
  done_at timestamptz,
  undone_at timestamptz,
  removed_at timestamptz
);
create index if not exists account_joins_keep on public.account_joins (keep_id, created_at desc);
create index if not exists account_joins_old on public.account_joins (old_id);
alter table public.account_joins enable row level security;
-- No policy on purpose: the row holds a code. Everybody goes through the functions below.
revoke all on public.account_joins from public, anon, authenticated;
grant all on public.account_joins to service_role;

create or replace function public.account_join_days() returns integer language sql stable security definer set search_path to '' as $f$
  select greatest(1, least(365, coalesce((select case when value ->> 'days' ~ '^\d{1,3}$' then (value ->> 'days')::int end from public.site_settings where key = 'account_join'), 30)))
$f$;
revoke all on function public.account_join_days() from public, anon, authenticated;

/* a***@g***.com */
create or replace function public.email_mask(p text) returns text language sql immutable set search_path to '' as $f$
  select case when p like '%_@_%' then left(split_part(p, '@', 1), 1) || '***@' || split_part(p, '@', 2) else '***' end
$f$;
revoke all on function public.email_mask(text) from public, anon, authenticated;

-- Two guards put the author back on every change: they let the joining through (the mark lives only inside its transaction).
create or replace function public.dm_guard() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if coalesce(current_setting('hov.join', true), '') = 'on' then return new; end if;
  new.body := old.body; new.sender_id := old.sender_id; new.recipient_id := old.recipient_id; new.created_at := old.created_at;
  return new;
end $f$;

create or replace function public.forum_guard() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if coalesce(current_setting('hov.join', true), '') = 'on' then return new; end if;
  if not public.has_role(array['moderator'::public.app_role]) then
    if tg_table_name = 'forum_threads' then
      new.pinned := old.pinned; new.locked := old.locked; new.hidden := old.hidden; new.category_id := old.category_id;
      new.reply_count := old.reply_count; new.last_post_at := old.last_post_at;
    else
      new.hidden := old.hidden; new.thread_id := old.thread_id;
    end if;
    new.author_id := old.author_id;
    if new.body is distinct from old.body then new.edited_at := now(); end if;
  end if;
  return new;
end $f$;

create or replace function public.member_items_guard() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if coalesce(current_setting('hov.join', true), '') = 'on' then return new; end if;
  if tg_op = 'INSERT' and (select count(*) from public.member_items where user_id = new.user_id) >= 3000 then raise exception 'too_many'; end if;
  new.updated_at := now();
  return new;
end $f$;

-- Points that may be given away: also the ones that came from the other account (they were paid or given there).
create or replace function public.point_gift_free(p_user uuid) returns integer language sql stable security definer set search_path to '' as $f$
  select greatest(0, least(
    coalesce((select credits from public.app_profiles where id = p_user), 0),
    coalesce((select sum(delta) from public.app_ledger where user_id = p_user and reason in ('order', 'premium', 'club', 'grant', 'gift_out', 'gift_back', 'join_in', 'join_out')), 0)))::int
$f$;
revoke all on function public.point_gift_free(uuid) from public, anon, authenticated;

/* Everything that belongs to a person: table and the column that points at her. */
create or replace function public.account_join_tables() returns table (tbl text, col text, topic text) language sql immutable set search_path to '' as $f$
  values ('orders', 'user_id', 'orders'), ('withdrawals', 'user_id', ''), ('discount_redemptions', 'user_id', ''), ('discount_codes', 'only_user', 'codes'), ('discount_codes', 'owner_id', ''),
    ('readings', 'user_id', 'readings'), ('gen_orders', 'user_id', 'reports'), ('gen_questions', 'user_id', ''), ('gen_reviews', 'user_id', ''), ('app_deep_readings', 'user_id', 'readings'), ('app_orders', 'user_id', ''),
    ('saved_charts', 'user_id', 'saved'), ('member_items', 'user_id', 'saved'), ('app_saves', 'user_id', 'saved'), ('boards', 'user_id', 'saved'), ('saved_bags', 'user_id', ''),
    ('wishlist', 'user_id', 'wishes'), ('wishlist_shares', 'user_id', ''), ('similar_alerts', 'user_id', 'wishes'), ('piece_holds', 'user_id', ''), ('piece_hold_log', 'user_id', ''), ('cart_holds', 'user_id', ''), ('venus_alerts_sent', 'user_id', ''),
    ('closet_items', 'user_id', 'closet'), ('card_diary', 'user_id', 'diary'), ('matrix_notes', 'user_id', 'diary'), ('app_daily_cards', 'user_id', ''), ('course_progress', 'user_id', ''), ('ai_chats', 'user_id', ''),
    ('member_reminders', 'user_id', ''), ('member_trash', 'user_id', ''), ('notifications', 'user_id', ''), ('house_requests', 'user_id', 'requests'), ('page_feedback', 'user_id', ''),
    ('looks', 'user_id', 'salon'), ('look_votes', 'user_id', ''), ('challenge_entries', 'user_id', ''), ('reviews', 'author_id', 'salon'),
    ('forum_threads', 'author_id', 'salon'), ('forum_posts', 'author_id', 'salon'), ('wall_posts', 'author_id', 'salon'), ('wall_posts', 'profile_id', ''), ('salon_likes', 'user_id', ''), ('week_answers', 'author_id', 'salon'),
    ('direct_messages', 'sender_id', 'messages'), ('direct_messages', 'recipient_id', 'messages'),
    ('auction_bids', 'user_id', ''), ('auctions', 'winner_id', ''), ('club_gifts', 'user_id', ''), ('birthday_gifts', 'user_id', ''), ('point_gifts', 'from_user', ''), ('point_gifts', 'to_user', ''),
    ('profiles', 'referred_by', ''), ('customer_notes', 'user_id', ''), ('team_reminders', 'customer_id', '')
$f$;
revoke all on function public.account_join_tables() from public, anon, authenticated;

/* What is left of a Premium that was paid or given (a free trial does not add up). */
create or replace function public.account_join_premium(p_user uuid) returns interval language sql stable security definer set search_path to '' as $f$
  select premium_until - now() from public.app_profiles where id = p_user and premium_until > now()
    and exists (select 1 from public.app_ledger l where l.user_id = p_user and l.reason in ('premium', 'grant') and coalesce(l.ref, '') <> 'trial')
$f$;
revoke all on function public.account_join_premium(uuid) from public, anon, authenticated;

create or replace function public.account_join_counts(p_user uuid) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare s record; n bigint; r jsonb := '{}'::jsonb;
begin
  for s in select * from public.account_join_tables() where topic <> '' loop
    execute format('select count(*) from public.%I where %I = $1', s.tbl, s.col) into n using p_user;
    if n > 0 then r := r || jsonb_build_object(s.topic, coalesce((r ->> s.topic)::bigint, 0) + n); end if;
  end loop;
  n := public.point_gift_free(p_user);
  if n > 0 then r := r || jsonb_build_object('points', n); end if;
  if public.account_join_premium(p_user) is not null then r := r || jsonb_build_object('premium', greatest(1, ceil(extract(epoch from public.account_join_premium(p_user)) / 86400))); end if;
  return r;
end $f$;
revoke all on function public.account_join_counts(uuid) from public, anon, authenticated;

/* Moves every row from one person to the other and keeps a list of what moved, so that it can go back. A row she already has stays where it is. */
create or replace function public.account_join_move(p_from uuid, p_to uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare s record; r record; pk text[]; keys jsonb; one jsonb; done jsonb := '[]'::jsonb;
begin
  for s in select * from public.account_join_tables() loop
    select array_agg(a.attname::text) into pk from pg_catalog.pg_index i join pg_catalog.pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = format('public.%I', s.tbl)::regclass and i.indisprimary;
    keys := '[]'::jsonb;
    for r in execute format('select t.ctid as c, to_jsonb(t) as j from public.%I t where t.%I = $1', s.tbl, s.col) using p_from loop
      begin
        execute format('update public.%I set %I = $1 where ctid = $2', s.tbl, s.col) using p_to, r.c;
        select coalesce(jsonb_object_agg(k, r.j -> k), '{}'::jsonb) into one from unnest(pk) k where k <> s.col;
        keys := keys || jsonb_build_array(one);
      exception when unique_violation or check_violation then null;
      end;
    end loop;
    if keys <> '[]'::jsonb then done := done || jsonb_build_array(jsonb_build_object('t', s.tbl, 'c', s.col, 'k', keys)); end if;
  end loop;
  return done;
end $f$;
revoke all on function public.account_join_move(uuid, uuid) from public, anon, authenticated;

/* 1 · Asks for the code. The answer never says whether that address has an account. */
create or replace function public.account_join_ask(p_email text, p_locale text default 'pl') returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); m text := lower(trim(coalesce(p_email, ''))); me public.profiles; o public.profiles; j uuid;
begin
  if u is null then return '{"error":"auth"}'; end if;
  if not public.feature_on('accountJoin') then return '{"error":"off"}'; end if;
  select * into me from public.profiles where id = u;
  if not found or me.blocked then return '{"error":"help"}'; end if;
  if m !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(m) > 200 then return '{"error":"email"}'; end if;
  if m = lower(coalesce(me.email, '')) then return '{"error":"same"}'; end if;
  perform pg_advisory_xact_lock(hashtextextended('hov.join.' || u::text, 0));
  if (select count(*) from public.account_joins where keep_id = u and created_at > now() - interval '1 day') >= 5
    or (select count(*) from public.account_joins where old_email = m and created_at > now() - interval '1 day') >= 5 then return '{"error":"many"}'; end if;
  update public.account_joins set status = 'dropped', code = null where keep_id = u and status in ('asked', 'proved');
  -- The address people sign in with (auth), not the copy in the profile.
  select p.* into o from auth.users a join public.profiles p on p.id = a.id where lower(a.email) = m and a.id <> u limit 1;
  insert into public.account_joins (keep_id, old_id, old_email, locale, code)
    values (u, o.id, m, case when p_locale in ('pl', 'en', 'it') then p_locale else 'pl' end,
      lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0')) returning id into j;
  -- An account already closed by a joining has nothing left to bring.
  if o.id is not null and coalesce(o.blocked_reason, '') <> 'joined' then perform public.mail_event('account_join_code', j::text); end if;
  return jsonb_build_object('id', j);
end $f$;
revoke all on function public.account_join_ask(text, text) from public, anon;
grant execute on function public.account_join_ask(text, text) to authenticated;

/* 2 · The code: right = the list of what will move. Five attempts. */
create or replace function public.account_join_prove(p_id uuid, p_code text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare j public.account_joins; o public.profiles;
begin
  select * into j from public.account_joins where id = p_id and keep_id = auth.uid() for update;
  if not found or j.status not in ('asked', 'proved') then return '{"error":"gone"}'; end if;
  if j.expires_at < now() then update public.account_joins set status = 'dropped', code = null where id = j.id; return '{"error":"late"}'; end if;
  if j.status = 'asked' then
    if j.tries >= 5 then update public.account_joins set status = 'dropped', code = null where id = j.id; return '{"error":"tries"}'; end if;
    if j.old_id is null or j.code is null or regexp_replace(coalesce(p_code, ''), '\D', '', 'g') <> j.code then
      update public.account_joins set tries = tries + 1 where id = j.id;
      return jsonb_build_object('error', case when j.tries >= 4 then 'tries' else 'code' end, 'left', greatest(0, 4 - j.tries));
    end if;
  end if;
  select * into o from public.profiles where id = j.old_id;
  if not found or o.role <> 'customer' or o.super or o.blocked or exists (select 1 from public.community_profiles where id = o.id and banned) then
    update public.account_joins set status = 'dropped', code = null where id = j.id; return '{"error":"help"}';
  end if;
  update public.account_joins set status = 'proved', code = null, expires_at = now() + interval '30 minutes' where id = j.id;
  return jsonb_build_object('ok', true, 'counts', public.account_join_counts(o.id), 'since', o.created_at, 'days', public.account_join_days(),
    'fill', coalesce((select jsonb_agg(k) from (select 'birth' k from public.profiles m where m.id = j.keep_id and m.birth_date is null and o.birth_date is not null
      union all select 'phone' from public.profiles m where m.id = j.keep_id and coalesce(m.phone, '') = '' and coalesce(o.phone, '') <> ''
      union all select 'measures' from public.profiles m where m.id = j.keep_id and coalesce(m.measures, '{}'::jsonb) = '{}'::jsonb and coalesce(o.measures, '{}'::jsonb) <> '{}'::jsonb) x), '[]'::jsonb));
end $f$;
revoke all on function public.account_join_prove(uuid, text) from public, anon;
grant execute on function public.account_join_prove(uuid, text) to authenticated;

/* 3 · The joining itself: all or nothing. */
create or replace function public.account_join_do(p_id uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); j public.account_joins; o public.profiles; a public.app_profiles; cp public.community_profiles; n integer; bal integer; rest interval; what jsonb; list jsonb; claims text := coalesce(current_setting('request.jwt.claims', true), '');
begin
  select * into j from public.account_joins where id = p_id and keep_id = u for update;
  if not found or j.status <> 'proved' then return '{"error":"gone"}'; end if;
  if j.expires_at < now() then update public.account_joins set status = 'dropped' where id = j.id; return '{"error":"late"}'; end if;
  perform 1 from public.profiles where id in (u, j.old_id) order by id for update;
  select * into o from public.profiles where id = j.old_id;
  if not found or o.role <> 'customer' or o.super or o.blocked or (select blocked from public.profiles where id = u) then return '{"error":"help"}'; end if;
  what := public.account_join_counts(o.id);
  -- From here the house moves the rows, not a visitor: the guards for visitors stay out of the way.
  perform set_config('request.jwt.claims', '{}', true), set_config('hov.join', 'on', true);

  -- Points paid or given (never the welcome ones) and what is left of Premium.
  select * into a from public.app_profiles where id = o.id for update;
  n := 0;
  if found then
    n := public.point_gift_free(o.id); rest := public.account_join_premium(o.id);
    if n > 0 or rest is not null then
      insert into public.app_profiles (id, email, locale, credits) select id, email, locale, 0 from public.profiles where id = u on conflict (id) do nothing;
      update public.app_profiles set credits = credits + n, premium_until = case when rest is null then premium_until else greatest(coalesce(premium_until, now()), now()) + rest end, updated_at = now() where id = u returning credits into bal;
      if n > 0 then insert into public.app_ledger (user_id, delta, balance, reason, ref) values (u, n, bal, 'join_in', 'join:' || j.id); end if;
      update public.app_profiles set credits = credits - n, premium_until = case when rest is null then premium_until end, updated_at = now() where id = o.id returning credits into bal;
      if n > 0 then insert into public.app_ledger (user_id, delta, balance, reason, ref) values (o.id, -n, bal, 'join_out', 'join:' || j.id); end if;
    end if;
  end if;

  -- Her page in the Salon: if only the other account had one, it comes along with its name.
  select * into cp from public.community_profiles where id = o.id;
  if found and not exists (select 1 from public.community_profiles where id = u) then
    update public.community_profiles set handle = 'old_' || substr(md5(o.id::text || clock_timestamp()::text), 1, 12), visible = false where id = o.id;
    cp.id := u; insert into public.community_profiles select cp.*;
    update public.account_joins set handle = cp.handle where id = j.id;
  end if;
  -- The notes of the team on both.
  update public.customer_notes k set notes = left(concat_ws(E'\n— — —\n', nullif(k.notes, ''), nullif(x.notes, '')), 20000), tags = (select array_agg(distinct g) from unnest(coalesce(k.tags, '{}') || coalesce(x.tags, '{}')) g)
    from public.customer_notes x where k.user_id = u and x.user_id = o.id;

  list := public.account_join_move(o.id, u);

  -- What is missing in the profile she keeps.
  update public.profiles m set
    full_name = coalesce(nullif(m.full_name, ''), o.full_name), phone = coalesce(nullif(m.phone, ''), o.phone), address = case when coalesce(m.address, '{}'::jsonb) = '{}'::jsonb then o.address else m.address end,
    gender = coalesce(m.gender, o.gender), measures = case when coalesce(m.measures, '{}'::jsonb) = '{}'::jsonb then o.measures else m.measures end,
    palette = coalesce(m.palette, o.palette), look = coalesce(m.look, o.look), referred_by = nullif(coalesce(m.referred_by, o.referred_by), u)
    where m.id = u;
  if (select birth_date from public.profiles where id = u) is null and o.birth_date is not null then
    update public.profiles set birth_date = o.birth_date, birth_time = o.birth_time, birth_city_id = o.birth_city_id, birth_city_name = o.birth_city_name, birth_tz = o.birth_tz, birth_lat = o.birth_lat, birth_lng = o.birth_lng,
      sun_sign = o.sun_sign, moon_sign = o.moon_sign, venus_sign = o.venus_sign, ascendant_sign = o.ascendant_sign, element = o.element, chart = o.chart, chart_updated_at = o.chart_updated_at where id = u;
  end if;

  -- The other account closes and is signed out everywhere.
  update public.profiles set blocked = true, blocked_reason = 'joined', blocked_at = now(), venus_alerts = false, week_recap = false, bag_reminders = false, price_alerts = false, care_reminders = false, ritual_reminders = false, venus_twin = false where id = o.id;
  delete from public.push_devices where user_id = o.id;
  delete from auth.sessions where user_id = o.id;
  update public.account_joins set status = 'done', done_at = now(), moved = list, counts = what, points = n, premium = rest where id = j.id;
  perform set_config('request.jwt.claims', claims, true), set_config('hov.join', '', true);
  perform public.mail_event('account_joined', j.id::text);
  perform public.admin_event('privacy', '⇄ ' || coalesce((select email from public.profiles where id = u), '') || ' + ' || j.old_email, '/admin/users#joined');
  return jsonb_build_object('ok', true, 'counts', what, 'days', public.account_join_days());
end $f$;
revoke all on function public.account_join_do(uuid) from public, anon;
grant execute on function public.account_join_do(uuid) to authenticated;

/* What she joined before (for the page). */
create or replace function public.account_join_mine() returns jsonb language sql stable security definer set search_path to '' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'email', public.email_mask(old_email), 'at', done_at, 'counts', counts, 'ends', case when removed_at is null then done_at + make_interval(days => public.account_join_days()) end) order by done_at desc), '[]'::jsonb)
  from public.account_joins where keep_id = auth.uid() and status = 'done'
$f$;
revoke all on function public.account_join_mine() from public, anon;
grant execute on function public.account_join_mine() to authenticated;

/* Admin › Users: the list, taking one apart, and nothing else. */
create or replace function public.account_join_list() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_agg(x) from (select j.id, j.keep_id, p.email as keep_email, j.old_id, j.old_email, j.status, j.counts, j.points, j.done_at, j.undone_at, j.removed_at, j.done_at + make_interval(days => public.account_join_days()) as ends
    from public.account_joins j join public.profiles p on p.id = j.keep_id where j.status in ('done', 'undone') order by j.done_at desc limit 200) x), '[]'::jsonb);
end $f$;
revoke all on function public.account_join_list() from public, anon;
grant execute on function public.account_join_list() to authenticated;

create or replace function public.account_join_undo(p_id uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare j public.account_joins; s jsonb; keys jsonb; n integer; bal integer; back integer := 0; claims text := coalesce(current_setting('request.jwt.claims', true), '');
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select * into j from public.account_joins where id = p_id for update;
  if not found or j.status <> 'done' or j.old_id is null or j.removed_at is not null then return '{"error":"gone"}'; end if;
  perform set_config('request.jwt.claims', '{}', true), set_config('hov.join', 'on', true);
  for s in select x from jsonb_array_elements(j.moved) x loop
    keys := s -> 'k';
    if (select bool_and(k ? 'id' and (select count(*) from jsonb_object_keys(k)) = 1) from jsonb_array_elements(keys) k) then
      execute format('update public.%I t set %I = $1 where %I = $2 and t.id::text = any($3)', s ->> 't', s ->> 'c', s ->> 'c') using j.old_id, j.keep_id, (select array_agg(k ->> 'id') from jsonb_array_elements(keys) k);
    else
      execute format('update public.%I t set %I = $1 where %I = $2 and to_jsonb(t) @> any($3)', s ->> 't', s ->> 'c', s ->> 'c') using j.old_id, j.keep_id, (select array_agg(k) from jsonb_array_elements(keys) k);
    end if;
    get diagnostics n = row_count; back := back + n;
  end loop;
  -- The name in the Salon goes back to the page it came from.
  if j.handle is not null and exists (select 1 from public.community_profiles where id = j.keep_id and handle = j.handle) then
    update public.community_profiles set handle = 'me_' || substr(md5(j.keep_id::text || clock_timestamp()::text), 1, 12) where id = j.keep_id;
    update public.community_profiles o set handle = j.handle, visible = k.visible from public.community_profiles k where o.id = j.old_id and k.id = j.keep_id;
  end if;
  -- Points: as many as are still there. Premium: the days that came with it.
  select least(j.points, coalesce((select credits from public.app_profiles where id = j.keep_id), 0)) into n;
  if n > 0 then
    update public.app_profiles set credits = credits - n, updated_at = now() where id = j.keep_id returning credits into bal;
    insert into public.app_ledger (user_id, delta, balance, reason, ref) values (j.keep_id, -n, bal, 'join_out', 'join:' || j.id);
    update public.app_profiles set credits = credits + n, updated_at = now() where id = j.old_id returning credits into bal;
    insert into public.app_ledger (user_id, delta, balance, reason, ref) values (j.old_id, n, bal, 'join_in', 'join:' || j.id);
  end if;
  if j.premium is not null then
    update public.app_profiles set premium_until = premium_until - j.premium, updated_at = now() where id = j.keep_id;
    update public.app_profiles set premium_until = j.done_at + j.premium, updated_at = now() where id = j.old_id;
  end if;
  update public.profiles set blocked = false, blocked_reason = null, blocked_at = null where id = j.old_id and blocked_reason = 'joined';
  update public.account_joins set status = 'undone', undone_at = now(), moved = '[]'::jsonb where id = j.id;
  perform set_config('request.jwt.claims', claims, true), set_config('hov.join', '', true);
  return jsonb_build_object('ok', true, 'rows', back, 'points', n);
end $f$;
revoke all on function public.account_join_undo(uuid) from public, anon;
grant execute on function public.account_join_undo(uuid) to authenticated;

/* Every night: closed accounts are removed after the days chosen; codes never used are thrown away. */
create or replace function public.account_join_tick() returns integer language plpgsql security definer set search_path to '' as $f$
declare r record; n integer := 0;
begin
  delete from public.account_joins where status in ('asked', 'proved', 'dropped') and created_at < now() - interval '3 days';
  for r in select j.id, j.old_id from public.account_joins j join public.profiles p on p.id = j.old_id
    where j.status = 'done' and j.removed_at is null and j.done_at < now() - make_interval(days => public.account_join_days())
      and p.role = 'customer' and not p.super and p.blocked_reason = 'joined' and not exists (select 1 from public.orders o where o.user_id = p.id) limit 50 loop
    update public.account_joins set removed_at = now(), old_email = public.email_mask(old_email), moved = '[]'::jsonb where id = r.id;
    delete from auth.users where id = r.old_id;
    n := n + 1;
  end loop;
  return n;
end $f$;
revoke all on function public.account_join_tick() from public, anon, authenticated;
do $$ begin perform cron.unschedule('hov-joins'); exception when others then null; end $$;
select cron.schedule('hov-joins', '53 3 * * *', 'select public.account_join_tick()');
notify pgrst, 'reload schema';
