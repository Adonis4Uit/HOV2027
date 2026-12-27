-- House of Venus · N95 · 27/12/2026
-- 1. Whoever reads at the live table is seen with her own profile picture when the card of the team has no photo.
-- 2. Notices for the team on Telegram: the link between a person and her chat (made with a one-time code), and the call to the function hov-telegram.
-- 3. The brand is called «House of Venus» in the notices of the team.
-- Safe to run twice.

-- 1 ─────────────────────────────────────────────────────────────────────────
alter table public.staff_cards add column if not exists face text;
create or replace function public.staff_face() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  new.face := (select left(u.raw_user_meta_data ->> 'avatar', 500) from auth.users u where u.id = new.user_id);
  return new;
exception when others then return new; -- a picture must never stop a card from being saved
end $f$;
revoke all on function public.staff_face() from public, anon, authenticated;
drop trigger if exists staff_face on public.staff_cards;
create trigger staff_face before insert or update on public.staff_cards for each row execute function public.staff_face();
update public.staff_cards set sort = sort where true;

create or replace function public.live_view(t public.live_tables, p_side text, p_after bigint default 0)
returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object('id', t.id, 'code', t.code, 'kind', t.kind, 'status', t.status, 'room', t.room, 'side', p_side, 'lang', t.lang, 'state', t.state, 'at', t.at,
    'created', t.created_at, 'opened', t.opened_at, 'closed', t.closed_at, 'reading', t.reading_id, 'guest_in', coalesce((t.state ->> 'guest_in')::boolean, false),
    'own', p_side = 'reader' and t.host = auth.uid(), 'note', case when p_side = 'reader' then t.note end, 'now', now(),
    'reader', (select jsonb_build_object('name', coalesce(nullif(s.name, ''), 'House of Venus'), 'photo', coalesce(nullif(s.photo, ''), (select left(u.raw_user_meta_data ->> 'avatar', 500) from auth.users u where u.id = t.reader)), 'titles', s.titles, 'bio', s.bio) from (select 1) x left join public.staff_cards s on s.user_id = t.reader where t.reader is not null),
    'lines', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'side', l.side, 'card', l.card, 'body', l.body, 'at', l.at, 'edited', l.edited_at is not null, 'round', l.round, 'mark', l.mark, 'tr', l.tr,
        'by', case when l.side = 'reader' then (select nullif(s.name, '') from public.staff_cards s where s.user_id = coalesce(l.author, t.reader)) end) order by l.id)
      from public.live_lines l where l.table_id = t.id and (l.id > p_after or l.edited_at > now() - interval '30 seconds')), '[]'::jsonb));
$f$;

-- 2 ─────────────────────────────────────────────────────────────────────────
create table if not exists public.staff_telegram (
  user_id uuid primary key references auth.users (id) on delete cascade, chat bigint not null, name text not null default '', lang text not null default 'pl', active boolean not null default true, linked_at timestamptz not null default now());
create table if not exists public.telegram_codes (
  code text primary key, user_id uuid not null references auth.users (id) on delete cascade, lang text not null default 'pl', until timestamptz not null);
create index if not exists telegram_codes_user on public.telegram_codes (user_id);
alter table public.staff_telegram enable row level security;
alter table public.telegram_codes enable row level security;
-- Nobody reads them from the browser: only the functions below and hov-telegram.
revoke all on public.staff_telegram, public.telegram_codes from anon, authenticated;
grant select, insert, update, delete on public.staff_telegram, public.telegram_codes to service_role;

create or replace function public.tg_team() returns boolean language sql stable security definer set search_path to '' as $f$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and not coalesce(p.blocked, false) and (p.role <> 'customer' or coalesce(cardinality(p.desks), 0) > 0));
$f$;
create or replace function public.tg_me() returns jsonb language sql stable security definer set search_path to '' as $f$
  select coalesce((select jsonb_build_object('linked', true, 'name', s.name, 'active', s.active, 'at', s.linked_at) from public.staff_telegram s where s.user_id = auth.uid()), jsonb_build_object('linked', false));
$f$;
-- A code that works once, for a quarter of an hour.
create or replace function public.tg_code(p_lang text default 'pl') returns text language plpgsql security definer set search_path to '' as $f$
declare v_code text := replace(gen_random_uuid()::text, '-', '');
begin
  if not public.tg_team() then raise exception 'forbidden'; end if;
  delete from public.telegram_codes where user_id = auth.uid() or until < now();
  insert into public.telegram_codes (code, user_id, lang, until) values (v_code, auth.uid(), case when p_lang in ('pl', 'en', 'it') then p_lang else 'pl' end, now() + interval '15 minutes');
  return v_code;
end $f$;
-- true / false = pause; null = forget the chat.
create or replace function public.tg_set(p_on boolean) returns jsonb language plpgsql security definer set search_path to '' as $f$
begin
  if auth.uid() is null then raise exception 'forbidden'; end if;
  if p_on is null then delete from public.staff_telegram where user_id = auth.uid(); else update public.staff_telegram set active = p_on where user_id = auth.uid(); end if;
  return public.tg_me();
end $f$;
revoke all on function public.tg_team(), public.tg_me(), public.tg_code(text), public.tg_set(boolean) from public, anon;
grant execute on function public.tg_me(), public.tg_code(text), public.tg_set(boolean) to authenticated;
revoke all on function public.tg_team() from authenticated;

create or replace function public.telegram_send() returns trigger language plpgsql security definer set search_path to '' as $f$
declare v_key text; v_ids bigint[];
begin
  select array_agg(x.id) into v_ids from (
    select f.id from fresh f where f.kind = 'staff' and exists (select 1 from public.staff_telegram s where s.user_id = f.user_id and s.active) order by f.id limit 200) x;
  if v_ids is null then return null; end if;
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'hov_mail_key';
  if v_key is null then return null; end if;
  perform net.http_post(
    url := 'https://kwtphyuywrnlxulanqsd.supabase.co/functions/v1/hov-telegram',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hov-key', v_key),
    body := jsonb_build_object('op', 'send', 'ids', to_jsonb(v_ids)),
    timeout_milliseconds := 20000);
  return null;
exception when others then
  raise warning 'telegram_send failed: %', sqlerrm;
  return null;
end $f$;
revoke all on function public.telegram_send() from public, anon, authenticated;
drop trigger if exists telegram_send on public.notifications;
create trigger telegram_send after insert on public.notifications referencing new table as fresh for each statement execute function public.telegram_send();

-- 3 ─────────────────────────────────────────────────────────────────────────
create or replace function public.staff_push() returns trigger language plpgsql security definer set search_path to '' as $f$
declare t jsonb;
begin
  if not public.feature_on('staffPush') or new.kind = 'live' then return new; end if;
  t := case new.kind
    when 'order' then '{"pl":"Nowe zamówienie","en":"New order","it":"Nuovo ordine"}'
    when 'reading' then '{"pl":"Zamówiony odczyt","en":"Reading ordered","it":"Lettura ordinata"}'
    when 'app_order' then '{"pl":"Zakup w HOV APP","en":"Purchase in the HOV APP","it":"Acquisto nella HOV APP"}'
    when 'request' then '{"pl":"Prośba do House of Venus","en":"Request to House of Venus","it":"Richiesta a House of Venus"}'
    when 'question' then '{"pl":"Pytanie do pomocy","en":"Question for the help centre","it":"Domanda al centro assistenza"}'
    when 'review' then '{"pl":"Nowa opinia","en":"New review","it":"Nuova recensione"}'
    when 'report' then '{"pl":"Zgłoszenie w Salonie","en":"Report in the Salon","it":"Segnalazione nel Salotto"}'
    when 'privacy' then '{"pl":"Prośba o dane osobowe","en":"Privacy request","it":"Richiesta sui dati personali"}'
    when 'withdrawal' then '{"pl":"Odstąpienie od umowy","en":"Withdrawal from the contract","it":"Recesso dal contratto"}'
    when 'member' then '{"pl":"Nowa klientka","en":"New member","it":"Nuova cliente"}'
    when 'subscriber' then '{"pl":"Nowy zapis do newslettera","en":"New newsletter subscriber","it":"Nuova iscrizione alla newsletter"}'
    else '{"pl":"House of Venus","en":"House of Venus","it":"House of Venus"}' end::jsonb;
  insert into public.notifications (user_id, kind, title, body, href, icon)
    select p.user_id, 'staff', t, jsonb_build_object('pl', new.label, 'en', new.label, 'it', new.label), new.href, 'bell'
      from public.admin_prefs p join public.profiles f on f.id = p.user_id and f.role <> 'customer' and not coalesce(f.blocked, false)
     where new.kind = any (p.push);
  return new;
exception when others then
  return new; -- a notice must never block the site
end $f$;
revoke all on function public.staff_push() from public, anon, authenticated;

notify pgrst, 'reload schema';
select 'OK: database aggiornato' as risultato;
