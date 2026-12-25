-- N56 (25/12/2026): what blocks 4-7 of the third list need in the database. Nothing is deleted, nothing existing changes for who does not use the new things.
-- 1 · Pause (C33) and the Monday letter (C29) ───────────────────────────────
alter table public.profiles add column if not exists paused_until date, add column if not exists paused_cp boolean not null default false,
  add column if not exists monday_letter boolean not null default false, add column if not exists monday_sent date;

create or replace function public.is_paused(p_user uuid) returns boolean language sql stable security definer set search_path to '' as $f$
  select exists (select 1 from public.profiles where id = p_user and paused_until > (now() at time zone 'Europe/Warsaw')::date)
$f$;
revoke all on function public.is_paused(uuid) from public, anon, authenticated;

create or replace function public.pause_me(p_months integer) returns date language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); d date;
begin
  if u is null then raise exception 'auth_required'; end if;
  if p_months not in (0, 1, 3, 6) then raise exception 'bad_length'; end if;
  if p_months = 0 then
    if (select paused_cp from public.profiles where id = u) then update public.community_profiles set visible = true where id = u; end if;
    update public.profiles set paused_until = null, paused_cp = false where id = u;
    return null;
  end if;
  d := ((now() at time zone 'Europe/Warsaw')::date + make_interval(months => p_months))::date;
  update public.profiles set paused_until = d, paused_cp = paused_cp or exists (select 1 from public.community_profiles c where c.id = u and c.visible) where id = u;
  update public.community_profiles set visible = false where id = u and visible;
  return d;
end $f$;
revoke all on function public.pause_me(integer) from public, anon;
grant execute on function public.pause_me(integer) to authenticated;

create or replace function public.pause_tick() returns integer language plpgsql security definer set search_path to '' as $f$
declare r record; n int := 0;
begin
  for r in select id, paused_cp from public.profiles where paused_until <= (now() at time zone 'Europe/Warsaw')::date limit 2000 loop
    if r.paused_cp then update public.community_profiles set visible = true where id = r.id; end if;
    update public.profiles set paused_until = null, paused_cp = false where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $f$;
revoke all on function public.pause_tick() from public, anon, authenticated;

-- During a pause only what she bought, asked for or somebody wrote to her still arrives.
create or replace function public.notifications_pause() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if new.kind not in ('order', 'reading', 'message', 'reply', 'request', 'report', 'staff', 'auction') and new.kind not like 'gen\_%' and public.is_paused(new.user_id) then return null; end if;
  return new;
end $f$;
drop trigger if exists notifications_pause on public.notifications;
create trigger notifications_pause before insert on public.notifications for each row execute function public.notifications_pause();

create or replace function public.mail_event(p_event text, p_ref text) returns void language plpgsql security definer set search_path to '' as $f$
declare v_key text; u uuid;
begin
  if p_event in ('venus_match', 'bag_reminder', 'monday_letter', 'house_letter') then
    begin
      u := case p_event when 'venus_match' then split_part(p_ref, ':', 2)::uuid
        when 'house_letter' then (select p.id from public.house_letter_queue q join public.profiles p on lower(p.email) = lower(q.email) where q.id = p_ref::bigint limit 1)
        else p_ref::uuid end;
      if u is not null and public.is_paused(u) then return; end if;
    exception when others then null;
    end;
  end if;
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'hov_mail_key';
  if v_key is null then return; end if;
  perform net.http_post(
    url := 'https://kwtphyuywrnlxulanqsd.supabase.co/functions/v1/hov-mail',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hov-key', v_key),
    body := jsonb_build_object('event', p_event, 'ref', p_ref),
    timeout_milliseconds := 8000
  );
exception when others then
  -- an e-mail must never block an order
  raise warning 'mail_event failed: %', sqlerrm;
end $f$;

create or replace function public.monday_tick() returns integer language plpgsql security definer set search_path to '' as $f$
declare r record; n int := 0; d date := (now() at time zone 'Europe/Warsaw')::date; h int := extract(hour from now() at time zone 'Europe/Warsaw'); cap int; done int;
begin
  if not public.feature_on('mondayLetter') or extract(isodow from d) <> 1 or h < 7 or h > 14 then return 0; end if;
  cap := greatest(1, least(50000, coalesce((select (value ->> 'day')::int from public.site_settings where key = 'house_letters'), 80)));
  select count(*) into done from public.profiles where monday_sent = d;
  for r in select id from public.profiles where monday_letter and not coalesce(blocked, false) and email is not null and monday_sent is distinct from d
      and (paused_until is null or paused_until <= d) order by created_at limit greatest(0, least(20, cap - done)) for update skip locked loop
    update public.profiles set monday_sent = d where id = r.id;
    perform public.mail_event('monday_letter', r.id::text);
    n := n + 1;
  end loop;
  return n;
end $f$;
revoke all on function public.monday_tick() from public, anon, authenticated;

-- 2 · Go on from the phone (C30) ────────────────────────────────────────────
create table if not exists public.handoffs (code text primary key, href text, created_at timestamptz not null default now());
alter table public.handoffs enable row level security;
create or replace function public.handoff_new() returns text language plpgsql security definer set search_path to '' as $f$
declare c text;
begin
  delete from public.handoffs where created_at < now() - interval '15 minutes';
  if (select count(*) from public.handoffs) > 5000 then raise exception 'busy'; end if;
  c := encode(extensions.gen_random_bytes(9), 'hex');
  insert into public.handoffs (code) values (c);
  return c;
end $f$;
create or replace function public.handoff_send(p_code text, p_href text) returns boolean language plpgsql security definer set search_path to '' as $f$
begin
  if length(p_href) > 600 or p_href !~ '^/[A-Za-z0-9][A-Za-z0-9/_?=&%.,:#+-]*$' then return false; end if;
  update public.handoffs set href = p_href where code = p_code and created_at > now() - interval '15 minutes';
  return found;
end $f$;
create or replace function public.handoff_get(p_code text) returns text language sql stable security definer set search_path to '' as $f$
  select href from public.handoffs where code = p_code and created_at > now() - interval '15 minutes'
$f$;
revoke all on function public.handoff_new(), public.handoff_send(text, text), public.handoff_get(text) from public;
grant execute on function public.handoff_new(), public.handoff_send(text, text), public.handoff_get(text) to anon, authenticated;

-- 3 · Marks of a piece (C2) and questions under it (C4) ─────────────────────
alter table public.products add column if not exists flaws jsonb not null default '[]'::jsonb;

create table if not exists public.piece_questions (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade, name text not null default '', locale text not null default 'pl',
  question text not null check (char_length(question) between 3 and 600), question_i18n jsonb not null default '{}', answer jsonb not null default '{}',
  status text not null default 'new' check (status in ('new', 'published', 'hidden')), created_at timestamptz not null default now(), answered_at timestamptz);
create index if not exists piece_questions_product on public.piece_questions (product_id, status);
create index if not exists piece_questions_user on public.piece_questions (user_id);
alter table public.piece_questions enable row level security;
drop policy if exists "piece questions: own or staff" on public.piece_questions;
create policy "piece questions: own or staff" on public.piece_questions for select to authenticated using (user_id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists "piece questions: staff update" on public.piece_questions;
create policy "piece questions: staff update" on public.piece_questions for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
drop policy if exists "piece questions: delete" on public.piece_questions;
create policy "piece questions: delete" on public.piece_questions for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_staff()));

create or replace function public.ask_piece(p_product uuid, p_question text, p_name text, p_locale text) returns uuid language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); i uuid; t text;
begin
  if u is null then raise exception 'auth_required'; end if;
  if not public.feature_on('pieceAnswers') then raise exception 'off'; end if;
  if exists (select 1 from public.profiles where id = u and blocked) then raise exception 'blocked'; end if;
  if (select count(*) from public.piece_questions where user_id = u and created_at > now() - interval '1 day') >= 6 then raise exception 'too_many'; end if;
  select title into t from public.products where id = p_product and status::text <> 'draft';
  if t is null then raise exception 'unavailable'; end if;
  insert into public.piece_questions (product_id, user_id, name, locale, question)
    values (p_product, u, left(btrim(coalesce(p_name, '')), 40), case when p_locale in ('pl', 'en', 'it') then p_locale else 'pl' end, left(btrim(p_question), 600)) returning id into i;
  perform public.admin_event('piece_question', t || ' · ' || left(btrim(p_question), 90), '/admin/products?tab=questions');
  return i;
end $f$;
revoke all on function public.ask_piece(uuid, text, text, text) from public, anon;
grant execute on function public.ask_piece(uuid, text, text, text) to authenticated;

create or replace function public.piece_answers(p_product uuid) returns table (id uuid, name text, locale text, question text, question_i18n jsonb, answer jsonb, at timestamptz) language sql stable security definer set search_path to '' as $f$
  select q.id, q.name, q.locale, q.question, q.question_i18n, q.answer, coalesce(q.answered_at, q.created_at) from public.piece_questions q
   where q.product_id = p_product and q.status = 'published' and public.feature_on('pieceAnswers') order by 7 desc limit 60
$f$;
revoke all on function public.piece_answers(uuid) from public;
grant execute on function public.piece_answers(uuid) to anon, authenticated;

create or replace function public.piece_question_answered() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if new.answer is distinct from old.answer and new.answer <> '{}'::jsonb then
    new.answered_at := coalesce(old.answered_at, now());
    if old.answer = '{}'::jsonb then
      perform public.notify(new.user_id, 'reply', jsonb_build_object('pl', 'Sukienka odpowiada', 'en', 'The piece answers', 'it', 'Il capo risponde'), new.answer,
        '/shop/' || (select slug from public.products where id = new.product_id) || '#questions', 'shop');
    end if;
  end if;
  return new;
end $f$;
drop trigger if exists piece_question_answered on public.piece_questions;
create trigger piece_question_answered before update on public.piece_questions for each row execute function public.piece_question_answered();

-- 4 · Letters of the clients (C36) ──────────────────────────────────────────
create table if not exists public.reader_letters (
  id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade, name text not null default '', sign text, locale text not null default 'pl',
  body text not null check (char_length(body) between 40 and 5000), photo text, product_id uuid references public.products(id) on delete set null,
  title jsonb not null default '{}', body_i18n jsonb not null default '{}', reply jsonb not null default '{}',
  status text not null default 'new' check (status in ('new', 'published', 'hidden')), published_at timestamptz, created_at timestamptz not null default now());
create index if not exists reader_letters_status on public.reader_letters (status, published_at desc);
create index if not exists reader_letters_user on public.reader_letters (user_id);
create index if not exists reader_letters_product on public.reader_letters (product_id);
alter table public.reader_letters enable row level security;
drop policy if exists "reader letters: own or staff" on public.reader_letters;
create policy "reader letters: own or staff" on public.reader_letters for select to authenticated using (user_id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists "reader letters: staff update" on public.reader_letters;
create policy "reader letters: staff update" on public.reader_letters for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
drop policy if exists "reader letters: delete" on public.reader_letters;
create policy "reader letters: delete" on public.reader_letters for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_staff()));

create or replace function public.send_reader_letter(p_body text, p_name text, p_sign text, p_locale text, p_photo text, p_product uuid) returns uuid language plpgsql security definer set search_path to '' as $f$
declare u uuid := auth.uid(); i uuid;
begin
  if u is null then raise exception 'auth_required'; end if;
  if not public.feature_on('readerLetters') then raise exception 'off'; end if;
  if exists (select 1 from public.profiles where id = u and blocked) then raise exception 'blocked'; end if;
  if (select count(*) from public.reader_letters where user_id = u and created_at > now() - interval '7 days') >= 3 then raise exception 'too_many'; end if;
  if char_length(btrim(coalesce(p_body, ''))) < 40 then raise exception 'too_short'; end if;
  insert into public.reader_letters (user_id, name, sign, locale, body, photo, product_id) values (u, left(btrim(coalesce(p_name, '')), 40), left(p_sign, 20), case when p_locale in ('pl', 'en', 'it') then p_locale else 'pl' end,
    left(btrim(p_body), 5000), case when p_photo like 'reviews/' || u::text || '/%' then left(p_photo, 300) end, (select id from public.products where id = p_product)) returning id into i;
  perform public.admin_event('reader_letter', left(btrim(p_body), 110), '/admin/journal?tab=letters');
  return i;
end $f$;
revoke all on function public.send_reader_letter(text, text, text, text, text, uuid) from public, anon;
grant execute on function public.send_reader_letter(text, text, text, text, text, uuid) to authenticated;

create or replace function public.published_letters() returns table (id uuid, name text, sign text, locale text, body text, body_i18n jsonb, title jsonb, reply jsonb, photo text, product_slug text, at timestamptz) language sql stable security definer set search_path to '' as $f$
  select l.id, l.name, l.sign, l.locale, l.body, l.body_i18n, l.title, l.reply, l.photo, p.slug, l.published_at from public.reader_letters l left join public.products p on p.id = l.product_id
   where l.status = 'published' and public.feature_on('readerLetters') order by l.published_at desc nulls last limit 120
$f$;
revoke all on function public.published_letters() from public;
grant execute on function public.published_letters() to anon, authenticated;

create or replace function public.reader_letter_out() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if new.status = 'published' and old.status <> 'published' then
    new.published_at := coalesce(new.published_at, now());
    perform public.notify(new.user_id, 'reply', jsonb_build_object('pl', 'Twój list jest w Journalu', 'en', 'Your letter is in the Journal', 'it', 'La tua lettera è nel Journal'), '{}'::jsonb, '/journal/letters#' || new.id, 'journal');
  end if;
  return new;
end $f$;
drop trigger if exists reader_letter_out on public.reader_letters;
create trigger reader_letter_out before update on public.reader_letters for each row execute function public.reader_letter_out();

-- 5 · Messages left out of hours (C41) ──────────────────────────────────────
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete set null, name text not null default '', contact text not null, body text not null, locale text not null default 'pl',
  page text, status text not null default 'open' check (status in ('open', 'done')), created_at timestamptz not null default now());
create index if not exists contact_messages_user on public.contact_messages (user_id);
alter table public.contact_messages enable row level security;
drop policy if exists "contact messages: own or staff" on public.contact_messages;
create policy "contact messages: own or staff" on public.contact_messages for select to authenticated using (user_id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists "contact messages: staff update" on public.contact_messages;
create policy "contact messages: staff update" on public.contact_messages for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
drop policy if exists "contact messages: staff delete" on public.contact_messages;
create policy "contact messages: staff delete" on public.contact_messages for delete to authenticated using ((select public.is_staff()));
create or replace function public.leave_message(p_name text, p_contact text, p_body text, p_locale text, p_page text) returns boolean language plpgsql security definer set search_path to '' as $f$
begin
  if not public.feature_on('chatHelp') then raise exception 'off'; end if;
  if char_length(btrim(coalesce(p_contact, ''))) < 5 or char_length(btrim(coalesce(p_body, ''))) < 3 then raise exception 'too_short'; end if;
  if (select count(*) from public.contact_messages where created_at > now() - interval '1 day') >= 150
    or (select count(*) from public.contact_messages where created_at > now() - interval '1 day' and lower(contact) = lower(btrim(p_contact))) >= 5 then raise exception 'too_many'; end if;
  insert into public.contact_messages (user_id, name, contact, body, locale, page) values (auth.uid(), left(btrim(coalesce(p_name, '')), 60), left(btrim(p_contact), 120), left(btrim(p_body), 1500),
    case when p_locale in ('pl', 'en', 'it') then p_locale else 'pl' end, left(p_page, 200));
  perform public.admin_event('contact', left(btrim(p_contact), 60) || ' · ' || left(btrim(p_body), 100), '/admin/inbox');
  return true;
end $f$;
revoke all on function public.leave_message(text, text, text, text, text) from public;
grant execute on function public.leave_message(text, text, text, text, text) to anon, authenticated;

-- 6 · What brought the sale (C45) ───────────────────────────────────────────
create table if not exists public.order_sources (order_id uuid primary key references public.orders(id) on delete cascade, data jsonb not null default '{}', created_at timestamptz not null default now());
alter table public.order_sources enable row level security;
drop policy if exists "order sources: staff read" on public.order_sources;
create policy "order sources: staff read" on public.order_sources for select to authenticated using ((select public.is_staff()));
create or replace function public.order_source(p_order uuid, p_data jsonb) returns boolean language plpgsql security definer set search_path to '' as $f$
begin
  if auth.uid() is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 3000 then return false; end if;
  if not exists (select 1 from public.orders where id = p_order and user_id = auth.uid() and created_at > now() - interval '1 hour') then return false; end if;
  insert into public.order_sources (order_id, data) values (p_order, p_data) on conflict do nothing;
  return found;
end $f$;
revoke all on function public.order_source(uuid, jsonb) from public, anon;
grant execute on function public.order_source(uuid, jsonb) to authenticated;

-- 7 · Two versions at once (C47) ────────────────────────────────────────────
create table if not exists public.trial_stats (trial text not null, variant text not null check (variant in ('a', 'b')), day date not null, seen integer not null default 0, goal integer not null default 0, primary key (trial, variant, day));
alter table public.trial_stats enable row level security;
drop policy if exists "trial stats: staff read" on public.trial_stats;
create policy "trial stats: staff read" on public.trial_stats for select to authenticated using ((select public.is_staff()));
create or replace function public.trial_hit(p_trial text, p_variant text, p_goal boolean) returns void language plpgsql security definer set search_path to '' as $f$
begin
  if p_variant not in ('a', 'b') or not exists (select 1 from public.site_settings s, jsonb_array_elements(case when jsonb_typeof(s.value -> 'list') = 'array' then s.value -> 'list' else '[]'::jsonb end) x
    where s.key = 'trials' and x ->> 'id' = p_trial and x ->> 'status' = 'on') then return; end if;
  insert into public.trial_stats (trial, variant, day, seen, goal) values (p_trial, p_variant, (now() at time zone 'Europe/Warsaw')::date, case when p_goal then 0 else 1 end, case when p_goal then 1 else 0 end)
    on conflict (trial, variant, day) do update set seen = public.trial_stats.seen + excluded.seen, goal = public.trial_stats.goal + excluded.goal;
end $f$;
revoke all on function public.trial_hit(text, text, boolean) from public;
grant execute on function public.trial_hit(text, text, boolean) to anon, authenticated;

-- 8 · The check of the morning (C48) ────────────────────────────────────────
create table if not exists public.site_checks (id bigint generated always as identity primary key, started_at timestamptz not null default now(), done_at timestamptz, bad integer not null default 0, reqs jsonb not null default '{}', results jsonb not null default '[]');
alter table public.site_checks enable row level security;
drop policy if exists "site checks: staff read" on public.site_checks;
create policy "site checks: staff read" on public.site_checks for select to authenticated using ((select public.is_staff()));

create or replace function public.site_check_start() returns bigint language plpgsql security definer set search_path to '' as $f$
declare i bigint; r jsonb := '{}'; p text; v_slug text; base text := 'https://houseofvenus.pl'; pages text[] := array['/pl', '/en', '/it', '/pl/shop', '/pl/register', '/pl/login', '/pl/checkout', '/pl/calculator', '/pl/journal', '/pl/hovapp', '/sitemap.xml'];
begin
  if auth.uid() is not null and not public.is_admin() then raise exception 'forbidden'; end if;
  if auth.uid() is not null and exists (select 1 from public.site_checks where started_at > now() - interval '2 minutes') then raise exception 'wait'; end if;
  delete from public.site_checks where started_at < now() - interval '60 days';
  select slug into v_slug from public.products where status::text = 'available' order by created_at desc limit 1;
  if v_slug is not null then pages := pages || ('/pl/shop/' || v_slug); end if;
  foreach p in array pages loop
    r := r || jsonb_build_object('page:' || p, net.http_get(url := base || p, headers := '{"User-Agent":"HOV-morning-check"}'::jsonb, timeout_milliseconds := 25000));
  end loop;
  r := r || jsonb_build_object('auth', net.http_get(url := 'https://kwtphyuywrnlxulanqsd.supabase.co/auth/v1/settings', headers := '{"apikey":"sb_publishable_UO0mfMtzyrDJkda0l8x5lA__AQvhtFd"}'::jsonb, timeout_milliseconds := 20000));
  insert into public.site_checks (reqs) values (r) returning id into i;
  return i;
end $f$;

create or replace function public.site_check_finish() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare c public.site_checks; k text; v text; o jsonb := '[]'; a record; n_bad int; ok boolean; note text; pr uuid; w int; s jsonb; b jsonb;
begin
  if auth.uid() is not null and not public.is_admin() then raise exception 'forbidden'; end if;
  select * into c from public.site_checks where done_at is null order by id desc limit 1;
  if c.id is null then return null; end if;
  for k, v in select * from jsonb_each_text(c.reqs) loop
    select status_code, content, error_msg, timed_out into a from net._http_response where id = v::bigint;
    if k = 'auth' then
      begin b := a.content::jsonb; exception when others then b := null; end;
      ok := coalesce(a.status_code = 200 and coalesce((b ->> 'disable_signup')::boolean, false) = false and coalesce((b #>> '{external,email}')::boolean, false), false);
    else
      ok := coalesce(a.status_code = 200 and (a.content like '%</html>%' or k like '%.xml'), false);
      if ok and k = 'page:/pl/shop' then ok := a.content like '%/shop/%'; end if;
    end if;
    o := o || jsonb_build_object('k', k, 'ok', ok, 'note', case when ok then '' else left(coalesce(a.error_msg, case when a.timed_out then 'timeout' end, a.status_code::text, 'no answer'), 160) end);
  end loop;
  -- The bag: a real hold on a real piece, taken back at once.
  select p.id into pr from public.products p where p.status::text = 'available' and not exists (select 1 from public.cart_holds h where h.product_id = p.id and h.until > now()) limit 1;
  if pr is null then o := o || jsonb_build_object('k', 'bag', 'ok', true, 'note', 'no piece');
  else
    begin
      s := public.cart_hold(pr, 'hov-morning-check');
      ok := coalesce((s ->> 'ok')::boolean, false) or s ->> 'error' = 'off';
      raise exception 'hov_back';
    exception when others then if sqlerrm <> 'hov_back' then ok := false; note := left(sqlerrm, 160); end if;
    end;
    o := o || jsonb_build_object('k', 'bag', 'ok', ok, 'note', coalesce(note, ''));
  end if;
  select count(*) into w from public.products where status::text = 'available' and coalesce(price, 0) <= 0;
  o := o || jsonb_build_object('k', 'prices', 'ok', w = 0, 'note', case when w = 0 then '' else w::text end);
  select count(*) filter (where status = 'error') into w from public.email_log where created_at > now() - interval '1 day';
  o := o || jsonb_build_object('k', 'mail', 'ok', w = 0 and exists (select 1 from vault.secrets where name = 'resend_api_key'), 'note', case when w = 0 then '' else w::text end);
  select value into s from public.site_settings where key = 'payment';
  ok := not coalesce((select (value #>> '{}')::boolean from public.site_settings where key = 'shop_enabled'), true) or length(coalesce(s ->> 'iban', '')) > 10 or length(coalesce(s ->> 'blik_phone', s ->> 'blik', '')) > 6;
  o := o || jsonb_build_object('k', 'pay', 'ok', ok, 'note', '');
  select count(*) into w from public.client_errors where at > now() - interval '1 day';
  o := o || jsonb_build_object('k', 'errors', 'ok', w < 40, 'note', w::text);
  select count(distinct j.jobname) into w from cron.job j join cron.job_run_details d on d.jobid = j.jobid where d.status = 'failed' and d.start_time > now() - interval '1 day';
  o := o || jsonb_build_object('k', 'jobs', 'ok', w = 0, 'note', case when w = 0 then '' else w::text end);
  select count(*) into n_bad from jsonb_array_elements(o) x where not (x ->> 'ok')::boolean;
  update public.site_checks x set done_at = now(), bad = n_bad, results = o, reqs = '{}' where x.id = c.id;
  if n_bad > 0 and auth.uid() is null then perform public.admin_event('site_check', n_bad || ' · ' || (select string_agg(x ->> 'k', ', ') from jsonb_array_elements(o) x where not (x ->> 'ok')::boolean), '/admin/today?tab=morning'); end if;
  return jsonb_build_object('bad', n_bad, 'results', o);
end $f$;
create or replace function public.site_check_night(p_step integer) returns void language plpgsql security definer set search_path to '' as $f$
begin
  if not public.feature_on('morningCheck') then return; end if;
  if p_step = 1 then perform public.site_check_start(); else perform public.site_check_finish(); end if;
end $f$;
revoke all on function public.site_check_start(), public.site_check_finish(), public.site_check_night(integer) from public, anon, authenticated;
grant execute on function public.site_check_start(), public.site_check_finish() to authenticated;

-- 9 · Suppliers (C49): only administrators ──────────────────────────────────
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(), name text not null, kind text not null default 'other', city text, country text, address text, contact text, phone text, email text, web text, notes text,
  rating smallint check (rating between 1 and 5), tags text[] not null default '{}', last_visit date, next_visit date, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists public.piece_sources (
  product_id uuid primary key references public.products(id) on delete cascade, supplier_id uuid references public.suppliers(id) on delete set null, cost numeric(10,2), currency text not null default 'PLN', bought_on date, note text, updated_at timestamptz not null default now());
create index if not exists piece_sources_supplier on public.piece_sources (supplier_id);
alter table public.suppliers enable row level security;
alter table public.piece_sources enable row level security;
drop policy if exists "suppliers: admin" on public.suppliers;
create policy "suppliers: admin" on public.suppliers for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "piece sources: admin" on public.piece_sources;
create policy "piece sources: admin" on public.piece_sources for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- 10 · Answers that learn (C50) ─────────────────────────────────────────────
create table if not exists public.reply_memory (
  id uuid primary key default gen_random_uuid(), question text not null default '', answer text not null, locale text not null default 'pl', source text not null default '', uses integer not null default 1,
  keep boolean not null default false, created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(), used_at timestamptz not null default now());
create index if not exists reply_memory_by on public.reply_memory (created_by);
alter table public.reply_memory enable row level security;
drop policy if exists "reply memory: staff" on public.reply_memory;
create policy "reply memory: staff" on public.reply_memory for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));

-- 11 · Joining two accounts takes the new things along ──────────────────────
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
    ('profiles', 'referred_by', ''), ('customer_notes', 'user_id', ''), ('team_reminders', 'customer_id', ''),
    ('piece_questions', 'user_id', 'requests'), ('reader_letters', 'user_id', 'requests'), ('contact_messages', 'user_id', '')
$f$;
revoke all on function public.account_join_tables() from public, anon, authenticated;

-- 12 · Clock ────────────────────────────────────────────────────────────────
do $$ declare j text; begin
  foreach j in array array['hov-monday', 'hov-pause', 'hov-check-a', 'hov-check-b'] loop begin perform cron.unschedule(j); exception when others then null; end; end loop;
end $$;
select cron.schedule('hov-monday', '*/10 5-13 * * 1', 'select public.monday_tick()');
select cron.schedule('hov-pause', '9 23 * * *', 'select public.pause_tick()');
select cron.schedule('hov-check-a', '10 4 * * *', 'select public.site_check_night(1)');
select cron.schedule('hov-check-b', '14 4 * * *', 'select public.site_check_night(2)');
