-- House of Venus · 24/12/2026 · notifications on the phone, also with the site closed (N45 «card of the day with a notification»)
-- 1) push_keys = the key pair of the house (the function hov-push makes it by itself; nobody can read it from the site);
-- 2) push_devices = the phones and computers a member has switched on (each sees only her own);
-- 3) every new line of the bell goes to those devices: the reminders always, the rest only where she asked for everything;
-- 4) the reminder of the card opens the card of the day in the HOV APP; the texts can be changed in Admin › Notifications.
-- Safe to run twice. Nothing that exists is deleted.

create table if not exists public.push_keys (
  id smallint primary key default 1 check (id = 1),
  public_key text not null,
  private_jwk jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.push_keys enable row level security;
revoke all on public.push_keys from public, anon, authenticated;
grant select, insert on public.push_keys to service_role;
comment on table public.push_keys is 'Key pair of the phone notifications, made by the edge function hov-push. Never delete it: every device would have to be switched on again.';

create table if not exists public.push_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 1200),
  p256dh text not null check (char_length(p256dh) between 80 and 100),
  auth text not null check (char_length(auth) between 20 and 30),
  name text not null default '' check (char_length(name) <= 60),
  locale text not null default 'pl' check (locale in ('pl','en','it')),
  everything boolean not null default false,
  fails smallint not null default 0,
  last_ok timestamptz,
  tested_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists push_devices_user on public.push_devices (user_id);
alter table public.push_devices enable row level security;
drop policy if exists "push: own read" on public.push_devices;
create policy "push: own read" on public.push_devices for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "push: own change" on public.push_devices;
create policy "push: own change" on public.push_devices for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "push: own delete" on public.push_devices;
create policy "push: own delete" on public.push_devices for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.push_devices from public, anon, authenticated;
grant select, delete on public.push_devices to authenticated;
grant update (everything, name) on public.push_devices to authenticated;
grant all on public.push_devices to service_role;

/** Switches a device on for whoever is signed in (the same phone with another account changes owner). Ten devices at most: the oldest goes. */
create or replace function public.push_on(p_endpoint text, p_p256dh text, p_auth text, p_name text default '', p_locale text default 'pl', p_everything boolean default null)
returns uuid language plpgsql security definer set search_path to '' as $$
declare u uuid := auth.uid(); v uuid;
begin
  if u is null then raise exception 'auth'; end if;
  if p_endpoint !~ '^https://([a-z0-9-]+\.)*(fcm\.googleapis\.com|google\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)/' then raise exception 'bad_endpoint'; end if;
  insert into public.push_devices as d (user_id, endpoint, p256dh, auth, name, locale, everything)
  values (u, p_endpoint, p_p256dh, p_auth, left(coalesce(p_name, ''), 60), case when p_locale in ('pl','en','it') then p_locale else 'pl' end, coalesce(p_everything, false))
  on conflict (endpoint) do update set
    everything = case when d.user_id = excluded.user_id then coalesce(p_everything, d.everything) else excluded.everything end,
    user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, name = excluded.name, locale = excluded.locale, fails = 0
  returning d.id into v;
  delete from public.push_devices where user_id = u and id in (select id from public.push_devices where user_id = u order by coalesce(last_ok, created_at) desc, created_at desc offset 10) and id <> v;
  return v;
end $$;
revoke all on function public.push_on(text, text, text, text, text, boolean) from public, anon;
grant execute on function public.push_on(text, text, text, text, text, boolean) to authenticated;

/** For Admin › Notifications: how many phones and members have it on (numbers only, never names or addresses). */
create or replace function public.push_stats() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.is_staff() then raise exception 'forbidden'; end if;
  return (select jsonb_build_object('devices', count(*), 'members', count(distinct user_id), 'everything', count(*) filter (where everything), 'failing', count(*) filter (where fails > 0)) from public.push_devices)
    || jsonb_build_object('cards', (select count(*) from public.member_reminders where kind = 'card' and is_on));
end $$;
revoke all on function public.push_stats() from public, anon;
grant execute on function public.push_stats() to authenticated;

/** A new line in the bell → the phones of that member. A problem here never stops the line itself. */
create or replace function public.push_send() returns trigger language plpgsql security definer set search_path to '' as $$
declare v_key text; v_ids bigint[];
begin
  if coalesce(((select value from public.site_settings where key = 'features') ->> 'phonePush')::boolean, true) = false then return null; end if;
  select array_agg(x.id) into v_ids from (
    select f.id from fresh f where exists (select 1 from public.push_devices d where d.user_id = f.user_id and (d.everything or f.kind = 'reminder')) order by f.id limit 500) x;
  if v_ids is null then return null; end if;
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'hov_mail_key';
  if v_key is null then return null; end if;
  perform net.http_post(
    url := 'https://kwtphyuywrnlxulanqsd.supabase.co/functions/v1/hov-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hov-key', v_key),
    body := jsonb_build_object('op', 'send', 'ids', to_jsonb(v_ids)),
    timeout_milliseconds := 20000);
  return null;
exception when others then
  raise warning 'push_send failed: %', sqlerrm;
  return null;
end $$;
revoke all on function public.push_send() from public, anon, authenticated;
drop trigger if exists push_send on public.notifications;
create trigger push_send after insert on public.notifications referencing new table as fresh for each statement execute function public.push_send();

-- The reminders: `opts` = {"show": true} the notification already shows the card; {"born": "YYYY-MM-DD"} only when the account has no date of birth.
alter table public.member_reminders add column if not exists opts jsonb not null default '{}'::jsonb;
alter table public.member_reminders drop constraint if exists member_reminders_opts_ok;
alter table public.member_reminders add constraint member_reminders_opts_ok check (jsonb_typeof(opts) = 'object' and length(opts::text) <= 200);

/** The text of a reminder: the one written in Admin › Notifications, else the text of the house. */
create or replace function public.reminder_text(p_kind text) returns jsonb language sql stable security definer set search_path to '' as $$
  select (case p_kind
      when 'card' then jsonb_build_object('pl', 'Twoja karta dnia czeka', 'en', 'Your card of the day is waiting', 'it', 'La tua carta del giorno ti aspetta')
      when 'outfit' then jsonb_build_object('pl', 'Co dziś założysz?', 'en', 'What will you wear today?', 'it', 'Che cosa ti metti oggi?')
      when 'venus' then jsonb_build_object('pl', 'Gdzie jest dziś Wenus', 'en', 'Where Venus is today', 'it', 'Dov''è Venere oggi')
      when 'diary' then jsonb_build_object('pl', 'Dwie linijki do dziennika', 'en', 'Two lines for your diary', 'it', 'Due righe per il tuo diario')
      when 'care' then jsonb_build_object('pl', 'Chwila dla Twoich ubrań', 'en', 'A moment for your clothes', 'it', 'Un momento per i tuoi vestiti')
      else jsonb_build_object('pl', 'Przypomnienie', 'en', 'Reminder', 'it', 'Promemoria') end)
    || coalesce((select jsonb_object_agg(e.key, left(btrim(e.value), 120)) from jsonb_each_text(coalesce((select s.value -> p_kind from public.site_settings s where s.key = 'reminder_texts' and jsonb_typeof(s.value -> p_kind) = 'object'), '{}'::jsonb)) e
      where e.key in ('pl', 'en', 'it') and btrim(e.value) <> ''), '{}'::jsonb)
$$;
revoke all on function public.reminder_text(text) from public, anon, authenticated;

create or replace function public.run_member_reminders() returns integer language plpgsql security definer set search_path to '' as $$
declare r record; n integer := 0; t jsonb; b jsonb; h text;
begin
  for r in
    select m.*, now() at time zone m.tz as here from public.member_reminders m
    where m.is_on and extract(isodow from now() at time zone m.tz)::smallint = any (m.days)
      and (now() at time zone m.tz) >= (now() at time zone m.tz)::date + m.at_time
      and (now() at time zone m.tz) < (now() at time zone m.tz)::date + m.at_time + interval '45 minutes'
      and m.last_day is distinct from (now() at time zone m.tz)::date
    limit 2000 for update of m skip locked
  loop
    b := '{}'::jsonb; t := public.reminder_text(r.kind);
    h := case r.kind when 'card' then case when r.opts ->> 'show' = 'true' then '/hovapp?card=open' else '/hovapp?card=1' end
      when 'outfit' then '/account/closet' when 'diary' then '/hovapp/diary' when 'care' then '/account/closet?tab=care' else '/today' end;
    if r.kind = 'own' and r.label <> '' then t := jsonb_build_object('pl', r.label, 'en', r.label, 'it', r.label);
    elsif r.label <> '' then b := jsonb_build_object('pl', r.label, 'en', r.label, 'it', r.label); end if;
    perform public.notify(r.user_id, 'reminder', t, b, h, case when r.kind = 'card' then 'card' else 'moon' end);
    update public.member_reminders set last_day = r.here::date where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.run_member_reminders() from public, anon, authenticated;
