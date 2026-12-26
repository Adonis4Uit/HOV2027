-- N90 (26/12/2026): separate panels (desks), panel ideas F3, F4, F5, F6, F7, F10, F13, F14, the titles of the team and the live table (F24, F-LIVE).
-- Nothing that exists is deleted: new tables, new columns, new functions; run_member_reminders learns reminders for one day only (F23).

-- 0 · Separate panels (desks): profiles.desks says which working panels a person has: reader | moderator | shop | content --------------
-- An administrator has them all and may also wear the titles of an astrologer. Who has only «reader» sees readings and live tables, nothing else.
alter table public.profiles add column if not exists desks text[] not null default '{}';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_desks_check') then
    alter table public.profiles add constraint profiles_desks_check check (desks <@ array['reader','moderator','shop','content']);
  end if;
end $$;
create or replace function public.has_desk(p_desk text) returns boolean language sql stable security definer set search_path to '' as $f$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and p_desk = any(desks) and not coalesce(blocked, false));
$f$;
create or replace function public.has_role(p_roles public.app_role[]) returns boolean language sql stable security definer set search_path to '' as $f$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and (role = 'admin' or role = any(p_roles)
    or (not coalesce(blocked, false) and (('moderator' = any(desks) and 'moderator'::public.app_role = any(p_roles)) or ('shop' = any(desks) and 'shop_manager'::public.app_role = any(p_roles)) or ('content' = any(desks) and 'editor'::public.app_role = any(p_roles))))));
$f$;
create or replace function public.is_staff() returns boolean language sql stable security definer set search_path to '' as $f$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and (role <> 'customer' or (desks && array['moderator','shop','content'] and not coalesce(blocked, false))));
$f$;
create or replace function public.has_scope(p_scope text) returns boolean language sql stable security definer set search_path to '' as $f$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and not coalesce(blocked, false)
    and ((role = 'customer' and team_scope = p_scope) or case p_scope when 'readings' then 'reader' when 'shop' then 'shop' when 'social' then 'content' end = any(desks)));
$f$;
create or replace function public.guard_profile_role() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if coalesce(auth.role(), '') = 'authenticated' then
    if new.super is distinct from old.super then raise exception 'not allowed'; end if;
    if (new.role is distinct from old.role or new.email is distinct from old.email
        or new.blocked is distinct from old.blocked or new.blocked_reason is distinct from old.blocked_reason) and not public.is_staff() then
      raise exception 'not allowed';
    end if;
    if (new.role is distinct from old.role) and not public.is_admin() then raise exception 'not allowed'; end if;
    -- The part of the dashboard and the panels given to a person are decided only by an administrator.
    if (new.team_scope is distinct from old.team_scope or new.desks is distinct from old.desks) and not public.is_admin() then raise exception 'not allowed'; end if;
    -- The super administrator's account: nobody else changes its role, block, e-mail or data.
    if old.super and old.id <> (select auth.uid()) then raise exception 'super only'; end if;
  end if;
  return new;
end; $f$;

-- 1 · Titles of the team on the site (a person can be administrator and also astrologer) --------------------------------------
create table if not exists public.staff_cards (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  titles text[] not null default '{}' check (titles <@ array['astrologer','tarot','numerology','matrix','stylist','host']),
  name text not null default '' check (char_length(name) <= 80),
  photo text check (char_length(photo) <= 500),
  bio jsonb not null default '{}' check (jsonb_typeof(bio) = 'object' and length(bio::text) <= 6000),
  shown boolean not null default false,
  live boolean not null default false,
  at_table timestamptz,
  sort integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.staff_cards enable row level security;
revoke all on public.staff_cards from anon, authenticated;
grant select on public.staff_cards to anon, authenticated;
grant insert, update, delete on public.staff_cards to authenticated;
drop policy if exists "staff cards: read" on public.staff_cards;
create policy "staff cards: read" on public.staff_cards for select to anon, authenticated using (shown or user_id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists "staff cards: admin insert" on public.staff_cards;
create policy "staff cards: admin insert" on public.staff_cards for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "staff cards: admin update" on public.staff_cards;
create policy "staff cards: admin update" on public.staff_cards for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "staff cards: admin delete" on public.staff_cards;
create policy "staff cards: admin delete" on public.staff_cards for delete to authenticated using ((select public.is_admin()));

create or replace function public.can_read_cards() returns boolean language sql stable security definer set search_path to '' as $f$
  select public.has_role(array['astrologer']::public.app_role[]) or public.has_scope('readings');
$f$;
/* The person says «I am at the table» (two hours) or gets up; and changes her own name, photo and words, never her titles. */
create or replace function public.staff_card_mine(p_name text default null, p_photo text default null, p_bio jsonb default null, p_here boolean default null) returns jsonb
language plpgsql security definer set search_path to '' as $f$
declare v_uid uuid := auth.uid(); r public.staff_cards;
begin
  if v_uid is null or not (public.is_staff() or public.can_read_cards()) then raise exception 'not_allowed'; end if;
  insert into public.staff_cards (user_id, name) values (v_uid, coalesce((select left(full_name, 80) from public.profiles where id = v_uid), '')) on conflict (user_id) do nothing;
  update public.staff_cards set name = coalesce(left(p_name, 80), name), photo = coalesce(left(p_photo, 500), photo),
    bio = case when jsonb_typeof(p_bio) = 'object' then p_bio else bio end,
    at_table = case when p_here is null then at_table when p_here then now() + interval '2 hours' else null end, updated_at = now()
  where user_id = v_uid returning * into r;
  return to_jsonb(r);
end $f$;

-- 2 · The live table ----------------------------------------------------------------------------------------------------------
create table if not exists public.live_tables (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  kind text not null check (kind in ('reader','two')),
  status text not null default 'wait' check (status in ('wait','open','done','closed')),
  room uuid not null default gen_random_uuid(),
  host uuid references public.profiles(id) on delete cascade,
  guest uuid references public.profiles(id) on delete set null,
  reader uuid references public.profiles(id) on delete set null,
  host_key uuid not null default gen_random_uuid(),
  guest_key uuid not null default gen_random_uuid(),
  reader_key uuid not null default gen_random_uuid(),
  lang text not null default 'pl' check (lang in ('pl','en','it')),
  state jsonb not null default '{}',
  at timestamptz,
  reading_id uuid references public.readings(id) on delete set null,
  is_test boolean not null default false,
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  closed_at timestamptz
);
create index if not exists live_tables_open on public.live_tables (status, created_at desc);
create index if not exists live_tables_host on public.live_tables (host, created_at desc);
create index if not exists live_tables_guest on public.live_tables (guest);
create index if not exists live_tables_reader on public.live_tables (reader);
create index if not exists live_tables_reading on public.live_tables (reading_id);
create table if not exists public.live_lines (
  id bigint generated always as identity primary key,
  table_id uuid not null references public.live_tables(id) on delete cascade,
  side text not null check (side in ('host','guest','reader')),
  card smallint,
  body text not null check (char_length(body) between 1 and 4000),
  at timestamptz not null default now(),
  edited_at timestamptz
);
create index if not exists live_lines_table on public.live_lines (table_id, id);
-- Nobody reads these two directly: only the functions below, with the key of one's own seat.
alter table public.live_tables enable row level security;
alter table public.live_lines enable row level security;
revoke all on public.live_tables, public.live_lines from anon, authenticated;

create or replace function public.live_side(t public.live_tables, p_key uuid) returns text language sql immutable set search_path to '' as $f$
  select case p_key when t.host_key then 'host' when t.guest_key then 'guest' when t.reader_key then 'reader' end;
$f$;
create or replace function public.live_view(t public.live_tables, p_side text, p_after bigint default 0) returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object('id', t.id, 'code', t.code, 'kind', t.kind, 'status', t.status, 'room', t.room, 'side', p_side, 'lang', t.lang, 'state', t.state, 'at', t.at,
    'created', t.created_at, 'opened', t.opened_at, 'closed', t.closed_at, 'reading', t.reading_id, 'guest_in', coalesce((t.state ->> 'guest_in')::boolean, false),
    'reader', (select jsonb_build_object('name', coalesce(nullif(s.name, ''), 'House of Venus'), 'photo', s.photo, 'titles', s.titles, 'bio', s.bio) from (select 1) x left join public.staff_cards s on s.user_id = t.reader where t.reader is not null),
    'lines', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'side', l.side, 'card', l.card, 'body', l.body, 'at', l.at, 'edited', l.edited_at is not null) order by l.id) from public.live_lines l where l.table_id = t.id and (l.id > p_after or l.edited_at > now() - interval '30 seconds')), '[]'::jsonb));
$f$;

/* Opens a table. «two»: anybody, with a link for the other person. «reader»: a signed-in client knocks, or the team prepares one for a client (p_for, p_at). */
create or replace function public.live_new(p_kind text, p_state jsonb, p_lang text default 'pl', p_for uuid default null, p_at timestamptz default null) returns jsonb
language plpgsql security definer set search_path to '' as $f$
declare v_uid uuid := auth.uid(); t public.live_tables; v_code text; v_team boolean := public.can_read_cards(); s jsonb; v_n int; v_who text;
begin
  if p_kind not in ('reader','two') then raise exception 'kind'; end if;
  if not public.feature_on(case p_kind when 'two' then 'fourHands' else 'liveTable' end) and not v_team then raise exception 'off'; end if;
  if p_kind = 'reader' and v_uid is null then raise exception 'auth_required'; end if;
  if p_for is not null and not v_team then raise exception 'not_allowed'; end if;
  if length(coalesce(p_state, '{}')::text) > 6000 then raise exception 'too_long'; end if;
  v_n := coalesce((p_state ->> 'n')::int, 3);
  if v_n < 1 or v_n > 20 then raise exception 'spread'; end if;
  if p_kind = 'reader' and p_for is null and exists (select 1 from public.live_tables where host = v_uid and kind = 'reader' and status in ('wait','open')) then
    select * into t from public.live_tables where host = v_uid and kind = 'reader' and status in ('wait','open') order by created_at desc limit 1;
    return public.live_view(t, 'host') || jsonb_build_object('key', t.host_key);
  end if;
  if p_kind = 'two' and (select count(*) from public.live_tables where kind = 'two' and created_at > now() - interval '1 hour') >= 300 then raise exception 'busy'; end if;
  s := jsonb_strip_nulls(jsonb_build_object('n', v_n, 'spread', left(p_state ->> 'spread', 40), 'deck', left(p_state ->> 'deck', 60), 'pool', case when p_state ->> 'pool' in ('22','78','56') then p_state ->> 'pool' else '78' end,
    'topic', left(p_state ->> 'topic', 40), 'q', left(p_state ->> 'q', 500), 'rev', coalesce((p_state ->> 'rev')::boolean, true), 'names', jsonb_build_object('host', left(p_state ->> 'name', 40)), 'cards', '[]'::jsonb));
  for i in 1..20 loop
    v_code := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, g) % 32), 1), '') from (select extensions.gen_random_bytes(8) b) x, generate_series(0, 7) g);
    exit when not exists (select 1 from public.live_tables where code = v_code);
  end loop;
  insert into public.live_tables (code, kind, host, lang, state, at, reader, is_test)
  values (v_code, p_kind, coalesce(p_for, v_uid), case when p_lang in ('pl','en','it') then p_lang else 'pl' end, s, p_at, case when p_for is not null then v_uid end, coalesce(public.is_tester(coalesce(p_for, v_uid), 'site'), false))
  returning * into t;
  if p_for is not null then
    perform public.notify(p_for, 'reading', jsonb_build_object('pl', 'Zapraszamy do stołu na żywo', 'en', 'You are invited to a live table', 'it', 'Ti aspettiamo al tavolo dal vivo'),
      jsonb_build_object('pl', 'Wybierasz karty, a czytanie powstaje na Twoich oczach.', 'en', 'You choose the cards and the reading is written before your eyes.', 'it', 'Scegli le carte e la lettura nasce davanti ai tuoi occhi.'), '/tarot/live/' || v_code, 'tarot');
    return public.live_view(t, 'reader') || jsonb_build_object('key', t.reader_key);
  end if;
  if p_kind = 'reader' then
    v_who := coalesce((select nullif(full_name, '') from public.profiles where id = v_uid), 'House of Venus');
    perform public.admin_event('live', v_who, '/desk/reader/live?t=' || v_code);
    insert into public.notifications (user_id, kind, title, body, href, icon)
      select c.user_id, 'house', jsonb_build_object('pl', 'Ktoś czeka przy stole', 'en', 'Somebody is waiting at the table', 'it', 'Qualcuno aspetta al tavolo'), jsonb_build_object('pl', v_who, 'en', v_who, 'it', v_who), '/desk/reader/live?t=' || v_code, 'tarot'
      from public.staff_cards c where c.live and c.at_table > now() and c.user_id <> v_uid limit 50;
  end if;
  return public.live_view(t, 'host') || jsonb_build_object('key', t.host_key);
end $f$;

/* Sits down with the code of the link. Who already has a seat gets the same one back. */
create or replace function public.live_join(p_code text, p_name text default null, p_key uuid default null) returns jsonb
language plpgsql security definer set search_path to '' as $f$
declare v_uid uuid := auth.uid(); t public.live_tables; v_side text;
begin
  select * into t from public.live_tables where code = upper(trim(coalesce(p_code, ''))) for update;
  if not found then return null; end if;
  v_side := public.live_side(t, p_key);
  if v_side is null and v_uid is not null then
    v_side := case when t.host = v_uid then 'host' when t.guest = v_uid then 'guest' when t.reader = v_uid then 'reader' end;
    if v_side is null and t.kind = 'reader' and public.can_read_cards() and (t.reader is null or public.is_admin()) then
      update public.live_tables set reader = v_uid where id = t.id returning * into t; v_side := 'reader';
    end if;
  end if;
  if v_side is null and t.kind = 'two' and t.status in ('wait','open') and not coalesce((t.state ->> 'guest_in')::boolean, false) then
    update public.live_tables set guest = v_uid, status = 'open', opened_at = coalesce(opened_at, now()),
      state = jsonb_set(state || '{"guest_in": true}', '{names,guest}', to_jsonb(coalesce(left(nullif(trim(p_name), ''), 40), ''))) where id = t.id returning * into t;
    v_side := 'guest';
  end if;
  if v_side is null then return jsonb_build_object('full', true, 'kind', t.kind, 'status', t.status); end if;
  if v_side = 'reader' and t.status = 'wait' then update public.live_tables set status = 'open', opened_at = now() where id = t.id returning * into t; end if;
  return public.live_view(t, v_side) || jsonb_build_object('key', case v_side when 'host' then t.host_key when 'guest' then t.guest_key else t.reader_key end);
end $f$;

create or replace function public.live_get(p_id uuid, p_key uuid, p_after bigint default 0) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare t public.live_tables; v_side text;
begin
  select * into t from public.live_tables where id = p_id; if not found then return null; end if;
  v_side := public.live_side(t, p_key); if v_side is null then return null; end if;
  return public.live_view(t, v_side, coalesce(p_after, 0));
end $f$;

/* Everything that happens at the table. The cards are drawn here, so nobody can choose which one comes out. */
create or replace function public.live_do(p_id uuid, p_key uuid, p_act text, p jsonb default '{}'::jsonb, p_after bigint default 0) returns jsonb
language plpgsql security definer set search_path to '' as $f$
declare t public.live_tables; v_side text; c jsonb; v_p int; v_card int; v_lo int; v_hi int; v_max int; v_body text; v_own text; v_rid uuid; v_uid uuid := auth.uid();
begin
  select * into t from public.live_tables where id = p_id for update; if not found then raise exception 'missing'; end if;
  v_side := public.live_side(t, p_key); if v_side is null then raise exception 'not_allowed'; end if;
  if t.status in ('done','closed') and p_act <> 'edit' then raise exception 'closed'; end if;
  c := coalesce(t.state -> 'cards', '[]'::jsonb);
  v_max := (t.state ->> 'n')::int * case t.kind when 'two' then 2 else 1 end + case t.kind when 'two' then 1 else 0 end;
  if p_act = 'set' then
    if v_side = 'guest' or jsonb_array_length(c) > 0 then raise exception 'late'; end if;
    if length(p::text) > 3000 then raise exception 'too_long'; end if;
    if coalesce((p ->> 'n')::int, 3) not between 1 and 20 then raise exception 'spread'; end if;
    t.state := t.state || jsonb_strip_nulls(jsonb_build_object('n', (p ->> 'n')::int, 'spread', left(p ->> 'spread', 40), 'deck', left(p ->> 'deck', 60),
      'pool', case when p ->> 'pool' in ('22','78','56') then p ->> 'pool' end, 'topic', left(p ->> 'topic', 40), 'q', left(p ->> 'q', 500), 'rev', (p ->> 'rev')::boolean, 'ready', (p ->> 'ready')::boolean));
  elsif p_act = 'pick' then
    v_p := (p ->> 'p')::int;
    if v_side = 'reader' or v_p is null or v_p < 0 or v_p >= v_max then raise exception 'place'; end if;
    if exists (select 1 from jsonb_array_elements(c) x where (x ->> 'p')::int = v_p) then raise exception 'taken'; end if;
    if t.kind = 'two' then
      v_own := case when v_p = v_max - 1 then 'both' when v_p < (t.state ->> 'n')::int then 'host' else 'guest' end;
      if v_own not in ('both', v_side) then raise exception 'place'; end if;
    end if;
    v_lo := case t.state ->> 'pool' when '56' then 23 else 1 end; v_hi := case t.state ->> 'pool' when '22' then 22 else 78 end;
    select g into v_card from generate_series(v_lo, v_hi) g where not exists (select 1 from jsonb_array_elements(c) x where (x ->> 'c')::int = g) order by extensions.gen_random_uuid() limit 1;
    if v_card is null then raise exception 'empty'; end if;
    t.state := jsonb_set(t.state, '{cards}', c || jsonb_build_object('p', v_p, 'c', v_card, 'r', coalesce((t.state ->> 'rev')::boolean, true) and random() < 0.33, 'by', v_side, 'up', false));
  elsif p_act = 'turn' then
    v_p := (p ->> 'p')::int;
    t.state := jsonb_set(t.state, '{cards}', coalesce((select jsonb_agg(case when (x ->> 'p')::int = v_p and (t.kind = 'reader' or x ->> 'by' = v_side or v_p = v_max - 1) then x || '{"up": true}' else x end order by o) from jsonb_array_elements(c) with ordinality a(x, o)), '[]'::jsonb));
  elsif p_act = 'line' then
    v_body := left(trim(coalesce(p ->> 'body', '')), 4000); if v_body = '' then raise exception 'empty'; end if;
    if (select count(*) from public.live_lines where table_id = t.id) >= 500 then raise exception 'too_many'; end if;
    insert into public.live_lines (table_id, side, card, body) values (t.id, v_side, (p ->> 'card')::smallint, v_body);
  elsif p_act = 'edit' then
    v_body := left(trim(coalesce(p ->> 'body', '')), 4000);
    if v_body = '' then delete from public.live_lines where id = (p ->> 'id')::bigint and table_id = t.id and side = v_side;
    else update public.live_lines set body = v_body, edited_at = now() where id = (p ->> 'id')::bigint and table_id = t.id and side = v_side; end if;
  elsif p_act = 'end' then
    if t.kind = 'reader' and v_side = 'host' then
      update public.live_tables set status = 'closed', closed_at = now() where id = t.id returning * into t;
    elsif t.kind = 'reader' then
      v_body := left(trim(coalesce(p ->> 'body', '')), 60000);
      if length(v_body) >= 20 and t.host is not null then
        perform set_config('hov.no_mail', '1', true);
        insert into public.readings (user_id, kind, status, currency, price, subject, body, body_at, written_by, is_test)
        select t.host, 'tarot', 'paid', 'PLN', 0, jsonb_strip_nulls(jsonb_build_object('name', p2.full_name, 'date', p2.birth_date::text, 'lang', t.lang, 'live', t.code, 'question', t.state ->> 'q')), v_body, now(), t.reader, t.is_test
        from public.profiles p2 where p2.id = t.host returning id into v_rid;
        perform set_config('hov.no_mail', '', true);
      end if;
      t.status := 'done'; t.reading_id := v_rid; t.closed_at := now();
    else
      t.status := 'done'; t.closed_at := now();
    end if;
  else raise exception 'act'; end if;
  update public.live_tables set state = t.state, status = t.status, reading_id = t.reading_id, closed_at = t.closed_at where id = t.id returning * into t;
  return public.live_view(t, v_side, coalesce(p_after, 0));
end $f$;

/* My tables (client) and, for who reads the cards, the ones waiting. */
create or replace function public.live_mine(p_desk boolean default false) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if auth.uid() is null then return '[]'::jsonb; end if;
  if p_desk and not public.can_read_cards() then raise exception 'not_allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('code', t.code, 'kind', t.kind, 'status', t.status, 'at', t.at, 'created', t.created_at, 'closed', t.closed_at, 'reading', t.reading_id, 'lang', t.lang, 'q', t.state ->> 'q',
      'cards', jsonb_array_length(coalesce(t.state -> 'cards', '[]')), 'who', case when p_desk then coalesce(nullif(p.full_name, ''), p.email) end, 'client', case when p_desk then t.host end, 'mine', t.reader = auth.uid(), 'test', t.is_test) order by (t.status in ('wait','open')) desc, t.created_at desc)
    from (select * from public.live_tables x where case when p_desk then x.kind = 'reader' else auth.uid() in (x.host, x.guest) end order by (x.status in ('wait','open')) desc, x.created_at desc limit 60) t left join public.profiles p on p.id = t.host), '[]'::jsonb);
end $f$;
create or replace function public.live_tick() returns void language sql security definer set search_path to '' as $f$
  update public.live_tables set status = 'closed', closed_at = now() where status in ('wait','open') and greatest(created_at, coalesce(at, created_at)) < now() - interval '1 day';
  delete from public.live_tables where status in ('done','closed') and closed_at < now() - case kind when 'two' then interval '7 days' else interval '60 days' end;
$f$;

-- 3 · Restore points (F3): the copy stays in the database, nothing travels ----------------------------------------------------
create table if not exists public.restore_points (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  by_user uuid references public.profiles(id) on delete set null,
  name text not null default '' check (char_length(name) <= 120),
  auto boolean not null default false,
  counts jsonb not null default '{}',
  data jsonb not null
);
create index if not exists restore_points_by on public.restore_points (by_user);
alter table public.restore_points enable row level security;
revoke all on public.restore_points from anon, authenticated;

/* Which part of the site a row belongs to. */
create or replace function public.restore_area(p_tbl text, p_key text) returns text language sql immutable set search_path to '' as $f$
  select case
    when p_tbl = 'site_messages' then 'texts'
    when p_tbl in ('site_content','site_pages') then 'contents'
    when p_tbl = 'site_media' then 'media'
    when p_tbl in ('product_categories') then 'shop'
    when p_tbl = 'site_settings' then case
      when p_key in ('maintenance','piece_day_current','venus_mail_ready','emergency','shop_enabled','test_mode','payment','payment_methods') then 'never'
      when p_key like 'brain%' or p_key like 'ai%' or p_key in ('card_spots','delicate','vision','reading_rooms','tarot_rooms','card_back') then 'brain'
      when p_key in ('nav','nav_extra','menu_groups','mobile_menu','bottom_nav','bottom_icon_set','float_dock','footer','user_menu','admin_nav') then 'menus'
      when p_key in ('site_theme','page_look','header_style','zodiac_style','announcement','home_blocks','app_brand','app_skins') then 'look'
      when p_key in ('hero_video','page_videos','media_defaults','video_set','files','files_use') then 'media'
      when p_key in ('features','sections','extras','places','venus_plus') then 'switches'
      when p_key in ('shipping','reading_prices','app_plans','app_areas','showcase','piece_day','gift_wrap') then 'shop'
      else 'settings' end
    else 'never' end;
$f$;
create or replace function public.restore_make(p_name text default '', p_auto boolean default false) returns bigint language plpgsql security definer set search_path to '' as $f$
declare v_id bigint; d jsonb;
begin
  if auth.uid() is not null and not public.is_admin() then raise exception 'not_allowed'; end if;
  d := jsonb_build_object(
    'site_messages', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.site_messages x),
    'site_content', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.site_content x),
    'site_pages', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.site_pages x),
    'site_media', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.site_media x),
    'product_categories', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.product_categories x),
    'site_settings', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.site_settings x where public.restore_area('site_settings', x.key) <> 'never'));
  insert into public.restore_points (by_user, name, auto, data, counts) values (auth.uid(), left(coalesce(p_name, ''), 120), p_auto, d,
    (select jsonb_object_agg(k, jsonb_array_length(v)) from jsonb_each(d) e(k, v))) returning id into v_id;
  delete from public.restore_points where auto and id not in (select id from public.restore_points where auto order by id desc limit 8);
  delete from public.restore_points where not auto and id not in (select id from public.restore_points where not auto order by id desc limit 20);
  return v_id;
end $f$;
create or replace function public.restore_weekly() returns void language sql security definer set search_path to '' as $f$ select public.restore_make('', true); $f$;
create or replace function public.restore_list() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'at', r.at, 'name', r.name, 'auto', r.auto, 'counts', r.counts, 'size', pg_column_size(r.data), 'by', coalesce(nullif(p.full_name, ''), p.email)) order by r.id desc) from public.restore_points r left join public.profiles p on p.id = r.by_user), '[]'::jsonb);
end $f$;
/* The rows of now and of then, one by one, with the area. */
create or replace function public.restore_rows(p_id bigint) returns table (tbl text, k text, area text, was jsonb, is_now jsonb) language sql stable security definer set search_path to '' as $f$
  with d as (select data from public.restore_points where id = p_id),
  old as (
    select t.key as tbl, case t.key when 'site_messages' then (x ->> 'locale') || ' · ' || (x ->> 'key') when 'site_pages' then x ->> 'slug' when 'product_categories' then x ->> 'slug' else x ->> 'key' end as k, x - 'updated_at' as v
    from d, jsonb_each(d.data) t, jsonb_array_elements(t.value) x),
  cur as (
    select 'site_messages' as tbl, x.locale || ' · ' || x.key as k, to_jsonb(x) - 'updated_at' as v from public.site_messages x
    union all select 'site_content', x.key, to_jsonb(x) - 'updated_at' from public.site_content x
    union all select 'site_pages', x.slug, to_jsonb(x) - 'updated_at' from public.site_pages x
    union all select 'site_media', x.key, to_jsonb(x) - 'updated_at' from public.site_media x
    union all select 'product_categories', x.slug, to_jsonb(x) - 'updated_at' from public.product_categories x
    union all select 'site_settings', x.key, to_jsonb(x) - 'updated_at' from public.site_settings x)
  select coalesce(o.tbl, c.tbl), coalesce(o.k, c.k), public.restore_area(coalesce(o.tbl, c.tbl), coalesce(o.k, c.k)), o.v, c.v
  from old o full join cur c on c.tbl = o.tbl and c.k = o.k where exists (select 1 from d) and o.v is distinct from c.v;
$f$;
create or replace function public.restore_diff(p_id bigint) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  return coalesce((select jsonb_object_agg(a.area, a.j) from (select r.area, jsonb_build_object('changed', count(*) filter (where r.was is not null and r.is_now is not null), 'gone', count(*) filter (where r.is_now is null), 'added', count(*) filter (where r.was is null),
    'names', (array_agg(r.k order by r.k))[1:12]) as j from public.restore_rows(p_id) r where r.area <> 'never' group by r.area) a), '{}'::jsonb);
end $f$;
/* Puts back the chosen parts. First it saves how things are now, so this too can be undone. */
create or replace function public.restore_apply(p_id bigint, p_areas text[]) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare r record; n int := 0; v_safe bigint;
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.restore_points where id = p_id) then raise exception 'missing'; end if;
  create temp table if not exists _rp (tbl text, k text, was jsonb) on commit drop; truncate _rp;
  insert into _rp select x.tbl, x.k, x.was from public.restore_rows(p_id) x where x.area = any(p_areas) and x.area <> 'never';
  v_safe := public.restore_make('↩ ' || p_id::text, false);
  for r in select * from _rp loop
    if r.was is null then
      case r.tbl
        when 'site_messages' then delete from public.site_messages m where m.locale || ' · ' || m.key = r.k;
        when 'site_content' then delete from public.site_content m where m.key = r.k;
        when 'site_media' then delete from public.site_media m where m.key = r.k;
        when 'site_settings' then delete from public.site_settings m where m.key = r.k;
        else null; end case;
    else
      case r.tbl
        when 'site_messages' then insert into public.site_messages (locale, key, value, updated_at) values (r.was ->> 'locale', r.was ->> 'key', r.was ->> 'value', now()) on conflict (locale, key) do update set value = excluded.value, updated_at = now();
        when 'site_content' then insert into public.site_content (key, value, updated_at) values (r.k, r.was -> 'value', now()) on conflict (key) do update set value = excluded.value, updated_at = now();
        when 'site_media' then insert into public.site_media (key, url, alt, updated_at) values (r.k, r.was ->> 'url', r.was ->> 'alt', now()) on conflict (key) do update set url = excluded.url, alt = excluded.alt, updated_at = now();
        when 'site_settings' then insert into public.site_settings (key, value) values (r.k, r.was -> 'value') on conflict (key) do update set value = excluded.value;
        when 'site_pages' then insert into public.site_pages (slug, title, body, updated_at) values (r.k, r.was -> 'title', r.was -> 'body', now()) on conflict (slug) do update set title = excluded.title, body = excluded.body, updated_at = now();
        when 'product_categories' then insert into public.product_categories (slug, name, sort, visible) values (r.k, r.was -> 'name', (r.was ->> 'sort')::int, (r.was ->> 'visible')::boolean) on conflict (slug) do update set name = excluded.name, sort = excluded.sort, visible = excluded.visible;
        else null; end case;
    end if;
    n := n + 1;
  end loop;
  return jsonb_build_object('n', n, 'safe', v_safe);
end $f$;
create or replace function public.restore_drop(p_id bigint) returns void language plpgsql security definer set search_path to '' as $f$
begin if not public.is_admin() then raise exception 'not_allowed'; end if; delete from public.restore_points where id = p_id; end $f$;

-- 4 · The archive of the trials (F4) ------------------------------------------------------------------------------------------
create table if not exists public.trial_archives (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  by_user uuid references public.profiles(id) on delete set null,
  name text not null default '' check (char_length(name) <= 120),
  note text check (char_length(note) <= 2000),
  counts jsonb not null default '{}',
  data jsonb not null
);
create index if not exists trial_archives_by on public.trial_archives (by_user);
alter table public.trial_archives enable row level security;
revoke all on public.trial_archives from anon, authenticated;
/* Everything born from trials, by kind. The things of a real person's account are never here: only rows marked as test and the accounts made for trying. */
create or replace function public.trials_collect() returns jsonb language sql stable security definer set search_path to '' as $f$
  with pup as (select user_id from public.testers where puppet)
  select jsonb_build_object(
    'orders', (select coalesce(jsonb_agg(to_jsonb(o) || jsonb_build_object('items', (select coalesce(jsonb_agg(to_jsonb(i)), '[]') from public.order_items i where i.order_id = o.id)) order by o.number), '[]') from public.orders o where o.is_test),
    'readings', (select coalesce(jsonb_agg(to_jsonb(r) order by r.number), '[]') from public.readings r where r.is_test),
    'reports', (select coalesce(jsonb_agg(to_jsonb(g) || jsonb_build_object('questions', (select coalesce(jsonb_agg(to_jsonb(q)), '[]') from public.gen_questions q where q.order_id = g.id)) order by g.number), '[]') from public.gen_orders g where g.is_test),
    'app_orders', (select coalesce(jsonb_agg(to_jsonb(a) order by a.id), '[]') from public.app_orders a where a.is_test),
    'live', (select coalesce(jsonb_agg((to_jsonb(l) - 'host_key' - 'guest_key' - 'reader_key' - 'room') || jsonb_build_object('lines', (select coalesce(jsonb_agg(to_jsonb(n) order by n.id), '[]') from public.live_lines n where n.table_id = l.id))), '[]') from public.live_tables l where l.is_test),
    'money', (select coalesce(jsonb_agg(to_jsonb(w) order by w.id), '[]') from public.test_wallet_ledger w),
    'puppets', (select coalesce(jsonb_agg(x), '[]') from (
      select to_jsonb(d) || '{"tbl":"app_deep_readings"}' x from public.app_deep_readings d where d.user_id in (select user_id from pup)
      union all select to_jsonb(d) || '{"tbl":"card_diary"}' from public.card_diary d where d.user_id in (select user_id from pup)
      union all select to_jsonb(d) || '{"tbl":"member_items"}' from public.member_items d where d.user_id in (select user_id from pup)
      union all select to_jsonb(d) || '{"tbl":"app_saves"}' from public.app_saves d where d.user_id in (select user_id from pup)
      union all select to_jsonb(d) || '{"tbl":"matrix_notes"}' from public.matrix_notes d where d.user_id in (select user_id from pup)
      union all select to_jsonb(d) || '{"tbl":"notifications"}' from public.notifications d where d.user_id in (select user_id from pup)) y),
    'samples', (select coalesce(jsonb_agg(to_jsonb(r)), '[]') from public.reviews r where r.is_sample),
    'stats', jsonb_build_object('site_stats', (select coalesce(jsonb_agg(to_jsonb(s)), '[]') from public.site_stats s), 'card_stats', (select coalesce(jsonb_agg(to_jsonb(s)), '[]') from public.card_stats s), 'trial_stats', (select coalesce(jsonb_agg(to_jsonb(s)), '[]') from public.trial_stats s)));
$f$;
create or replace function public.trials_count() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare d jsonb;
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  d := public.trials_collect();
  return (select jsonb_object_agg(k, case when jsonb_typeof(v) = 'array' then jsonb_array_length(v) else (select coalesce(sum(jsonb_array_length(z.value)), 0)::int from jsonb_each(v) z) end) from jsonb_each(d) e(k, v));
end $f$;
create or replace function public.trials_save(p_name text, p_note text default null) returns bigint language plpgsql security definer set search_path to '' as $f$
declare v_id bigint; d jsonb;
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  d := public.trials_collect();
  insert into public.trial_archives (by_user, name, note, data, counts) values (auth.uid(), left(coalesce(p_name, ''), 120), left(p_note, 2000), d, public.trials_count()) returning id into v_id;
  return v_id;
end $f$;
/* Takes away the chosen kinds. It refuses unless a copy was saved in the archive in the last hour. */
create or replace function public.trials_clear(p_what text[]) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare n int; out jsonb := '{}'; v_pieces uuid[];
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.trial_archives where at > now() - interval '1 hour') then raise exception 'save_first'; end if;
  if 'orders' = any(p_what) then
    select array_agg(distinct i.product_id) into v_pieces from public.order_items i join public.orders o on o.id = i.order_id where o.is_test and i.product_id is not null;
    delete from public.orders where is_test; get diagnostics n = row_count; out := out || jsonb_build_object('orders', n);
    update public.products p set status = 'available' where p.id = any(coalesce(v_pieces, '{}')) and p.status in ('reserved','sold')
      and not exists (select 1 from public.order_items i join public.orders o on o.id = i.order_id where i.product_id = p.id and o.status not in ('cancelled','refunded'));
  end if;
  if 'live' = any(p_what) then delete from public.live_tables where is_test; get diagnostics n = row_count; out := out || jsonb_build_object('live', n); end if;
  if 'readings' = any(p_what) then delete from public.readings where is_test; get diagnostics n = row_count; out := out || jsonb_build_object('readings', n); end if;
  if 'reports' = any(p_what) then delete from public.gen_orders where is_test; get diagnostics n = row_count; out := out || jsonb_build_object('reports', n); end if;
  if 'app_orders' = any(p_what) then delete from public.app_orders where is_test; get diagnostics n = row_count; out := out || jsonb_build_object('app_orders', n); end if;
  if 'money' = any(p_what) then delete from public.test_wallet_ledger where true; get diagnostics n = row_count; out := out || jsonb_build_object('money', n); end if;
  if 'samples' = any(p_what) then delete from public.reviews where is_sample; get diagnostics n = row_count; out := out || jsonb_build_object('samples', n); end if;
  if 'puppets' = any(p_what) then
    delete from public.app_deep_readings where user_id in (select user_id from public.testers where puppet);
    delete from public.card_diary where user_id in (select user_id from public.testers where puppet);
    delete from public.member_items where user_id in (select user_id from public.testers where puppet);
    delete from public.app_saves where user_id in (select user_id from public.testers where puppet);
    delete from public.matrix_notes where user_id in (select user_id from public.testers where puppet);
    delete from public.notifications where user_id in (select user_id from public.testers where puppet);
    delete from public.member_trash where user_id in (select user_id from public.testers where puppet);
    out := out || '{"puppets": 1}';
  end if;
  if 'stats' = any(p_what) then
    delete from public.site_stats where true; delete from public.card_stats where true; delete from public.trial_stats where true; out := out || '{"stats": 1}';
  end if;
  return out;
end $f$;
create or replace function public.trials_list(p_id bigint default null) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  if p_id is not null then return (select to_jsonb(a) - 'by_user' from public.trial_archives a where a.id = p_id); end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'at', a.at, 'name', a.name, 'note', a.note, 'counts', a.counts, 'size', pg_column_size(a.data)) order by a.id desc) from public.trial_archives a), '[]'::jsonb);
end $f$;
create or replace function public.trials_drop(p_id bigint) returns void language plpgsql security definer set search_path to '' as $f$
begin if not public.is_admin() then raise exception 'not_allowed'; end if; delete from public.trial_archives where id = p_id; end $f$;

-- 5 · Emergency switch (F5): {pay, ai, join} in the setting «emergency». The team and the testers go on working. ------------------
create or replace function public.emergency_on(p_what text) returns boolean language sql stable security definer set search_path to '' as $f$
  select coalesce(((select value from public.site_settings where key = 'emergency') ->> p_what)::boolean, false);
$f$;
create or replace function public.emergency_guard() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if tg_table_name = 'profiles' then
    if public.emergency_on('join') and new.role = 'customer' and coalesce(auth.role(), '') <> 'service_role' then raise exception 'house_closed_join'; end if;
  elsif public.emergency_on('pay') and auth.uid() is not null and not public.is_staff() and not coalesce(new.is_test, false) and not coalesce(public.is_tester(auth.uid(), 'site'), false) then
    raise exception 'house_closed_pay';
  end if;
  return new;
end $f$;
drop trigger if exists a_emergency on public.orders; create trigger a_emergency before insert on public.orders for each row execute function public.emergency_guard();
drop trigger if exists a_emergency on public.readings; create trigger a_emergency before insert on public.readings for each row execute function public.emergency_guard();
drop trigger if exists a_emergency on public.gen_orders; create trigger a_emergency before insert on public.gen_orders for each row execute function public.emergency_guard();
drop trigger if exists a_emergency on public.app_orders; create trigger a_emergency before insert on public.app_orders for each row execute function public.emergency_guard();
drop trigger if exists a_emergency on public.profiles; create trigger a_emergency before insert on public.profiles for each row execute function public.emergency_guard();

-- 6 · Ceilings for the AI (F14): setting «ai_caps» {all|reports|explain|readings|talk|photos|images|help|panel: {d: calls a day, m: calls a month, usd: dollars a month}} ---------
create or replace function public.ai_group(p_kind text) returns text language sql immutable set search_path to '' as $f$
  select case when p_kind like 'gen:%:explain' then 'explain' when p_kind like 'gen:%' then 'reports' when p_kind = 'deep:talk' then 'talk' when p_kind like 'deep:%' then 'readings' when p_kind like 'live%' then 'live'
    when p_kind in ('face','garment','wardrobe','outfit','venus','ask','tarot') then 'photos' when p_kind = 'image' then 'images' when p_kind like 'help%' or p_kind = 'site-ask' then 'help' else 'panel' end;
$f$;
create index if not exists vision_calls_at on public.vision_calls (at);
create or replace function public.ai_spend() returns jsonb language sql stable security definer set search_path to '' as $f$
  select coalesce(jsonb_object_agg(g, jsonb_build_object('d', d, 'm', m, 'usd', usd)), '{}'::jsonb) from (
    select public.ai_group(kind) g, count(*) filter (where at >= date_trunc('day', now() at time zone 'Europe/Warsaw') at time zone 'Europe/Warsaw') d, count(*) m, round(coalesce(sum(coalesce(cost_usd, est_usd, 0)), 0)::numeric, 4) usd
    from public.vision_calls where ok and at >= date_trunc('month', now() at time zone 'Europe/Warsaw') at time zone 'Europe/Warsaw' group by 1) x;
$f$;
/* «ok», or why not: «emergency», «day», «month», «usd». Asked by the edge functions before every call. */
create or replace function public.ai_allow(p_kind text) returns text language plpgsql stable security definer set search_path to '' as $f$
declare g text := public.ai_group(p_kind); c jsonb := coalesce((select value from public.site_settings where key = 'ai_caps'), '{}'::jsonb); s jsonb; k text; l jsonb; d numeric; m numeric; u numeric;
begin
  if public.emergency_on('ai') and g <> 'panel' then return 'emergency'; end if;
  if c = '{}'::jsonb or coalesce((c ->> 'on')::boolean, true) = false then return 'ok'; end if;
  if jsonb_typeof(c -> g) is distinct from 'object' and jsonb_typeof(c -> 'all') is distinct from 'object' then return 'ok'; end if;
  s := public.ai_spend();
  foreach k in array array[g, 'all'] loop
    l := c -> k; if jsonb_typeof(l) is distinct from 'object' then continue; end if;
    if k = 'all' then select coalesce(sum((v ->> 'd')::numeric), 0), coalesce(sum((v ->> 'm')::numeric), 0), coalesce(sum((v ->> 'usd')::numeric), 0) into d, m, u from jsonb_each(s) e(n, v);
    else d := coalesce((s -> k ->> 'd')::numeric, 0); m := coalesce((s -> k ->> 'm')::numeric, 0); u := coalesce((s -> k ->> 'usd')::numeric, 0); end if;
    if coalesce((l ->> 'd')::numeric, 0) > 0 and d >= (l ->> 'd')::numeric then return 'day'; end if;
    if coalesce((l ->> 'm')::numeric, 0) > 0 and m >= (l ->> 'm')::numeric then return 'month'; end if;
    if coalesce((l ->> 'usd')::numeric, 0) > 0 and u >= (l ->> 'usd')::numeric then return 'usd'; end if;
  end loop;
  return 'ok';
end $f$;
create or replace function public.ai_spend_admin() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin if not public.is_admin() then raise exception 'not_allowed'; end if; return public.ai_spend(); end $f$;

-- 7 · Who read a text again (F13), the promised day of a reading (F6), the chains of actions (F10) ----------------------------
create table if not exists public.text_reviews (
  key text not null check (char_length(key) <= 300), lang text not null check (lang in ('pl','en','it')), mark text not null check (char_length(mark) <= 40),
  by_user uuid default auth.uid() references public.profiles(id) on delete set null, at timestamptz not null default now(), primary key (key, lang)
);
create index if not exists text_reviews_by on public.text_reviews (by_user);
alter table public.text_reviews enable row level security;
revoke all on public.text_reviews from anon, authenticated;
grant select, insert, update, delete on public.text_reviews to authenticated;
drop policy if exists "text reviews: editors" on public.text_reviews;
create policy "text reviews: editors" on public.text_reviews for all to authenticated using ((select public.has_role(array['editor']::public.app_role[]))) with check ((select public.has_role(array['editor']::public.app_role[])));
alter table public.readings add column if not exists due_on date;
alter table public.readings add column if not exists taken_by uuid references public.profiles(id) on delete set null;
alter table public.readings add column if not exists started_at timestamptz;
create index if not exists readings_taken on public.readings (taken_by);
alter table public.admin_prefs add column if not exists combos jsonb;

-- 8 · One client on one line of time (F7) ---------------------------------------------------------------------------------------
create or replace function public.client_line(p_user uuid) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('at', at, 'k', k, 'id', id, 'd', d) order by at desc) from (
    select p.created_at at, 'joined' k, p.id::text id, '{}'::jsonb d from public.profiles p where p.id = p_user
    union all select o.created_at, 'order', o.id::text, jsonb_build_object('n', o.number, 's', o.status, 'v', o.total, 'c', o.currency, 'test', o.is_test, 't', (select string_agg(i.title, ', ') from public.order_items i where i.order_id = o.id)) from public.orders o where o.user_id = p_user
    union all select r.created_at, 'reading', r.id::text, jsonb_build_object('n', r.number, 's', r.status, 'v', r.price, 'c', r.currency, 'test', r.is_test, 't', r.kind, 'done', r.body_at) from public.readings r where r.user_id = p_user
    union all select g.created_at, 'report', g.id::text, jsonb_build_object('n', g.number, 's', g.status, 'v', g.price, 'c', g.currency, 'test', g.is_test, 't', coalesce(g.title, g.product)) from public.gen_orders g where g.user_id = p_user
    union all select a.created_at, 'app', a.id::text, jsonb_build_object('s', a.status, 'v', a.amount, 'c', a.currency, 'test', a.is_test, 't', a.kind) from public.app_orders a where a.user_id = p_user
    union all select (select l.created_at), 'points', l.id::text, jsonb_build_object('v', l.delta, 't', l.reason, 'b', l.balance) from public.app_ledger l where l.user_id = p_user
    union all select w.created_at, 'return', w.id::text, jsonb_build_object('s', w.status, 't', coalesce(w.items, w.order_ref), 'step', w.state) from public.withdrawals w where w.user_id = p_user
    union all select m.created_at, 'message', m.id::text, jsonb_build_object('s', m.status, 't', left(m.body, 300)) from public.contact_messages m where m.user_id = p_user
    union all select h.created_at, 'request', h.id::text, jsonb_build_object('s', h.status, 't', h.title, 'x', h.kind, 'reply', left(h.reply, 300)) from public.house_requests h where h.user_id = p_user
    union all select f.created_at, 'question', f.id::text, jsonb_build_object('s', f.status, 't', left(f.question, 300), 'x', f.page, 'reply', left(f.reply, 300)) from public.page_feedback f where f.user_id = p_user and f.question is not null
    union all select q.created_at, 'piece_q', q.id::text, jsonb_build_object('s', q.status, 't', left(q.question, 300)) from public.piece_questions q where q.user_id = p_user
    union all select v.created_at, 'review', v.id::text, jsonb_build_object('s', v.status, 'v', v.rating, 't', left(coalesce(v.title, v.body), 200)) from public.reviews v where v.author_id = p_user
    union all select y.created_at, 'privacy', y.id::text, jsonb_build_object('s', y.status, 't', y.kind) from public.privacy_requests y where y.user_id = p_user
    union all select l.created_at, 'live', l.id::text, jsonb_build_object('s', l.status, 't', l.state ->> 'q', 'code', l.code) from public.live_tables l where l.host = p_user and l.kind = 'reader'
    union all select e.created_at, 'mail', e.id::text, jsonb_build_object('s', e.status, 't', e.kind) from (select * from public.email_log where to_email = (select email from public.profiles where id = p_user) order by id desc limit 60) e
    union all select s.created_at, 'wish', s.product_id::text, jsonb_build_object('t', (select title from public.products where id = s.product_id)) from public.wishlist s where s.user_id = p_user
  ) z where at is not null), '[]'::jsonb);
end $f$;

/* What waits on every panel of who asks: only the panels she has. */
create or replace function public.desk_todo() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare o jsonb := '{}'; v_admin boolean := public.is_admin(); d date := (now() at time zone 'Europe/Warsaw')::date;
begin
  if public.can_read_cards() then o := o || jsonb_build_object('reader', jsonb_build_object(
    'write', (select count(*) from public.readings where status = 'paid' and coalesce(body, '') = ''),
    'late', (select count(*) from public.readings where status = 'paid' and coalesce(body, '') = '' and coalesce(due_on, (created_at at time zone 'Europe/Warsaw')::date + 7) < d),
    'pay', (select count(*) from public.readings where status = 'pending'),
    'live', (select count(*) from public.live_tables where kind = 'reader' and status = 'wait'),
    'open', (select count(*) from public.live_tables where kind = 'reader' and status = 'open'))); end if;
  if v_admin or public.has_role(array['moderator']::public.app_role[]) then o := o || jsonb_build_object('moderator', jsonb_build_object(
    'reviews', (select count(*) from public.reviews where status = 'pending'), 'reports', (select count(*) from public.reports where status = 'open'),
    'messages', (select count(*) from public.contact_messages where status = 'open'), 'requests', (select count(*) from public.house_requests where status = 'open'),
    'questions', (select count(*) from public.page_feedback where status = 'open' and question is not null))); end if;
  if v_admin or public.has_role(array['shop_manager']::public.app_role[]) then o := o || jsonb_build_object('shop', jsonb_build_object(
    'orders', (select count(*) from public.orders where status = 'pending' and not coalesce(is_test, false)), 'ship', (select count(*) from public.orders where status = 'paid' and not coalesce(is_test, false)),
    'returns', (select count(*) from public.withdrawals where status = 'new'), 'questions', (select count(*) from public.piece_questions where status = 'new'),
    'drafts', (select count(*) from public.products where status = 'draft'), 'holds', (select count(*) from public.piece_holds where expires_at > now()))); end if;
  if v_admin or public.has_role(array['editor']::public.app_role[]) then o := o || jsonb_build_object('content', jsonb_build_object(
    'articles', (select count(*) from public.articles where status = 'draft'))); end if;
  return o;
end $f$;
/* The clients of who reads: only people with a reading or a live table, only name and birth data (no address, no orders). */
create or replace function public.desk_clients(p_q text default null, p_user uuid default null) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if not public.can_read_cards() then raise exception 'not_allowed'; end if;
  return coalesce((select jsonb_agg(x order by (x ->> 'last') desc) from (
    select jsonb_build_object('id', p.id, 'name', coalesce(nullif(p.full_name, ''), split_part(p.email, '@', 1)), 'lang', p.locale, 'date', p.birth_date, 'time', left(p.birth_time::text, 5), 'city', p.birth_city_name, 'city_id', p.birth_city_id, 'tz', p.birth_tz,
      'readings', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'n', r.number, 'kind', r.kind, 'status', r.status, 'at', r.created_at, 'done', r.body_at, 'note', case when p_user is not null then r.astrologer_note end) order by r.created_at desc), '[]') from public.readings r where r.user_id = p.id),
      'tables', (select coalesce(jsonb_agg(jsonb_build_object('code', t.code, 'at', t.created_at, 'status', t.status, 'q', t.state ->> 'q') order by t.created_at desc), '[]') from public.live_tables t where t.host = p.id and t.kind = 'reader'),
      'last', greatest((select max(r.created_at) from public.readings r where r.user_id = p.id), (select max(t.created_at) from public.live_tables t where t.host = p.id and t.kind = 'reader'))) x
    from public.profiles p where (p_user is null or p.id = p_user) and (exists (select 1 from public.readings r where r.user_id = p.id) or exists (select 1 from public.live_tables t where t.host = p.id and t.kind = 'reader'))
      and (coalesce(p_q, '') = '' or p.full_name ilike '%' || replace(replace(p_q, '%', ''), '_', '') || '%') limit 300) z), '[]'::jsonb);
end $f$;

-- 9 · A reminder for one day only (F23): opts {"on": "2026-12-30", "href": "/tarot"} --------------------------------------------
create or replace function public.run_member_reminders() returns integer language plpgsql security definer set search_path to '' as $f$
declare r record; n integer := 0; t jsonb; b jsonb; h text;
begin
  for r in
    select m.*, now() at time zone m.tz as here from public.member_reminders m
    where m.is_on and extract(isodow from now() at time zone m.tz)::smallint = any (m.days)
      and (m.opts ->> 'on' is null or m.opts ->> 'on' = to_char(now() at time zone m.tz, 'YYYY-MM-DD'))
      and (now() at time zone m.tz) >= (now() at time zone m.tz)::date + m.at_time
      and (now() at time zone m.tz) < (now() at time zone m.tz)::date + m.at_time + interval '45 minutes'
      and m.last_day is distinct from (now() at time zone m.tz)::date
    limit 2000 for update of m skip locked
  loop
    b := '{}'::jsonb; t := public.reminder_text(r.kind);
    h := case r.kind when 'card' then case when r.opts ->> 'show' = 'true' then '/hovapp?card=open' else '/hovapp?card=1' end
      when 'outfit' then '/account/closet' when 'diary' then '/hovapp/diary' when 'care' then '/account/closet?tab=care' else '/today' end;
    if r.opts ->> 'href' ~ '^/[a-z]' then h := r.opts ->> 'href'; end if;
    if r.kind = 'own' and r.label <> '' then t := jsonb_build_object('pl', r.label, 'en', r.label, 'it', r.label);
    elsif r.label <> '' then b := jsonb_build_object('pl', r.label, 'en', r.label, 'it', r.label); end if;
    perform public.notify(r.user_id, 'reminder', t, b, h, case when r.kind = 'card' then 'card' else 'moon' end);
    if r.opts ->> 'on' is not null then delete from public.member_reminders where id = r.id;
    else update public.member_reminders set last_day = r.here::date where id = r.id; end if;
    n := n + 1;
  end loop;
  delete from public.member_reminders where opts ->> 'on' < to_char(now() - interval '3 days', 'YYYY-MM-DD');
  return n;
end $f$;

-- 10 · Who may call what --------------------------------------------------------------------------------------------------------
do $$ declare f text; begin
  foreach f in array array['has_desk(text)','desk_todo()','desk_clients(text,uuid)','can_read_cards()','staff_card_mine(text,text,jsonb,boolean)','live_side(public.live_tables,uuid)','live_view(public.live_tables,text,bigint)','live_new(text,jsonb,text,uuid,timestamptz)','live_join(text,text,uuid)','live_get(uuid,uuid,bigint)','live_do(uuid,uuid,text,jsonb,bigint)','live_mine(boolean)','live_tick()',
    'restore_area(text,text)','restore_make(text,boolean)','restore_weekly()','restore_list()','restore_rows(bigint)','restore_diff(bigint)','restore_apply(bigint,text[])','restore_drop(bigint)','trials_collect()','trials_count()','trials_save(text,text)','trials_clear(text[])','trials_list(bigint)','trials_drop(bigint)',
    'emergency_on(text)','emergency_guard()','ai_group(text)','ai_spend()','ai_allow(text)','ai_spend_admin()','client_line(uuid)','run_member_reminders()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['has_desk(text)','desk_todo()','desk_clients(text,uuid)','can_read_cards()','staff_card_mine(text,text,jsonb,boolean)','live_mine(boolean)','restore_make(text,boolean)','restore_list()','restore_diff(bigint)','restore_apply(bigint,text[])','restore_drop(bigint)','trials_count()','trials_save(text,text)','trials_clear(text[])','trials_list(bigint)','trials_drop(bigint)','ai_spend_admin()','client_line(uuid)'] loop
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
  foreach f in array array['live_new(text,jsonb,text,uuid,timestamptz)','live_join(text,text,uuid)','live_get(uuid,uuid,bigint)','live_do(uuid,uuid,text,jsonb,bigint)'] loop
    execute 'grant execute on function public.' || f || ' to anon, authenticated';
  end loop;
  execute 'grant execute on function public.ai_allow(text) to service_role';
end $$;
do $$ begin perform cron.unschedule('hov-live'); exception when others then null; end $$;
select cron.schedule('hov-live', '13 * * * *', $$select public.live_tick()$$);
do $$ begin perform cron.unschedule('hov-restore'); exception when others then null; end $$;
select cron.schedule('hov-restore', '51 2 * * 0', $$select public.restore_weekly()$$);
