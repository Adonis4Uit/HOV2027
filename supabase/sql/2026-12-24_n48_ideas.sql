-- House of Venus · 24/12/2026 · database step for the 28 approved ideas (N48). ONE file, it can be run twice without harm.
-- 1 member_items     what a member keeps for herself: readings to check after a month, spreads of the season, numbers she sees, saved things
-- 2 reading_tick     a month after a reading the bell asks «did it come true?»; at the start of a season it proposes the new spread
-- 3 staff push       orders and messages on the phone of the team, only for who switched it on
-- 4 week_answers     the question of the week in the Salon
-- 5 market_sale      a sale in person (market mode): the piece is sold at once on the site too
-- 6 piece_interest   views, hearts and offers of every piece, for the team

-- 1 ─────────────────────────────────────────────────────────────────────────
create table if not exists public.member_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind ~ '^[a-z][a-z_]{1,23}$'),
  ref text not null default gen_random_uuid()::text check (char_length(ref) between 1 and 200),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 16000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);
create index if not exists member_items_mine on public.member_items (user_id, kind, created_at desc);
create index if not exists member_items_due on public.member_items (kind, created_at) where kind = 'reading';
alter table public.member_items enable row level security;
drop policy if exists "member items: own" on public.member_items;
create policy "member items: own" on public.member_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.member_items from anon;
grant select, insert, update, delete on public.member_items to authenticated;

create or replace function public.member_items_guard() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if tg_op = 'INSERT' and (select count(*) from public.member_items where user_id = new.user_id) >= 3000 then raise exception 'too_many'; end if;
  new.updated_at := now();
  return new;
end $f$;
revoke all on function public.member_items_guard() from public, anon, authenticated;
drop trigger if exists member_items_guard on public.member_items;
create trigger member_items_guard before insert or update on public.member_items for each row execute function public.member_items_guard();

-- 2 ─────────────────────────────────────────────────────────────────────────
create or replace function public.feature_on(p_key text) returns boolean language sql stable security definer set search_path to '' as $f$
  select coalesce(((select value from public.site_settings where key = 'features') ->> p_key)::boolean, true)
$f$;
revoke all on function public.feature_on(text) from public, anon, authenticated;

create or replace function public.reading_tick() returns integer language plpgsql security definer set search_path to '' as $f$
declare r record; n integer := 0; d date := (now() at time zone 'Europe/Warsaw')::date;
begin
  if public.feature_on('cameTrue') then
    for r in select distinct on (user_id) user_id, id from public.member_items
      where kind = 'reading' and data ->> 'answer' is null and data ->> 'asked' is null
        and created_at < now() - interval '30 days' and created_at > now() - interval '120 days'
      order by user_id, created_at limit 2000
    loop
      perform public.notify(r.user_id, 'reminder',
        jsonb_build_object('pl', 'Miesiąc temu karty coś Ci powiedziały', 'en', 'A month ago the cards told you something', 'it', 'Un mese fa le carte ti hanno detto qualcosa'),
        jsonb_build_object('pl', 'Sprawdziło się? Zapisz jedno słowo, dziennik zapamięta.', 'en', 'Did it come true? Write one word, the diary will remember.', 'it', 'È andata così? Scrivi una parola, il diario la ricorda.'),
        '/tarot/after', 'tarot');
      update public.member_items set data = data || jsonb_build_object('asked', d::text)
        where user_id = r.user_id and kind = 'reading' and data ->> 'answer' is null and data ->> 'asked' is null and created_at < now() - interval '30 days';
      n := n + 1;
    end loop;
  end if;
  if public.feature_on('seasonSpread') and to_char(d, 'MM-DD') in ('03-21', '06-22', '09-23', '12-22') then
    for r in select distinct user_id from public.member_items where kind = 'season' and created_at > now() - interval '400 days' and created_at < now() - interval '20 days' limit 5000
    loop
      perform public.notify(r.user_id, 'reminder',
        jsonb_build_object('pl', 'Zaczęła się nowa pora roku', 'en', 'A new season has begun', 'it', 'È cominciata una nuova stagione'),
        jsonb_build_object('pl', 'Twój rozkład na trzy miesiące czeka, razem z poprzednim.', 'en', 'Your spread for three months is waiting, next to the last one.', 'it', 'La tua stesa per tre mesi ti aspetta, accanto a quella di prima.'),
        '/tarot/season', 'tarot');
      n := n + 1;
    end loop;
  end if;
  return n;
end $f$;
revoke all on function public.reading_tick() from public, anon, authenticated;
do $$ begin perform cron.unschedule('hov-readings'); exception when others then null; end $$;
select cron.schedule('hov-readings', '11 16 * * *', 'select public.reading_tick()');

-- 3 ─────────────────────────────────────────────────────────────────────────
alter table public.admin_prefs add column if not exists push text[];
drop policy if exists "admin_prefs_staff" on public.admin_prefs;
create policy "admin_prefs_staff" on public.admin_prefs for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_staff())) with check (user_id = (select auth.uid()) and (select public.is_staff()));

create or replace function public.staff_push() returns trigger language plpgsql security definer set search_path to '' as $f$
declare t jsonb;
begin
  if not public.feature_on('staffPush') then return new; end if;
  t := case new.kind
    when 'order' then '{"pl":"Nowe zamówienie","en":"New order","it":"Nuovo ordine"}'
    when 'reading' then '{"pl":"Zamówiony odczyt","en":"Reading ordered","it":"Lettura ordinata"}'
    when 'app_order' then '{"pl":"Zakup w HOV APP","en":"Purchase in the HOV APP","it":"Acquisto nella HOV APP"}'
    when 'request' then '{"pl":"Prośba do domu","en":"Request to the house","it":"Richiesta alla maison"}'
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
drop trigger if exists staff_push on public.admin_events;
create trigger staff_push after insert on public.admin_events for each row execute function public.staff_push();

-- The same function as before; new: lines of kind «staff» always go to the phone.
create or replace function public.push_send() returns trigger language plpgsql security definer set search_path to '' as $f$
declare v_key text; v_ids bigint[];
begin
  if not public.feature_on('phonePush') then return null; end if;
  select array_agg(x.id) into v_ids from (
    select f.id from fresh f where exists (select 1 from public.push_devices d where d.user_id = f.user_id and (d.everything or f.kind in ('reminder', 'staff'))) order by f.id limit 500) x;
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
end $f$;
revoke all on function public.push_send() from public, anon, authenticated;

create or replace function public.withdrawal_event() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  perform public.admin_event('withdrawal', coalesce(new.order_ref, '') || ' · ' || coalesce(new.name, new.email, ''), '/admin/legal');
  return new;
exception when others then
  return new;
end $f$;
revoke all on function public.withdrawal_event() from public, anon, authenticated;
drop trigger if exists admin_event_withdrawals on public.withdrawals;
create trigger admin_event_withdrawals after insert on public.withdrawals for each row execute function public.withdrawal_event();

-- 4 ─────────────────────────────────────────────────────────────────────────
create table if not exists public.week_answers (
  id uuid primary key default gen_random_uuid(),
  week text not null check (week ~ '^\d{4}-W\d{2}$'),
  author_id uuid not null default auth.uid() references public.community_profiles(id) on delete cascade,
  body text not null check (char_length(body) between 2 and 600),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (week, author_id)
);
create index if not exists week_answers_week on public.week_answers (week, created_at desc);
alter table public.week_answers enable row level security;
drop policy if exists "wa: read" on public.week_answers;
create policy "wa: read" on public.week_answers for select
  using ((not hidden) or author_id = (select auth.uid()) or (select public.has_role(array['moderator']::public.app_role[])));
drop policy if exists "wa: insert" on public.week_answers;
create policy "wa: insert" on public.week_answers for insert to authenticated
  with check (author_id = (select auth.uid()) and (select public.can_post()) and hidden = false);
drop policy if exists "wa: update" on public.week_answers;
create policy "wa: update" on public.week_answers for update to authenticated
  using ((author_id = (select auth.uid()) and hidden = false and (select public.can_post())) or (select public.has_role(array['moderator']::public.app_role[])))
  with check ((author_id = (select auth.uid()) and hidden = false) or (select public.has_role(array['moderator']::public.app_role[])));
drop policy if exists "wa: delete" on public.week_answers;
create policy "wa: delete" on public.week_answers for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.has_role(array['moderator']::public.app_role[])));
grant select on public.week_answers to anon, authenticated;
grant insert, update, delete on public.week_answers to authenticated;
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports add constraint reports_target_type_check check (target_type = any (array['thread', 'post', 'wall', 'profile', 'review', 'message', 'answer']));
alter table public.salon_likes drop constraint if exists salon_likes_target_type_check;
alter table public.salon_likes add constraint salon_likes_target_type_check check (target_type = any (array['thread', 'post', 'wall', 'answer']));

-- 5 ─────────────────────────────────────────────────────────────────────────
-- A sale in person writes no e-mail «we hold your piece for 48 hours».
create or replace function public.mail_on_order() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if new.shipping_method = 'market' then return new; end if;
  if tg_op = 'INSERT' then
    perform public.mail_event('order_reserved', new.id::text);
  elsif new.status is distinct from old.status and new.status in ('paid','shipped','delivered','cancelled') then
    perform public.mail_event('order_' || new.status, new.id::text);
  end if;
  return new;
end $f$;

create or replace function public.market_sale(p_product uuid, p_price numeric, p_currency text default 'PLN', p_method text default 'cash', p_email text default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare p public.products; o public.orders;
begin
  if not (public.has_role(array['shop_manager']::public.app_role[]) or public.has_scope('shop')) then raise exception 'not allowed'; end if;
  if p_price is null or p_price < 0 or p_price > 1000000 then raise exception 'bad_price'; end if;
  if p_currency not in ('PLN', 'EUR') then raise exception 'bad_currency'; end if;
  if p_method not in ('cash', 'card', 'blik', 'transfer', 'other') then raise exception 'bad_method'; end if;
  if p_email is not null and p_email <> '' and p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'bad_email'; end if;
  select * into p from public.products where id = p_product for update;
  if p.id is null then raise exception 'not_found'; end if;
  if p.status = 'sold' then raise exception 'already_sold'; end if;
  if p.status = 'reserved' then raise exception 'reserved'; end if;
  insert into public.orders (user_id, email, status, currency, subtotal, shipping, total, shipping_method, admin_notes)
    values (null, coalesce(nullif(trim(p_email), ''), ''), 'delivered', p_currency, p_price, 0, p_price, 'market', left(p_method || coalesce(' · ' || nullif(trim(p_note), ''), ''), 400))
    returning * into o;
  insert into public.order_items (order_id, product_id, slug, title, price, image) values (o.id, p.id, p.slug, p.title, p_price, p.images[1]);
  update public.products set status = 'sold' where id = p.id;
  delete from public.cart_holds where product_id = p.id;
  delete from public.piece_holds where product_id = p.id;
  return jsonb_build_object('order', o.id, 'number', o.number);
end $f$;
revoke all on function public.market_sale(uuid, numeric, text, text, text, text) from public, anon;
grant execute on function public.market_sale(uuid, numeric, text, text, text, text) to authenticated;

-- 6 ─────────────────────────────────────────────────────────────────────────
create or replace function public.piece_interest(p_days integer default 30)
returns table (product_id uuid, views bigint, views_all bigint, hearts bigint, alerts bigint) language plpgsql stable security definer set search_path to '' as $f$
begin
  if not (public.is_staff() or public.has_scope('shop')) then raise exception 'not allowed'; end if;
  return query
    with v as (
      select substring(s.key from '^/(?:pl|en|it)/shop/([a-z0-9-]+)$') as slug, sum(s.n) filter (where s.day > current_date - greatest(1, least(400, p_days))) as recent, sum(s.n) as total
        from public.site_stats s where s.kind = 'path' and s.key ~ '^/(pl|en|it)/shop/[a-z0-9-]+$' group by 1)
    select p.id, coalesce(v.recent, 0)::bigint, coalesce(v.total, 0)::bigint,
      (select count(*) from public.wishlist w where w.product_id = p.id), (select count(*) from public.similar_alerts a where a.product_id = p.id)
      from public.products p left join v on v.slug = p.slug where p.status in ('available', 'reserved');
end $f$;
revoke all on function public.piece_interest(integer) from public, anon;
grant execute on function public.piece_interest(integer) to authenticated;

notify pgrst, 'reload schema';
select 'OK: database aggiornato' as risultato,
  (select count(*) from information_schema.tables where table_schema = 'public' and table_name in ('member_items', 'week_answers')) as tabelle_nuove,
  (select count(*) from cron.job where jobname = 'hov-readings') as controllo_ogni_giorno;
