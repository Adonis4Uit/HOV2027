-- House of Venus · 25/12/2026 · database step for the 21 ideas of the second list (N50). It can be run twice without harm.
-- 1 member_trash      what a member deletes stays thirty days in her basket (B31)
-- 2 my_sessions       the devices signed in to an account, and signing them out (B30)
-- 3 point_gifts       Venus Points given to a friend with a private link (B34)
-- 4 groups, letters   groups of members that make themselves and a Letter for each of them, only to who asked for the Letter (B41)
-- 5 planned_changes   offers, pieces, banner and switches that start and end by themselves (B42)
-- 6 withdrawals       the steps of a return, and a page where the client follows them (B44)
-- 7 text_touch        when each language of a text was last written, to find the translations left behind (B46)
-- 8 keep_tick         once a day: empties old baskets, returns points nobody took, two kind notices (B12, B23)

-- 1 ─────────────────────────────────────────────────────────────────────────
create table if not exists public.member_trash (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  tbl text not null,
  data jsonb not null,
  deleted_at timestamptz not null default now()
);
create index if not exists member_trash_mine on public.member_trash (user_id, deleted_at desc);
create index if not exists member_trash_old on public.member_trash (deleted_at);
alter table public.member_trash enable row level security;
revoke all on public.member_trash from anon, authenticated;
grant select, delete on public.member_trash to authenticated;
drop policy if exists "trash: own read" on public.member_trash;
create policy "trash: own read" on public.member_trash for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "trash: own delete" on public.member_trash;
create policy "trash: own delete" on public.member_trash for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.member_trash_keep() returns trigger language plpgsql security definer set search_path to '' as $f$
declare r jsonb := to_jsonb(old); u uuid := (r ->> 'user_id')::uuid;
begin
  -- Only what the member deletes herself: an account being closed takes everything with it.
  if u is null or auth.uid() is distinct from u or not public.feature_on('memberTrash') then return null; end if;
  if tg_table_name = 'member_items' and (r ->> 'kind') not in ('reading', 'season', 'number', 'transit', 'changeover') then return null; end if;
  if pg_column_size(r) > 400000 then return null; end if;
  insert into public.member_trash (user_id, tbl, data) values (u, tg_table_name, r);
  delete from public.member_trash t where t.user_id = u and t.id in (select x.id from public.member_trash x where x.user_id = u order by x.id desc offset 300);
  return null;
exception when others then
  return null; -- the basket must never stop a deletion
end $f$;
revoke all on function public.member_trash_keep() from public, anon, authenticated;
do $$ declare t text; begin
  foreach t in array array['card_diary', 'matrix_notes', 'saved_charts', 'app_saves', 'member_items', 'closet_items', 'app_deep_readings'] loop
    execute format('drop trigger if exists member_trash_keep on public.%I', t);
    execute format('create trigger member_trash_keep after delete on public.%I for each row execute function public.member_trash_keep()', t);
  end loop;
end $$;

create or replace function public.trash_restore(p_id bigint) returns boolean language plpgsql security definer set search_path to '' as $f$
declare t public.member_trash; n int;
begin
  select * into t from public.member_trash where id = p_id and user_id = auth.uid() for update;
  if not found or t.tbl not in ('card_diary', 'matrix_notes', 'saved_charts', 'app_saves', 'member_items', 'closet_items', 'app_deep_readings') then return false; end if;
  execute format('insert into public.%1$I overriding system value select * from jsonb_populate_record(null::public.%1$I, $1) on conflict do nothing', t.tbl) using t.data;
  get diagnostics n = row_count;
  if n = 0 then return false; end if;
  delete from public.member_trash where id = p_id;
  return true;
end $f$;
revoke all on function public.trash_restore(bigint) from public, anon;
grant execute on function public.trash_restore(bigint) to authenticated;

-- 2 ─────────────────────────────────────────────────────────────────────────
create or replace function public.my_sessions() returns table (id uuid, started timestamptz, seen timestamptz, agent text, here boolean) language sql stable security definer set search_path to '' as $f$
  select s.id, s.created_at, greatest(s.updated_at, s.created_at, s.refreshed_at at time zone 'utc'), left(coalesce(s.user_agent, ''), 400), s.id::text = coalesce(auth.jwt() ->> 'session_id', '')
    from auth.sessions s where s.user_id = auth.uid() and (s.not_after is null or s.not_after > now()) order by 3 desc limit 60
$f$;
revoke all on function public.my_sessions() from public, anon;
grant execute on function public.my_sessions() to authenticated;

-- One device (p_id), or every device but this one (null).
create or replace function public.my_session_end(p_id uuid default null) returns integer language plpgsql security definer set search_path to '' as $f$
declare n int;
begin
  if auth.uid() is null then return 0; end if;
  delete from auth.sessions s where s.user_id = auth.uid() and case when p_id is null then s.id::text <> coalesce(auth.jwt() ->> 'session_id', '') else s.id = p_id end;
  get diagnostics n = row_count;
  return n;
end $f$;
revoke all on function public.my_session_end(uuid) from public, anon;
grant execute on function public.my_session_end(uuid) to authenticated;

-- 3 ─────────────────────────────────────────────────────────────────────────
create table if not exists public.point_gifts (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid references auth.users(id) on delete set null,
  amount integer not null check (amount between 1 and 100000),
  note text check (char_length(note) <= 200),
  code text not null unique,
  status text not null default 'open' check (status in ('open', 'taken', 'back')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  closed_at timestamptz
);
create index if not exists point_gifts_from on public.point_gifts (from_user, created_at desc);
create index if not exists point_gifts_open on public.point_gifts (expires_at) where status = 'open';
alter table public.point_gifts enable row level security;
revoke all on public.point_gifts from anon, authenticated;
grant select on public.point_gifts to authenticated;
drop policy if exists "point gifts: own" on public.point_gifts;
create policy "point gifts: own" on public.point_gifts for select to authenticated using (from_user = (select auth.uid()) or to_user = (select auth.uid()) or (select public.is_staff()));

create or replace function public.point_gift_rules() returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object(
    'min', greatest(1, least(1000, coalesce((v ->> 'min')::int, 5))), 'max', greatest(1, least(10000, coalesce((v ->> 'max')::int, 100))),
    'month', greatest(1, least(100000, coalesce((v ->> 'month')::int, 200))), 'days', greatest(1, least(365, coalesce((v ->> 'days')::int, 30))))
  from (select coalesce((select value from public.site_settings where key = 'point_gifts'), '{}'::jsonb) v) x
$f$;
revoke all on function public.point_gift_rules() from public, anon, authenticated;

-- What may be given: only points bought, earned in the club or given by the house. The welcome ones stay with the account (no invented accounts).
create or replace function public.point_gift_free(p_user uuid) returns integer language sql stable security definer set search_path to '' as $f$
  select greatest(0, least(
    coalesce((select credits from public.app_profiles where id = p_user), 0),
    coalesce((select sum(delta) from public.app_ledger where user_id = p_user and reason in ('order', 'premium', 'club', 'grant', 'gift_out', 'gift_back')), 0)))::int
$f$;
revoke all on function public.point_gift_free(uuid) from public, anon, authenticated;

create or replace function public.point_gift_info() returns jsonb language sql stable security definer set search_path to '' as $f$
  select case when auth.uid() is null then '{}'::jsonb else public.point_gift_rules() || jsonb_build_object(
    'free', public.point_gift_free(auth.uid()),
    'credits', coalesce((select credits from public.app_profiles where id = auth.uid()), 0),
    'used', coalesce((select sum(amount) from public.point_gifts where from_user = auth.uid() and status <> 'back' and created_at > now() - interval '30 days'), 0)) end
$f$;
revoke all on function public.point_gift_info() from public, anon;
grant execute on function public.point_gift_info() to authenticated;

create or replace function public.point_gift_make(p_n integer, p_note text default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); r jsonb := public.point_gift_rules(); i jsonb; bal int; c text;
begin
  if u is null then raise exception 'auth'; end if;
  if not public.feature_on('pointGift') then raise exception 'off'; end if;
  if exists (select 1 from public.profiles where id = u and blocked) or public.is_tester(u, 'app') then raise exception 'forbidden'; end if;
  perform 1 from public.app_profiles where id = u for update;
  if not found then raise exception 'join'; end if;
  i := public.point_gift_info();
  if p_n is null or p_n < (r ->> 'min')::int or p_n > (r ->> 'max')::int then raise exception 'range'; end if;
  if p_n > (i ->> 'free')::int then raise exception 'low'; end if;
  if (i ->> 'used')::int + p_n > (r ->> 'month')::int then raise exception 'month'; end if;
  c := upper(left(replace(gen_random_uuid()::text, '-', ''), 12));
  update public.app_profiles set credits = credits - p_n, updated_at = now() where id = u returning credits into bal;
  insert into public.point_gifts (from_user, amount, note, code, expires_at) values (u, p_n, nullif(left(trim(coalesce(p_note, '')), 200), ''), c, now() + make_interval(days => (r ->> 'days')::int));
  insert into public.app_ledger (user_id, delta, balance, reason, ref) values (u, -p_n, bal, 'gift_out', 'gift:' || c);
  return jsonb_build_object('code', c, 'credits', bal);
end $f$;
revoke all on function public.point_gift_make(integer, text) from public, anon;
grant execute on function public.point_gift_make(integer, text) to authenticated;

-- What the friend sees before signing in: the present, the words and a first name. Nothing else.
create or replace function public.point_gift_peek(p_code text) returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object('amount', g.amount, 'note', g.note, 'status', case when g.status = 'open' and g.expires_at < now() then 'back' else g.status end, 'until', g.expires_at,
    'from', nullif(split_part(trim(coalesce(p.full_name, '')), ' ', 1), ''), 'mine', g.from_user = auth.uid())
    from public.point_gifts g left join public.profiles p on p.id = g.from_user where g.code = upper(left(coalesce(p_code, ''), 20))
$f$;
revoke all on function public.point_gift_peek(text) from public;
grant execute on function public.point_gift_peek(text) to anon, authenticated;

create or replace function public.point_gift_take(p_code text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); g public.point_gifts; bal int;
begin
  if u is null then raise exception 'auth'; end if;
  select * into g from public.point_gifts where code = upper(left(coalesce(p_code, ''), 20)) for update;
  if not found then raise exception 'code'; end if;
  if g.from_user = u then raise exception 'own'; end if;
  if g.status <> 'open' or g.expires_at < now() then raise exception 'gone'; end if;
  if exists (select 1 from public.profiles where id = u and blocked) or public.is_tester(u, 'app') then raise exception 'forbidden'; end if;
  perform public.app_join(coalesce((select locale from public.profiles where id = u), 'pl'), 'web');
  update public.point_gifts set status = 'taken', to_user = u, closed_at = now() where id = g.id;
  update public.app_profiles set credits = credits + g.amount, updated_at = now() where id = u returning credits into bal;
  insert into public.app_ledger (user_id, delta, balance, reason, ref) values (u, g.amount, bal, 'gift_in', 'gift:' || g.code);
  perform public.notify(g.from_user, 'club', jsonb_build_object('pl', 'Twój prezent dotarł', 'en', 'Your present has arrived', 'it', 'Il tuo regalo è arrivato'),
    jsonb_build_object('pl', g.amount || ' Venus Points', 'en', g.amount || ' Venus Points', 'it', g.amount || ' Venus Points'), '/account/club#gift', 'gift');
  return jsonb_build_object('amount', g.amount, 'credits', bal);
end $f$;
revoke all on function public.point_gift_take(text) from public, anon;
grant execute on function public.point_gift_take(text) to authenticated;

create or replace function public.point_gift_return(p_gift uuid) returns void language plpgsql security definer set search_path to '' as $f$
declare g public.point_gifts; bal int;
begin
  select * into g from public.point_gifts where id = p_gift and status = 'open' for update;
  if not found then return; end if;
  update public.point_gifts set status = 'back', closed_at = now() where id = g.id;
  update public.app_profiles set credits = credits + g.amount, updated_at = now() where id = g.from_user returning credits into bal;
  if bal is not null then insert into public.app_ledger (user_id, delta, balance, reason, ref) values (g.from_user, g.amount, bal, 'gift_back', 'gift:' || g.code); end if;
end $f$;
revoke all on function public.point_gift_return(uuid) from public, anon, authenticated;

create or replace function public.point_gift_cancel(p_id uuid) returns boolean language plpgsql security definer set search_path to '' as $f$
begin
  if not exists (select 1 from public.point_gifts where id = p_id and from_user = auth.uid() and status = 'open') then return false; end if;
  perform public.point_gift_return(p_id);
  return true;
end $f$;
revoke all on function public.point_gift_cancel(uuid) from public, anon;
grant execute on function public.point_gift_cancel(uuid) to authenticated;

-- 4 ─────────────────────────────────────────────────────────────────────────
-- Groups make themselves: nobody has to be added by hand. «letter» = she asked for the Letter, only then something is sent.
create or replace function public.group_people(p_group text) returns table (user_id uuid, email text, name text, locale text, letter boolean) language sql stable security definer set search_path to '' as $f$
  select p.id, lower(p.email), p.full_name, p.locale, coalesce(p.newsletter, false) or exists (select 1 from public.newsletter n where lower(n.email) = lower(p.email))
    from public.profiles p left join auth.users u on u.id = p.id
   where p.role = 'customer' and not coalesce(p.blocked, false) and coalesce(p.email, '') <> '' and (
     p_group = 'letter'
     or (p_group = 'new' and p.created_at > now() - interval '30 days')
     or (p_group = 'loyal' and public.club_pieces(p.id) >= 3)
     or (p_group = 'first' and public.club_pieces(p.id) = 1)
     or (p_group = 'looking' and p.created_at < now() - interval '14 days' and not exists (select 1 from public.orders o where o.user_id = p.id))
     or (p_group = 'quiet' and p.created_at < now() - interval '90 days' and coalesce(u.last_sign_in_at, p.created_at) < now() - interval '90 days'
         and not exists (select 1 from auth.sessions s where s.user_id = p.id and s.updated_at > now() - interval '90 days')
         and not exists (select 1 from public.orders o where o.user_id = p.id and o.created_at > now() - interval '90 days'))
     or (p_group = 'hearts' and exists (select 1 from public.wishlist w join public.products x on x.id = w.product_id and x.status = 'available' where w.user_id = p.id))
     or (p_group = 'readers' and exists (select 1 from public.readings r where r.user_id = p.id) )
     or (p_group like 'sign:%' and p.venus_sign = substr(p_group, 6)))
  union
  select null::uuid, lower(n.email), null, n.locale, true from public.newsletter n
   where (p_group = 'letter' or (p_group like 'sign:%' and n.venus_sign = substr(p_group, 6))) and not exists (select 1 from public.profiles p where lower(p.email) = lower(n.email))
$f$;
revoke all on function public.group_people(text) from public, anon, authenticated;

create or replace function public.group_counts() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare g text; o jsonb := '{}'::jsonb; a int; l int;
begin
  if not public.has_role(array['shop_manager', 'editor']::public.app_role[]) then raise exception 'forbidden'; end if;
  foreach g in array array['letter', 'new', 'first', 'loyal', 'looking', 'quiet', 'hearts', 'readers', 'sign:aries', 'sign:taurus', 'sign:gemini', 'sign:cancer', 'sign:leo', 'sign:virgo', 'sign:libra', 'sign:scorpio', 'sign:sagittarius', 'sign:capricorn', 'sign:aquarius', 'sign:pisces'] loop
    select count(*), count(*) filter (where x.letter) into a, l from public.group_people(g) x;
    o := o || jsonb_build_object(g, jsonb_build_array(a, l));
  end loop;
  return o;
end $f$;
revoke all on function public.group_counts() from public, anon;
grant execute on function public.group_counts() to authenticated;

create or replace function public.group_list(p_group text) returns table (user_id uuid, email text, name text, locale text, letter boolean) language plpgsql stable security definer set search_path to '' as $f$
begin
  if not public.has_role(array['shop_manager']::public.app_role[]) then raise exception 'forbidden'; end if;
  return query select * from public.group_people(p_group) x order by x.name nulls last, x.email limit 500;
end $f$;
revoke all on function public.group_list(text) from public, anon;
grant execute on function public.group_list(text) to authenticated;

create table if not exists public.house_letters (
  id uuid primary key default gen_random_uuid(),
  grp text not null default 'letter' check (char_length(grp) <= 40),
  title jsonb not null default '{}'::jsonb,
  body jsonb not null default '{}'::jsonb check (pg_column_size(body) < 60000),
  button jsonb not null default '{}'::jsonb,
  href text check (href is null or href ~ '^(/[^/]|https://)'),
  image text,
  pieces uuid[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'sending', 'sent', 'stopped')),
  total integer not null default 0,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  started_at timestamptz,
  done_at timestamptz
);
create table if not exists public.house_letter_queue (
  id bigint generated always as identity primary key,
  letter_id uuid not null references public.house_letters(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  email text not null,
  locale text,
  token uuid not null default gen_random_uuid() unique,
  sent_at timestamptz,
  unique (letter_id, email)
);
create index if not exists house_letter_waiting on public.house_letter_queue (id) where sent_at is null;
create index if not exists house_letter_sent on public.house_letter_queue (sent_at) where sent_at is not null;
alter table public.house_letters enable row level security;
alter table public.house_letter_queue enable row level security;
revoke all on public.house_letters, public.house_letter_queue from anon, authenticated;
grant select, insert, update, delete on public.house_letters to authenticated;
grant select on public.house_letter_queue to authenticated;
drop policy if exists "letters: team reads" on public.house_letters;
create policy "letters: team reads" on public.house_letters for select to authenticated using ((select public.has_role(array['shop_manager', 'editor']::public.app_role[])));
drop policy if exists "letters: team writes" on public.house_letters;
create policy "letters: team writes" on public.house_letters for insert to authenticated with check ((select public.has_role(array['shop_manager', 'editor']::public.app_role[])) and status = 'draft');
drop policy if exists "letters: team edits drafts" on public.house_letters;
create policy "letters: team edits drafts" on public.house_letters for update to authenticated using ((select public.has_role(array['shop_manager', 'editor']::public.app_role[])) and status = 'draft') with check (status = 'draft');
drop policy if exists "letters: team deletes" on public.house_letters;
create policy "letters: team deletes" on public.house_letters for delete to authenticated using ((select public.has_role(array['shop_manager', 'editor']::public.app_role[])) and status <> 'sending');
drop policy if exists "letter queue: team reads" on public.house_letter_queue;
create policy "letter queue: team reads" on public.house_letter_queue for select to authenticated using ((select public.has_role(array['shop_manager']::public.app_role[])));

create or replace function public.letter_begin(p_id uuid) returns integer language plpgsql security definer set search_path to '' as $f$
declare l public.house_letters; n int;
begin
  select * into l from public.house_letters where id = p_id for update;
  if not found or l.status <> 'draft' then raise exception 'state'; end if;
  if coalesce(l.title ->> 'pl', '') = '' or coalesce(l.body ->> 'pl', '') = '' then raise exception 'text'; end if;
  insert into public.house_letter_queue (letter_id, user_id, email, locale)
    select l.id, x.user_id, x.email, x.locale from public.group_people(l.grp) x where x.letter on conflict do nothing;
  select count(*) into n from public.house_letter_queue where letter_id = l.id;
  if n = 0 then raise exception 'empty'; end if;
  update public.house_letters set status = 'sending', total = n, started_at = now(), updated_at = now() where id = l.id;
  return n;
end $f$;
revoke all on function public.letter_begin(uuid) from public, anon, authenticated;

create or replace function public.letter_start(p_id uuid) returns integer language plpgsql security definer set search_path to '' as $f$
begin
  if not public.has_role(array['shop_manager']::public.app_role[]) then raise exception 'forbidden'; end if;
  return public.letter_begin(p_id);
end $f$;
revoke all on function public.letter_start(uuid) from public, anon;
grant execute on function public.letter_start(uuid) to authenticated;

create or replace function public.letter_stop(p_id uuid) returns boolean language plpgsql security definer set search_path to '' as $f$
begin
  if not public.has_role(array['shop_manager']::public.app_role[]) then raise exception 'forbidden'; end if;
  update public.house_letters set status = 'stopped', done_at = now(), updated_at = now() where id = p_id and status = 'sending';
  if not found then return false; end if;
  delete from public.house_letter_queue where letter_id = p_id and sent_at is null;
  return true;
end $f$;
revoke all on function public.letter_stop(uuid) from public, anon;
grant execute on function public.letter_stop(uuid) to authenticated;

-- A few at a time, and never more than the mail plan allows in a day (Admin › Newsletter; 80 to begin with, orders need the rest).
create or replace function public.letter_tick() returns integer language plpgsql security definer set search_path to '' as $f$
declare r record; n int := 0; cap int; done int;
begin
  if not exists (select 1 from public.house_letters where status = 'sending') then return 0; end if;
  cap := greatest(1, least(50000, coalesce((select (value ->> 'day')::int from public.site_settings where key = 'house_letters'), 80)));
  select count(*) into done from public.house_letter_queue where sent_at > now() - interval '24 hours';
  for r in select q.id from public.house_letter_queue q join public.house_letters l on l.id = q.letter_id and l.status = 'sending'
    where q.sent_at is null order by q.id limit greatest(0, least(20, cap - done)) for update of q skip locked
  loop
    update public.house_letter_queue set sent_at = now() where id = r.id;
    perform public.mail_event('house_letter', r.id::text);
    n := n + 1;
  end loop;
  update public.house_letters l set status = 'sent', done_at = now(), updated_at = now()
    where l.status = 'sending' and not exists (select 1 from public.house_letter_queue q where q.letter_id = l.id and q.sent_at is null);
  return n;
end $f$;
revoke all on function public.letter_tick() from public, anon, authenticated;

-- The same as before, and now also the link at the foot of a Letter of a group.
create or replace function public.newsletter_unsubscribe(p_token uuid) returns boolean language plpgsql security definer set search_path to '' as $f$
declare v_email text;
begin
  delete from public.newsletter where token = p_token returning email into v_email;
  if v_email is null then select q.email into v_email from public.house_letter_queue q where q.token = p_token; end if;
  if v_email is null then return false; end if;
  delete from public.newsletter where lower(email) = lower(v_email);
  update public.profiles set newsletter = false where lower(email) = lower(v_email);
  delete from public.house_letter_queue where lower(email) = lower(v_email) and sent_at is null;
  return true;
end $f$;

-- 5 ─────────────────────────────────────────────────────────────────────────
create table if not exists public.planned_changes (
  id uuid primary key default gen_random_uuid(),
  what text not null check (what in ('piece_on', 'piece_off', 'sale', 'banner', 'feature', 'campaign', 'letter')),
  label text not null default '' check (char_length(label) <= 200),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 60000),
  at timestamptz not null,
  back_at timestamptz check (back_at is null or back_at > at),
  before jsonb,
  status text not null default 'waiting' check (status in ('waiting', 'on', 'done', 'failed', 'stopped')),
  error text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create index if not exists planned_due on public.planned_changes (at) where status in ('waiting', 'on');
alter table public.planned_changes enable row level security;
revoke all on public.planned_changes from anon, authenticated;
grant select, insert, delete on public.planned_changes to authenticated;
drop policy if exists "plan: team reads" on public.planned_changes;
create policy "plan: team reads" on public.planned_changes for select to authenticated using ((select public.has_role(array['shop_manager', 'editor']::public.app_role[])));
drop policy if exists "plan: team adds" on public.planned_changes;
create policy "plan: team adds" on public.planned_changes for insert to authenticated with check (
  status = 'waiting' and before is null and ((select public.is_admin()) or ((select public.has_role(array['shop_manager']::public.app_role[])) and what in ('piece_on', 'piece_off', 'sale', 'letter'))));
drop policy if exists "plan: team deletes" on public.planned_changes;
create policy "plan: team deletes" on public.planned_changes for delete to authenticated using ((select public.has_role(array['shop_manager']::public.app_role[])) and status <> 'on');

create or replace function public.plan_set(p_key text, p_value jsonb) returns void language sql security definer set search_path to '' as $f$
  insert into public.site_settings (key, value) values (p_key, p_value) on conflict (key) do update set value = excluded.value
$f$;
revoke all on function public.plan_set(text, jsonb) from public, anon, authenticated;

create or replace function public.plan_do(p public.planned_changes, p_back boolean) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare ids uuid[] := array(select x::uuid from jsonb_array_elements_text(coalesce(p.data -> 'ids', '[]'::jsonb)) x); k text; v jsonb; pct numeric; n int;
begin
  if p.what in ('piece_on', 'piece_off') then
    if (p.what = 'piece_on') <> p_back then
      update public.products set status = 'available' where id = any (ids) and status = 'draft';
    else
      update public.products set status = 'draft' where id = any (ids) and status = 'available';
    end if;
  elsif p.what = 'sale' then
    if p_back then return null; end if; -- the offer ends by its own date
    pct := greatest(1, least(90, coalesce((p.data ->> 'percent')::numeric, 0)));
    update public.products set sale_price = round(price * (1 - pct / 100)), sale_price_eur = case when price_eur is null then null else round(price_eur * (1 - pct / 100)) end,
        sale_starts_at = now(), sale_ends_at = p.back_at, sale_label = nullif(left(coalesce(p.data ->> 'name', ''), 40), '')
      where status = 'available' and not coalesce(velvet, false)
        and (coalesce((p.data ->> 'all')::boolean, false) or id = any (ids) or category = nullif(p.data ->> 'category', ''))
        and (sale_price is null or (sale_ends_at is not null and sale_ends_at < now()));
    get diagnostics n = row_count;
    return jsonb_build_object('pieces', n);
  elsif p.what = 'banner' then
    if p_back then
      -- Only if nobody has written another one in the meantime.
      if (select value ->> 'plan' from public.site_settings where key = 'announcement') = p.id::text then perform public.plan_set('announcement', coalesce(p.before, '{"enabled": false}'::jsonb)); end if;
    else
      select value into v from public.site_settings where key = 'announcement';
      perform public.plan_set('announcement', jsonb_build_object('enabled', true, 'plan', p.id::text, 'pl', left(p.data ->> 'pl', 160), 'en', left(p.data ->> 'en', 160), 'it', left(p.data ->> 'it', 160)));
      return coalesce(v, '{"enabled": false}'::jsonb) - 'plan';
    end if;
  elsif p.what = 'feature' then
    k := p.data ->> 'key';
    if coalesce(k, '') !~ '^[a-zA-Z0-9]{2,40}$' then raise exception 'key'; end if;
    v := coalesce((select value from public.site_settings where key = 'features'), '{}'::jsonb);
    if p_back then
      perform public.plan_set('features', case when p.before ? 'v' then v || jsonb_build_object(k, p.before -> 'v') else v - k end);
    else
      perform public.plan_set('features', v || jsonb_build_object(k, coalesce((p.data ->> 'on')::boolean, true)));
      return case when v ? k then jsonb_build_object('v', v -> k) else '{}'::jsonb end;
    end if;
  elsif p.what = 'campaign' then
    v := (select value from public.site_settings where key = 'campaigns');
    if v is null or jsonb_typeof(v) <> 'array' then raise exception 'campaign'; end if;
    perform public.plan_set('campaigns', (select jsonb_agg(case when x ->> 'slug' = p.data ->> 'slug' then x || jsonb_build_object('on', not p_back) else x end order by o) from jsonb_array_elements(v) with ordinality t(x, o)));
  elsif p.what = 'letter' then
    if not p_back then return jsonb_build_object('sent', public.letter_begin((p.data ->> 'letter')::uuid)); end if;
  end if;
  return null;
end $f$;
revoke all on function public.plan_do(public.planned_changes, boolean) from public, anon, authenticated;

create or replace function public.plan_tick() returns integer language plpgsql security definer set search_path to '' as $f$
declare p public.planned_changes; b jsonb; n int := 0;
begin
  for p in select * from public.planned_changes where (status = 'waiting' and at <= now()) or (status = 'on' and back_at <= now()) order by at limit 50 for update skip locked loop
    begin
      b := public.plan_do(p, p.status = 'on');
      if p.status = 'on' or p.back_at is null then update public.planned_changes set status = 'done', done_at = now(), before = coalesce(before, b) where id = p.id;
      else update public.planned_changes set status = 'on', before = b where id = p.id; end if;
    exception when others then
      update public.planned_changes set status = 'failed', error = left(sqlerrm, 300), done_at = now() where id = p.id;
      perform public.admin_event('plan', coalesce(nullif(p.label, ''), p.what), '/admin/plan');
    end;
    n := n + 1;
  end loop;
  return n;
end $f$;
revoke all on function public.plan_tick() from public, anon, authenticated;

-- Ends at once something that is on (gives back what was there before).
create or replace function public.plan_end(p_id uuid) returns boolean language plpgsql security definer set search_path to '' as $f$
declare p public.planned_changes;
begin
  select * into p from public.planned_changes where id = p_id and status = 'on' for update;
  if not found then return false; end if;
  if not (public.is_admin() or (public.has_role(array['shop_manager']::public.app_role[]) and p.what in ('piece_on', 'piece_off', 'sale', 'letter'))) then raise exception 'forbidden'; end if;
  if p.what = 'sale' then
    update public.products set sale_price = null, sale_price_eur = null, sale_starts_at = null, sale_ends_at = null, sale_label = null where sale_ends_at = p.back_at and sale_starts_at is not null;
  else perform public.plan_do(p, true); end if;
  update public.planned_changes set status = 'stopped', done_at = now() where id = p.id;
  return true;
end $f$;
revoke all on function public.plan_end(uuid) from public, anon;
grant execute on function public.plan_end(uuid) to authenticated;

-- 6 ─────────────────────────────────────────────────────────────────────────
alter table public.withdrawals add column if not exists order_id uuid references public.orders(id) on delete set null;
alter table public.withdrawals add column if not exists sent_on date;
alter table public.withdrawals add column if not exists tracking text;
alter table public.withdrawals add column if not exists arrived_on date;
alter table public.withdrawals add column if not exists checked_on date;
alter table public.withdrawals add column if not exists state text;
alter table public.withdrawals add column if not exists refund numeric(10,2);
alter table public.withdrawals add column if not exists refund_currency text;
alter table public.withdrawals add column if not exists refunded_on date;
alter table public.withdrawals add column if not exists reply text;

-- The notes of the team are for the team only: the client reads her returns through my_withdrawals().
drop policy if exists "withdrawals: own or staff read" on public.withdrawals;
drop policy if exists "withdrawals: staff read" on public.withdrawals;
create policy "withdrawals: staff read" on public.withdrawals for select to authenticated using ((select public.is_staff()));

create or replace function public.my_withdrawals() returns table (id uuid, kind text, order_ref text, items text, status text, created_at timestamptz, sent_on date, tracking text, arrived_on date, checked_on date, refund numeric, refund_currency text, refunded_on date, reply text)
language sql stable security definer set search_path to '' as $f$
  select w.id, w.kind, w.order_ref, w.items, w.status, w.created_at, w.sent_on, w.tracking, w.arrived_on, w.checked_on, w.refund, w.refund_currency, w.refunded_on, w.reply
    from public.withdrawals w where w.user_id = auth.uid() order by w.created_at desc limit 50
$f$;
revoke all on function public.my_withdrawals() from public, anon;
grant execute on function public.my_withdrawals() to authenticated;

create or replace function public.my_withdrawal_sent(p_id uuid, p_tracking text) returns boolean language plpgsql security definer set search_path to '' as $f$
begin
  update public.withdrawals set sent_on = coalesce(sent_on, (now() at time zone 'Europe/Warsaw')::date), tracking = nullif(left(trim(coalesce(p_tracking, '')), 120), ''), updated_at = now()
    where id = p_id and user_id = auth.uid() and arrived_on is null and status in ('new', 'accepted');
  return found;
end $f$;
revoke all on function public.my_withdrawal_sent(uuid, text) from public, anon;
grant execute on function public.my_withdrawal_sent(uuid, text) to authenticated;

create or replace function public.withdrawal_step() returns trigger language plpgsql security definer set search_path to '' as $f$
declare t jsonb;
begin
  if new.user_id is null or new.user_id is not distinct from auth.uid() then return null; end if;
  t := case
    when new.status = 'done' and old.status <> 'done' then '{"pl":"Zwrot pieniędzy wykonany","en":"Your refund is on its way","it":"Il rimborso è partito"}'
    when new.status = 'rejected' and old.status <> 'rejected' then '{"pl":"Odpowiedź w sprawie zwrotu","en":"An answer about your return","it":"Una risposta sul tuo reso"}'
    when new.arrived_on is not null and old.arrived_on is null then '{"pl":"Zwrot dotarł do nas","en":"Your return has reached us","it":"Il tuo reso è arrivato"}'
    when new.status = 'accepted' and old.status = 'new' then '{"pl":"Zwrot przyjęty: zobacz, co dalej","en":"Return accepted: see what comes next","it":"Reso accettato: guarda i prossimi passi"}' end;
  if t is not null then perform public.notify(new.user_id, 'order', t, '{}'::jsonb, '/account/orders#returns', 'orders'); end if;
  return null;
exception when others then
  return null;
end $f$;
revoke all on function public.withdrawal_step() from public, anon, authenticated;
drop trigger if exists withdrawal_step on public.withdrawals;
create trigger withdrawal_step after update on public.withdrawals for each row execute function public.withdrawal_step();

-- 7 ─────────────────────────────────────────────────────────────────────────
create table if not exists public.text_touch (
  tbl text not null, row_key text not null, field text not null, lang text not null check (lang in ('pl', 'en', 'it')),
  at timestamptz not null default now(),
  primary key (tbl, row_key, field, lang)
);
alter table public.text_touch enable row level security;
revoke all on public.text_touch from anon, authenticated;
grant select on public.text_touch to authenticated;
drop policy if exists "text touch: team reads" on public.text_touch;
create policy "text touch: team reads" on public.text_touch for select to authenticated using ((select public.is_staff()));

create or replace function public.text_touch_put(p_tbl text, p_key text, p_field text, p_old jsonb, p_new jsonb) returns void language plpgsql security definer set search_path to '' as $f$
declare l text; hit text[] := '{}'; a text; b text;
begin
  if jsonb_typeof(p_new) is distinct from 'object' then return; end if;
  foreach l in array array['pl', 'en', 'it'] loop
    a := coalesce(p_old ->> l, ''); b := coalesce(p_new ->> l, '');
    if b = '' then delete from public.text_touch where tbl = p_tbl and row_key = p_key and field = p_field and lang = l;
    elsif a is distinct from b then hit := hit || l; end if;
  end loop;
  if hit = '{}' then return; end if;
  foreach l in array array['pl', 'en', 'it'] loop
    if l = any (hit) then
      insert into public.text_touch values (p_tbl, p_key, p_field, l, now()) on conflict (tbl, row_key, field, lang) do update set at = now();
    elsif coalesce(p_new ->> l, '') <> '' then -- a language that was already there, not touched now
      insert into public.text_touch values (p_tbl, p_key, p_field, l, now() - interval '1 day') on conflict do nothing;
    end if;
  end loop;
end $f$;
revoke all on function public.text_touch_put(text, text, text, jsonb, jsonb) from public, anon, authenticated;

-- Arguments: the column with the key, then the columns with {pl, en, it}.
create or replace function public.text_touch_row() returns trigger language plpgsql security definer set search_path to '' as $f$
declare o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end; n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end; k text; i int; m text; p jsonb; q jsonb; l text;
begin
  begin
    k := coalesce(n, o) ->> tg_argv[0];
    if tg_op = 'DELETE' then
      delete from public.text_touch where tbl = tg_table_name and row_key = k and (tg_table_name <> 'site_messages' or lang = o ->> 'locale');
      return null;
    end if;
    if tg_table_name = 'site_messages' then -- one row for each language: the other two also have a text (the one of the site)
      if o ->> 'value' is distinct from n ->> 'value' then
        insert into public.text_touch values ('site_messages', k, 'value', n ->> 'locale', now()) on conflict (tbl, row_key, field, lang) do update set at = now();
        foreach l in array array['pl', 'en', 'it'] loop insert into public.text_touch values ('site_messages', k, 'value', l, now() - interval '1 day') on conflict do nothing; end loop;
      end if;
    elsif tg_table_name = 'products' then -- the main language lives in the columns, the others in i18n
      m := coalesce(n -> 'i18n' ->> 'lang', 'en');
      select jsonb_object_agg(x, case when x = m then concat_ws(E'\n', n ->> 'title', n ->> 'note', n ->> 'condition') else concat_ws(E'\n', n -> 'i18n' -> x ->> 'title', n -> 'i18n' -> x ->> 'note', n -> 'i18n' -> x ->> 'condition') end),
             jsonb_object_agg(x, case when x = m then concat_ws(E'\n', o ->> 'title', o ->> 'note', o ->> 'condition') else concat_ws(E'\n', o -> 'i18n' -> x ->> 'title', o -> 'i18n' -> x ->> 'note', o -> 'i18n' -> x ->> 'condition') end)
        into q, p from unnest(array['pl', 'en', 'it']) x;
      perform public.text_touch_put('products', k, 'text', p, q);
    else
      for i in 1 .. tg_nargs - 1 loop perform public.text_touch_put(tg_table_name, k, tg_argv[i], o -> tg_argv[i], n -> tg_argv[i]); end loop;
    end if;
  exception when others then raise warning 'text touch: %', sqlerrm; -- never in the way of a save
  end;
  return null;
end $f$;
revoke all on function public.text_touch_row() from public, anon, authenticated;
drop trigger if exists zz_text_touch on public.articles;
create trigger zz_text_touch after insert or update or delete on public.articles for each row execute function public.text_touch_row('id', 'title', 'excerpt', 'body');
drop trigger if exists zz_text_touch on public.site_content;
create trigger zz_text_touch after insert or update or delete on public.site_content for each row execute function public.text_touch_row('key', 'value');
drop trigger if exists zz_text_touch on public.site_pages;
create trigger zz_text_touch after insert or update or delete on public.site_pages for each row execute function public.text_touch_row('slug', 'title', 'body');
drop trigger if exists zz_text_touch on public.product_categories;
create trigger zz_text_touch after insert or update or delete on public.product_categories for each row execute function public.text_touch_row('slug', 'name');
drop trigger if exists zz_text_touch on public.site_messages;
create trigger zz_text_touch after insert or update or delete on public.site_messages for each row execute function public.text_touch_row('key', 'value');
drop trigger if exists zz_text_touch on public.products;
create trigger zz_text_touch after insert or update or delete on public.products for each row execute function public.text_touch_row('id');

-- A language is left behind when another one was written at least ten minutes after it.
create or replace function public.stale_texts() returns table (tbl text, row_key text, field text, lang text, since timestamptz, newer text) language plpgsql stable security definer set search_path to '' as $f$
begin
  if not public.is_staff() then raise exception 'forbidden'; end if;
  return query
    with top as (select distinct on (t.tbl, t.row_key, t.field) t.tbl, t.row_key, t.field, t.lang, t.at from public.text_touch t order by t.tbl, t.row_key, t.field, t.at desc)
    select t.tbl, t.row_key, t.field, t.lang, x.at, x.lang from public.text_touch t join top x on x.tbl = t.tbl and x.row_key = t.row_key and x.field = t.field
     where t.at < x.at - interval '10 minutes' order by x.at desc limit 500;
end $f$;
revoke all on function public.stale_texts() from public, anon;
grant execute on function public.stale_texts() to authenticated;

create or replace function public.text_fine(p_tbl text, p_key text, p_field text, p_lang text) returns boolean language plpgsql security definer set search_path to '' as $f$
begin
  if not public.is_staff() then raise exception 'forbidden'; end if;
  update public.text_touch t set at = now() where t.tbl = p_tbl and t.row_key = p_key and t.field = p_field and t.lang = p_lang;
  return found;
end $f$;
revoke all on function public.text_fine(text, text, text, text) from public, anon;
grant execute on function public.text_fine(text, text, text, text) to authenticated;

-- 8 ─────────────────────────────────────────────────────────────────────────
create or replace function public.keep_tick() returns integer language plpgsql security definer set search_path to '' as $f$
declare r record; n int := 0; d date := (now() at time zone 'Europe/Warsaw')::date;
begin
  delete from public.member_trash where deleted_at < now() - interval '30 days';
  for r in select id from public.point_gifts where status = 'open' and expires_at < now() limit 500 loop perform public.point_gift_return(r.id); n := n + 1; end loop;
  if public.feature_on('seasonChange') and to_char(d, 'MM-DD') in ('03-21', '06-21', '09-23', '12-21') then
    for r in select distinct user_id from public.member_items where kind = 'changeover' and created_at > now() - interval '400 days' and created_at < now() - interval '30 days' limit 5000 loop
      perform public.notify(r.user_id, 'reminder', jsonb_build_object('pl', 'Czas na zmianę szafy', 'en', 'Time to change the wardrobe over', 'it', 'È ora del cambio di stagione'),
        jsonb_build_object('pl', 'Wenus jest już w nowym sezonie. Zobacz, co zostawić, a co oddać dalej.', 'en', 'Venus has already changed season. See what to keep and what to pass on.', 'it', 'Venere ha già cambiato stagione. Guarda che cosa tenere e che cosa lasciar andare.'), '/venus/season', 'shop');
      n := n + 1;
    end loop;
  end if;
  if public.feature_on('transitDiary') then
    for r in select user_id from public.member_items where kind = 'transit' group by user_id having count(*) >= 8 and (min(created_at) at time zone 'Europe/Warsaw')::date = d - 90 loop
      perform public.notify(r.user_id, 'reminder', jsonb_build_object('pl', 'Trzy miesiące z planetami', 'en', 'Three months with the planets', 'it', 'Tre mesi con i pianeti'),
        jsonb_build_object('pl', 'Twój dziennik już wie, które Cię poruszają.', 'en', 'Your diary now knows which ones really move you.', 'it', 'Il tuo diario ora sa quali ti toccano davvero.'), '/astrology/diary', 'star');
      n := n + 1;
    end loop;
  end if;
  return n;
end $f$;
revoke all on function public.keep_tick() from public, anon, authenticated;

do $$ declare j text; begin
  foreach j in array array['hov-plan', 'hov-letters', 'hov-keep'] loop begin perform cron.unschedule(j); exception when others then null; end; end loop;
end $$;
select cron.schedule('hov-plan', '*/2 * * * *', 'select public.plan_tick()');
select cron.schedule('hov-letters', '*/10 * * * *', 'select public.letter_tick()');
select cron.schedule('hov-keep', '37 9 * * *', 'select public.keep_tick()');
