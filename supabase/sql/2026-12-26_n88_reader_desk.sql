-- N88 (26/12/2026): ranking of the cards (E11), two versions (E12), good examples (E13), readings as gifts (E16), voice (E21), draft and publish (E23).

-- E11: which cards come out, are saved, lead to a piece or to a report. Only counts, no person.
create table if not exists public.card_stats (
  day date not null default current_date,
  kind text not null check (kind in ('out', 'saved', 'piece', 'report')),
  room text not null check (room in ('classic', 'couture', 'day')),
  card smallint not null check (card between 1 and 78),
  n integer not null default 0,
  primary key (day, kind, room, card)
);
alter table public.card_stats enable row level security;
drop policy if exists "card stats: staff read" on public.card_stats;
create policy "card stats: staff read" on public.card_stats for select using ((select public.is_staff()));
revoke insert, update, delete on public.card_stats from anon, authenticated;

create or replace function public.card_hits(p_kind text, p_room text, p_cards smallint[])
returns void language plpgsql security definer set search_path to '' as $$
begin
  if p_kind not in ('out', 'saved', 'piece', 'report') or p_room not in ('classic', 'couture', 'day') or coalesce(cardinality(p_cards), 0) not between 1 and 14 then return; end if;
  insert into public.card_stats as s (kind, room, card, n)
  select p_kind, p_room, c, 1 from (select distinct unnest(p_cards) c) x where c between 1 and 78
  on conflict (day, kind, room, card) do update set n = s.n + 1;
end $$;
revoke all on function public.card_hits(text, text, smallint[]) from public;
grant execute on function public.card_hits(text, text, smallint[]) to anon, authenticated;

create or replace function public.card_rank(p_days integer default 30) returns table (kind text, room text, card smallint, n bigint)
language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.is_staff() then raise exception 'not_allowed'; end if;
  return query select s.kind, s.room, s.card, sum(s.n) from public.card_stats s where s.day > current_date - least(greatest(p_days, 1), 3650) group by 1, 2, 3;
end $$;
revoke all on function public.card_rank(integer) from public, anon;
grant execute on function public.card_rank(integer) to authenticated;

-- E16 + E21: a reading given as a gift, a reading on the cards, a voice message.
alter table public.readings add column if not exists gifted_by uuid references public.profiles(id) on delete set null;
alter table public.readings add column if not exists voice_path text;
alter table public.readings add column if not exists voice_secs integer;
alter table public.readings drop constraint if exists readings_kind_check;
alter table public.readings add constraint readings_kind_check check (kind in ('matrix', 'astral', 'numerology', 'complete', 'tarot'));

-- One client (p_user) or everybody of a group (p_group, the same groups as the Letters, at most 500 accounts). The text in up to three languages: each one gets her own.
-- With a group the e-mail goes only to who asked for the Letters; the others find the notice in the account.
create or replace function public.gift_reading(p_user uuid, p_group text, p_kind text, p_body jsonb, p_note jsonb default '{}')
returns integer language plpgsql security definer set search_path to '' as $$
declare x record; v_lang text; v_body text; v_n integer := 0;
begin
  if not (public.is_admin() or public.has_role(array['astrologer'::public.app_role]) or public.has_scope('readings')) then raise exception 'not_allowed'; end if;
  if (p_user is null) = (coalesce(p_group, '') = '') then raise exception 'who'; end if;
  if (select count(*) from jsonb_each_text(coalesce(p_body, '{}')) b where b.key in ('pl', 'en', 'it') and length(trim(b.value)) between 20 and 60000) = 0 then raise exception 'text'; end if;
  for x in
    select p.id, p.full_name, p.birth_date, p.birth_time, p.birth_city_id, p.birth_city_name, coalesce(p.locale, 'pl') as locale, true as mail from public.profiles p where p_user is not null and p.id = p_user and not coalesce(p.blocked, false)
    union all
    select p.id, p.full_name, p.birth_date, p.birth_time, p.birth_city_id, p.birth_city_name, coalesce(p.locale, 'pl'), g.letter from public.group_people(p_group) g join public.profiles p on p.id = g.user_id where p_user is null
    limit 500
  loop
    v_lang := case when length(trim(coalesce(p_body ->> x.locale, ''))) >= 20 then x.locale else (select b.key from jsonb_each_text(p_body) b where b.key in ('pl', 'en', 'it') and length(trim(b.value)) >= 20 order by array_position(array['pl', 'en', 'it'], b.key) limit 1) end;
    v_body := left(p_body ->> v_lang, 60000);
    perform set_config('hov.no_mail', case when x.mail then '' else '1' end, true);
    insert into public.readings (user_id, kind, status, currency, price, subject, astrologer_note, body, body_at, written_by, gifted_by)
    values (x.id, p_kind, 'paid', 'PLN', 0, jsonb_strip_nulls(jsonb_build_object('name', x.full_name, 'date', x.birth_date::text, 'time', left(x.birth_time::text, 5), 'cityId', x.birth_city_id::text, 'city', x.birth_city_name, 'lang', v_lang)),
      nullif(left(trim(coalesce(p_note ->> v_lang, '')), 2000), ''), v_body, now(), auth.uid(), auth.uid());
    perform public.notify(x.id, 'reading', jsonb_build_object('pl', 'Masz czytanie w prezencie', 'en', 'A reading for you, as a gift', 'it', 'Una lettura in regalo per te'),
      jsonb_build_object('pl', 'Czeka na Twoim koncie.', 'en', 'It is waiting in your account.', 'it', 'Ti aspetta nel tuo account.'), '/account/readings', 'gift');
    v_n := v_n + 1;
  end loop;
  perform set_config('hov.no_mail', '', true);
  return v_n;
end $$;
revoke all on function public.gift_reading(uuid, text, text, jsonb, jsonb) from public, anon;
grant execute on function public.gift_reading(uuid, text, text, jsonb, jsonb) to authenticated;

-- A gift is made by the team: no notice «a new reading was ordered» for the admins.
drop trigger if exists admin_event_readings on public.readings;
create trigger admin_event_readings after insert on public.readings for each row when (new.gifted_by is null) execute function public.admin_event_trigger();

-- A gift sends only «your reading is ready», never «we received your order».
create or replace function public.mail_on_reading() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if coalesce(current_setting('hov.no_mail', true), '') = '1' then return new; end if;
  if tg_op = 'INSERT' then
    perform public.mail_event(case when new.gifted_by is not null then 'reading_ready' else 'reading_received' end, new.id::text);
  elsif new.status is distinct from old.status and new.status = 'paid' then
    perform public.mail_event('reading_ready', new.id::text);
  end if;
  return new;
end; $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reading-voice', 'reading-voice', false, 15728640, array['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/x-m4a', 'audio/mpeg', 'audio/aac', 'audio/wav'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "reading voice: writers" on storage.objects;
create policy "reading voice: writers" on storage.objects for all
  using (bucket_id = 'reading-voice' and ((select public.has_role(array['astrologer'::public.app_role])) or (select public.is_admin()) or (select public.has_scope('readings'))))
  with check (bucket_id = 'reading-voice' and ((select public.has_role(array['astrologer'::public.app_role])) or (select public.is_admin()) or (select public.has_scope('readings'))));
drop policy if exists "reading voice: the client listens" on storage.objects;
create policy "reading voice: the client listens" on storage.objects for select
  using (bucket_id = 'reading-voice' and exists (select 1 from public.readings r where r.voice_path = storage.objects.name and r.user_id = (select auth.uid()) and r.status = 'paid'));

-- E20: ready phrases of each person of the team. E29: my favourites on top of the menu.
alter table public.admin_prefs add column if not exists phrases jsonb;
alter table public.admin_prefs add column if not exists favs jsonb;

-- E12: which version of the instruction wrote a reading, and the stars of the reader.
alter table public.app_deep_readings add column if not exists variant text;
alter table public.app_deep_readings add column if not exists stars smallint check (stars between 1 and 5);
create or replace function public.deep_stars(p_id uuid, p_stars integer) returns void language sql security definer set search_path to '' as $$
  update public.app_deep_readings set stars = p_stars::smallint where id = p_id and user_id = (select auth.uid()) and p_stars between 1 and 5;
$$;
revoke all on function public.deep_stars(uuid, integer) from public, anon;
grant execute on function public.deep_stars(uuid, integer) to authenticated;
-- Only totals for the panel: nobody reads the readings of the members.
create or replace function public.deep_versions(p_days integer default 90) returns table (kind text, variant text, n bigint, rated bigint, stars numeric)
language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.is_staff() then raise exception 'not_allowed'; end if;
  return query select r.kind, coalesce(r.variant, 'a'), count(*), count(r.stars), round(avg(r.stars), 2) from public.app_deep_readings r
    where r.created_at > now() - make_interval(days => least(greatest(p_days, 1), 730)) group by 1, 2 order by 1, 2;
end $$;
revoke all on function public.deep_versions(integer) from public, anon;
grant execute on function public.deep_versions(integer) to authenticated;

-- E13: good readings the models take as an example of style.
create table if not exists public.ai_examples (
  id uuid primary key default gen_random_uuid(),
  kind text not null, lang text not null check (lang in ('pl', 'en', 'it')),
  title text, body text not null check (length(body) between 40 and 12000),
  on_air boolean not null default true, created_by uuid references public.profiles(id) on delete set null, created_at timestamptz not null default now()
);
alter table public.ai_examples enable row level security;
drop policy if exists "ai examples: admin" on public.ai_examples;
create policy "ai examples: admin" on public.ai_examples for all using ((select public.is_admin())) with check ((select public.is_admin()));

-- E23: draft and publish.
create table if not exists public.site_drafts (
  what text not null check (what in ('text', 'setting', 'media')),
  key text not null check (length(key) <= 200),
  lang text not null default '',
  value jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (what, key, lang)
);
alter table public.site_drafts enable row level security;
drop policy if exists "drafts: admin" on public.site_drafts;
create policy "drafts: admin" on public.site_drafts for all using ((select public.is_admin())) with check ((select public.is_admin()));

-- Everything at once, or nothing: a text or a picture with no value goes back to the original.
create or replace function public.publish_drafts() returns integer language plpgsql security invoker set search_path to '' as $$
declare v_n integer;
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  insert into public.site_messages (locale, key, value, updated_at) select d.lang, d.key, d.value #>> '{}', now() from public.site_drafts d where d.what = 'text' and coalesce(d.value #>> '{}', '') <> ''
    on conflict (locale, key) do update set value = excluded.value, updated_at = now();
  delete from public.site_messages m using public.site_drafts d where d.what = 'text' and coalesce(d.value #>> '{}', '') = '' and m.key = d.key and m.locale = d.lang;
  insert into public.site_settings (key, value) select d.key, d.value from public.site_drafts d where d.what = 'setting' and d.value is not null
    on conflict (key) do update set value = excluded.value;
  insert into public.site_media (key, url, updated_at) select d.key, d.value #>> '{}', now() from public.site_drafts d where d.what = 'media' and coalesce(d.value #>> '{}', '') <> ''
    on conflict (key) do update set url = excluded.url, updated_at = now();
  delete from public.site_media m using public.site_drafts d where d.what = 'media' and coalesce(d.value #>> '{}', '') = '' and m.key = d.key;
  -- As when a picture is changed directly: the own pictures have to be switched on to be seen.
  if exists (select 1 from public.site_drafts d where d.what = 'media' and coalesce(d.value #>> '{}', '') <> '') then
    update public.site_settings set value = value || '{"custom": true}'::jsonb where key = 'media_defaults' and value ->> 'custom' = 'false';
  end if;
  delete from public.site_drafts where true;
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.publish_drafts() from public, anon;
grant execute on function public.publish_drafts() to authenticated;

-- The morning check: a job that failed once and then went well is no longer reported.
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
  -- Only what is still broken: the last run failed, or three or more did in a day. One lost turn, made good at the next, is not a problem.
  select count(*) into w from cron.job j where (select d.status from cron.job_run_details d where d.jobid = j.jobid and d.status in ('succeeded', 'failed') order by d.runid desc limit 1) = 'failed'
    or (select count(*) from cron.job_run_details d where d.jobid = j.jobid and d.status = 'failed' and d.start_time > now() - interval '1 day') >= 3;
  o := o || jsonb_build_object('k', 'jobs', 'ok', w = 0, 'note', case when w = 0 then '' else w::text end);
  select count(*) into n_bad from jsonb_array_elements(o) x where not (x ->> 'ok')::boolean;
  update public.site_checks x set done_at = now(), bad = n_bad, results = o, reqs = '{}' where x.id = c.id;
  if n_bad > 0 and auth.uid() is null then perform public.admin_event('site_check', n_bad || ' · ' || (select string_agg(x ->> 'k', ', ') from jsonb_array_elements(o) x where not (x ->> 'ok')::boolean), '/admin/today?tab=morning'); end if;
  return jsonb_build_object('bad', n_bad, 'results', o);
end $f$;
revoke all on function public.site_check_finish() from public, anon;
grant execute on function public.site_check_finish() to authenticated;
