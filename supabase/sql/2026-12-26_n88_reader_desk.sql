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

create or replace function public.gift_reading(p_user uuid, p_kind text, p_subject jsonb, p_body text, p_note text)
returns bigint language plpgsql security definer set search_path to '' as $$
declare v_num bigint;
begin
  if not (public.is_admin() or public.has_role(array['astrologer'::public.app_role]) or public.has_scope('readings')) then raise exception 'not_allowed'; end if;
  if p_user is null or length(coalesce(p_body, '')) not between 20 and 60000 then raise exception 'bad_reading'; end if;
  insert into public.readings (user_id, kind, status, currency, price, subject, astrologer_note, body, body_at, written_by, gifted_by)
  values (p_user, p_kind, 'paid', 'PLN', 0, coalesce(p_subject, '{}'), nullif(left(trim(coalesce(p_note, '')), 2000), ''), p_body, now(), auth.uid(), auth.uid())
  returning number into v_num;
  perform public.notify(p_user, 'reading', jsonb_build_object('pl', 'Masz czytanie w prezencie', 'en', 'A reading for you, as a gift', 'it', 'Una lettura in regalo per te'),
    jsonb_build_object('pl', 'Czeka na Twoim koncie.', 'en', 'It is waiting in your account.', 'it', 'Ti aspetta nel tuo account.'), '/account/readings', 'gift');
  return v_num;
end $$;
revoke all on function public.gift_reading(uuid, text, jsonb, text, text) from public, anon;
grant execute on function public.gift_reading(uuid, text, jsonb, text, text) to authenticated;

-- A gift sends only «your reading is ready», never «we received your order».
create or replace function public.mail_on_reading() returns trigger language plpgsql security definer set search_path to '' as $$
begin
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
