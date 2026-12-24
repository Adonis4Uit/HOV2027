-- Approved by the owner on 24/12/2026 02:30. Only additions: nothing that exists is deleted or changed in its data.
-- 33 + 47: live reading and printed report as requests to the house.
alter table public.house_requests drop constraint house_requests_kind_check;
alter table public.house_requests add constraint house_requests_kind_check check (kind = any (array['hunt','tradein','offer','live','print']));

create or replace function public.notify_request() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.kind in ('live', 'print') and (new.reply is distinct from old.reply or new.status is distinct from old.status) then
    perform public.notify(new.user_id, 'request',
      case when new.kind = 'live' then jsonb_build_object('pl', 'Odpowiedź w sprawie czytania na żywo', 'en', 'An answer about your live reading', 'it', 'Risposta sulla tua lettura dal vivo')
        else jsonb_build_object('pl', 'Odpowiedź w sprawie drukowanego raportu', 'en', 'An answer about your printed report', 'it', 'Risposta sul tuo report stampato') end,
      jsonb_build_object('pl', left(coalesce(new.reply, ''), 200), 'en', left(coalesce(new.reply, ''), 200), 'it', left(coalesce(new.reply, ''), 200)), case when new.kind = 'live' then '/live' else '/account/reports' end, 'reading');
  end if;
  return new;
end $$;
create trigger notify_request after update of status, reply on public.house_requests for each row execute function public.notify_request();

-- 37 + 41: the member's own wardrobe (small picture kept in the row, seen only by its owner).
create table public.closet_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  kind text not null check (kind in ('top','bottom','dress','outer','shoes','bag','accessory')),
  colors text[] not null default '{}' check (coalesce(array_length(colors, 1), 0) <= 3),
  fabric text check (char_length(fabric) <= 40),
  seasons text[] not null default '{}' check (seasons <@ array['spring','summer','autumn','winter']),
  occasions text[] not null default '{}' check (coalesce(array_length(occasions, 1), 0) <= 8),
  venus text[] not null default '{}' check (coalesce(array_length(venus, 1), 0) <= 12),
  thumb text check (char_length(thumb) <= 90000 and (thumb like 'data:image/%' or thumb like '/media/%' or thumb like 'https://%')),
  slug text check (char_length(slug) <= 80),
  note text check (char_length(note) <= 300),
  worn date[] not null default '{}' check (coalesce(array_length(worn, 1), 0) <= 500),
  cared_at date,
  created_at timestamptz not null default now()
);
create index closet_items_user on public.closet_items (user_id, created_at desc);
alter table public.closet_items enable row level security;
create policy "closet: own" on public.closet_items for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create or replace function public.closet_guard() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if (select count(*) from public.closet_items where user_id = new.user_id) >= 200 then raise exception 'closet_full'; end if;
  return new;
end $$;
create trigger closet_guard before insert on public.closet_items for each row execute function public.closet_guard();

-- 42: reminders at the hour the member chooses (they arrive in the bell).
create table public.member_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('card','outfit','venus','diary','care','own')),
  label text check (char_length(label) <= 80),
  at_time time not null default '08:00',
  days smallint[] not null default '{1,2,3,4,5,6,7}' check (days <@ array[1,2,3,4,5,6,7]::smallint[] and array_length(days, 1) >= 1),
  tz text not null default 'Europe/Warsaw' check (char_length(tz) <= 60),
  is_on boolean not null default true,
  last_day date,
  created_at timestamptz not null default now()
);
create index member_reminders_user on public.member_reminders (user_id);
alter table public.member_reminders enable row level security;
create policy "reminders: own" on public.member_reminders for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create or replace function public.member_reminders_guard() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.tz) then new.tz := 'Europe/Warsaw'; end if;
  if tg_op = 'INSERT' and (select count(*) from public.member_reminders where user_id = new.user_id) >= 12 then raise exception 'too_many'; end if;
  return new;
end $$;
create trigger member_reminders_guard before insert or update on public.member_reminders for each row execute function public.member_reminders_guard();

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
    h := '/today'; b := '{}'::jsonb;
    case r.kind
      when 'card' then t := jsonb_build_object('pl', 'Twoja karta dnia czeka', 'en', 'Your card of the day is waiting', 'it', 'La tua carta del giorno ti aspetta'); h := '/tarot';
      when 'outfit' then t := jsonb_build_object('pl', 'Co dziś założysz?', 'en', 'What will you wear today?', 'it', 'Che cosa ti metti oggi?'); h := '/account/closet';
      when 'venus' then t := jsonb_build_object('pl', 'Gdzie jest dziś Wenus', 'en', 'Where Venus is today', 'it', 'Dov''è Venere oggi');
      when 'diary' then t := jsonb_build_object('pl', 'Dwie linijki do dziennika', 'en', 'Two lines for your diary', 'it', 'Due righe per il tuo diario'); h := '/hovapp/diary';
      when 'care' then t := jsonb_build_object('pl', 'Chwila dla Twoich ubrań', 'en', 'A moment for your clothes', 'it', 'Un momento per i tuoi vestiti'); h := '/account/closet?tab=care';
      else t := jsonb_build_object('pl', coalesce(nullif(r.label, ''), 'Przypomnienie'), 'en', coalesce(nullif(r.label, ''), 'Reminder'), 'it', coalesce(nullif(r.label, ''), 'Promemoria'));
    end case;
    if r.kind <> 'own' and r.label <> '' then b := jsonb_build_object('pl', r.label, 'en', r.label, 'it', r.label); end if;
    perform public.notify(r.user_id, 'reminder', t, b, h, 'moon');
    update public.member_reminders set last_day = r.here::date where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.run_member_reminders() from public, anon, authenticated;
select cron.schedule('hov-reminders', '*/5 * * * *', 'select public.run_member_reminders()');

-- 46: a question about a paragraph of the member's own report, paid in Venus Points (1, or the cost in Admin › HOV APP › Prices).
create table public.gen_questions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.gen_orders(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  quote text not null check (char_length(quote) <= 3000),
  question text not null check (char_length(question) between 5 and 400),
  answer text,
  status text not null default 'paid' check (status in ('paid','writing','ready','refunded')),
  credits integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index gen_questions_order on public.gen_questions (order_id, created_at);
create index gen_questions_user on public.gen_questions (user_id, created_at desc);
alter table public.gen_questions enable row level security;
create policy "questions: own or staff read" on public.gen_questions for select to authenticated using (user_id = (select auth.uid()) or (select public.is_staff()));

create or replace function public.gen_ask(p_order uuid, p_quote text, p_question text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare u uuid := auth.uid(); o public.gen_orders; a public.app_profiles; cost integer; raw text; bal integer; qid uuid; q text := btrim(regexp_replace(coalesce(p_question, ''), '\s+', ' ', 'g')); c text := btrim(coalesce(p_quote, ''));
begin
  if u is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if coalesce(((select value from public.site_settings where key = 'features') ->> 'reportAsk')::boolean, true) = false then return jsonb_build_object('ok', false, 'error', 'off'); end if;
  if char_length(q) < 5 or char_length(q) > 400 then return jsonb_build_object('ok', false, 'error', 'question'); end if;
  select * into o from public.gen_orders where id = p_order and user_id = u and status = 'ready' and body is not null;
  if not found then return jsonb_build_object('ok', false, 'error', 'order'); end if;
  if char_length(c) < 20 or char_length(c) > 3000 or position(left(regexp_replace(c, '\s+', ' ', 'g'), 200) in regexp_replace(o.body, '\s+', ' ', 'g')) = 0 then return jsonb_build_object('ok', false, 'error', 'part'); end if;
  select * into a from public.app_profiles where id = u for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'join'); end if;
  if (select count(*) from public.gen_questions where user_id = u and created_at > now() - interval '1 day' and status <> 'refunded') >= 20 then return jsonb_build_object('ok', false, 'error', 'limit'); end if;
  raw := (select value from public.site_settings where key = 'app_plans') -> 'gates' -> 'ask.report' ->> 'cost';
  cost := case when raw ~ '^\d{1,4}$' then raw::integer else 1 end;
  if public.is_admin() or public.is_tester(u, 'app') or coalesce(o.is_test, false) then cost := 0; end if;
  if a.credits < cost then return jsonb_build_object('ok', false, 'error', 'credits', 'credits', a.credits, 'cost', cost); end if;
  insert into public.gen_questions (order_id, user_id, quote, question, credits) values (o.id, u, c, q, cost) returning id into qid;
  bal := a.credits;
  if cost > 0 then
    update public.app_profiles set credits = credits - cost, updated_at = now() where id = u returning credits into bal;
    insert into public.app_ledger (user_id, delta, balance, reason, ref) values (u, -cost, bal, 'ask', 'ask:' || qid);
  end if;
  return jsonb_build_object('ok', true, 'id', qid, 'credits', bal, 'cost', cost);
end $$;
revoke all on function public.gen_ask(uuid, text, text) from public, anon;
grant execute on function public.gen_ask(uuid, text, text) to authenticated;

-- 51: «Was it useful?» with the questions that stay open.
create table public.page_feedback (
  id uuid primary key default gen_random_uuid(),
  page text not null check (page ~ '^/[a-z0-9/_-]{0,160}$'),
  useful boolean not null,
  question text check (char_length(question) <= 500),
  locale text not null default 'pl' check (locale in ('pl','en','it')),
  user_id uuid references auth.users(id) on delete cascade,
  status text not null default 'new' check (status in ('new','open','solved')),
  reply text check (char_length(reply) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index page_feedback_page on public.page_feedback (page, created_at desc);
create index page_feedback_open on public.page_feedback (created_at desc) where status = 'open';
create index page_feedback_user on public.page_feedback (user_id) where user_id is not null;
alter table public.page_feedback enable row level security;
create policy "feedback: team reads" on public.page_feedback for select to authenticated using ((select public.has_role(array['editor','moderator','shop_manager','astrologer']::public.app_role[])));
create policy "feedback: team deletes" on public.page_feedback for delete to authenticated using ((select public.has_role(array['editor','moderator']::public.app_role[])));

create or replace function public.send_feedback(p_page text, p_useful boolean, p_locale text, p_id uuid default null, p_question text default null) returns uuid language plpgsql security definer set search_path to '' as $$
declare q text := nullif(btrim(left(coalesce(p_question, ''), 500)), ''); r uuid;
begin
  if (select count(*) from public.page_feedback where created_at > now() - interval '1 hour') > 400 then return null; end if;
  if p_id is not null then
    update public.page_feedback set question = q, status = case when q is null then status else 'open' end, updated_at = now()
      where id = p_id and question is null and created_at > now() - interval '2 hours' and user_id is not distinct from auth.uid() returning id into r;
    if r is not null and q is not null then perform public.admin_event('question', left(q, 120), '/admin/help?tab=questions'); end if;
    return r;
  end if;
  insert into public.page_feedback (page, useful, locale, user_id) values (left(p_page, 160), p_useful, case when p_locale in ('pl','en','it') then p_locale else 'pl' end, auth.uid()) returning id into r;
  return r;
exception when check_violation then return null;
end $$;
revoke all on function public.send_feedback(text, boolean, text, uuid, text) from public;
grant execute on function public.send_feedback(text, boolean, text, uuid, text) to anon, authenticated;

create or replace function public.answer_feedback(p_id uuid, p_reply text, p_solved boolean default true) returns boolean language plpgsql security definer set search_path to '' as $$
declare f public.page_feedback; t text := nullif(btrim(left(coalesce(p_reply, ''), 2000)), '');
begin
  if not public.has_role(array['editor','moderator']::public.app_role[]) then raise exception 'forbidden'; end if;
  update public.page_feedback set reply = coalesce(t, reply), status = case when p_solved then 'solved' else 'open' end, updated_at = now() where id = p_id returning * into f;
  if not found then return false; end if;
  if t is not null and f.user_id is not null then
    perform public.notify(f.user_id, 'house', jsonb_build_object('pl', 'Odpowiedź na Twoje pytanie', 'en', 'The answer to your question', 'it', 'La risposta alla tua domanda'), jsonb_build_object('pl', left(t, 600), 'en', left(t, 600), 'it', left(t, 600)), f.page, 'star');
  end if;
  return true;
end $$;
revoke all on function public.answer_feedback(uuid, text, boolean) from public, anon;
grant execute on function public.answer_feedback(uuid, text, boolean) to authenticated;

-- 52: the notice centre of the team, «already seen» one by one.
create table public.admin_seen (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item text not null check (char_length(item) <= 80),
  seen_at timestamptz not null default now(),
  primary key (user_id, item)
);
alter table public.admin_seen enable row level security;
create policy "admin_seen: own" on public.admin_seen for all to authenticated using (user_id = (select auth.uid()) and (select public.is_staff())) with check (user_id = (select auth.uid()) and (select public.is_staff()));

revoke all on public.closet_items, public.member_reminders, public.gen_questions, public.page_feedback, public.admin_seen from anon;
revoke insert, update, delete, truncate on public.gen_questions from authenticated;
revoke insert, update, truncate on public.page_feedback from authenticated;
revoke all on function public.notify_request(), public.closet_guard(), public.member_reminders_guard() from public, anon, authenticated;
