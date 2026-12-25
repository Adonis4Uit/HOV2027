-- b39 (25/12/2026): the approved ideas D3, D5, D6 and D7. Only additions: nothing that exists is deleted.

-- D3. «Tell me when something similar comes back», also for who has no account: address, confirmation from the e-mail, one letter, then the row goes.
create table if not exists public.similar_guests (
  id bigint generated always as identity primary key,
  email text not null check (char_length(email) between 6 and 160),
  locale text not null default 'pl' check (locale in ('pl', 'en', 'it')),
  product_id uuid references public.products(id) on delete set null,
  title text not null default '',
  category text, size text,
  token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  asked_at timestamptz not null default now(),
  confirmed_at timestamptz, notified_at timestamptz,
  unique (email, product_id)
);
alter table public.similar_guests enable row level security;
create policy "similar guests: staff read" on public.similar_guests for select to authenticated using ((select public.is_staff()) or (select public.has_scope('shop')));

create or replace function public.similar_guest_ask(p_email text, p_locale text, p_product uuid) returns text language plpgsql security definer set search_path to '' as $$
declare v_mail text := lower(trim(coalesce(p_email, ''))); p record; g public.similar_guests;
begin
  if v_mail !~ '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' or char_length(v_mail) > 160 then return 'bad'; end if;
  if coalesce((select (value->>'similarAlert')::boolean from public.site_settings where key = 'features'), true) = false then return 'off'; end if;
  select id, title, category, size, status into p from public.products where id = p_product and status in ('sold', 'reserved');
  if not found then return 'bad'; end if;
  -- What was never confirmed goes after a week, what is a year old goes too.
  delete from public.similar_guests where (confirmed_at is null and created_at < now() - interval '7 days') or created_at < now() - interval '1 year' or notified_at < now() - interval '7 days';
  -- Nobody can use our post to bother someone: few letters to an address and few in all.
  if (select count(*) from public.similar_guests where email = v_mail and asked_at > now() - interval '1 day') >= 5 or (select count(*) from public.similar_guests where asked_at > now() - interval '1 hour') >= 60 then return 'busy'; end if;
  select * into g from public.similar_guests where email = v_mail and product_id = p.id;
  if found and g.notified_at is null and (g.confirmed_at is not null or g.asked_at > now() - interval '10 minutes') then return 'ok'; end if;
  insert into public.similar_guests (email, locale, product_id, title, category, size) values (v_mail, case when p_locale in ('pl', 'en', 'it') then p_locale else 'pl' end, p.id, left(p.title, 160), p.category, p.size)
    on conflict (email, product_id) do update set asked_at = now(), notified_at = null, locale = excluded.locale returning * into g;
  perform public.mail_event('similar_confirm', g.id::text);
  return 'ok';
end $$;
revoke all on function public.similar_guest_ask(text, text, uuid) from public;
grant execute on function public.similar_guest_ask(text, text, uuid) to anon, authenticated;

create or replace function public.similar_guest_set(p_token uuid, p_yes boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
declare g public.similar_guests;
begin
  if p_yes then update public.similar_guests set confirmed_at = coalesce(confirmed_at, now()) where token = p_token returning * into g;
  else delete from public.similar_guests where token = p_token returning * into g; end if;
  return case when g.id is null then '{"ok":false}'::jsonb else jsonb_build_object('ok', true, 'title', g.title) end;
end $$;
revoke all on function public.similar_guest_set(uuid, boolean) from public;
grant execute on function public.similar_guest_set(uuid, boolean) to anon, authenticated;

create or replace function public.similar_on_product() returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare r record;
begin
  if new.status <> 'available' then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'available' then return new; end if;
  if coalesce((select (value->>'similarAlert')::boolean from public.site_settings where key = 'features'), true) = false then return new; end if;
  for r in select * from public.similar_alerts s
      where s.notified_at is null and s.category is not distinct from new.category and (s.product_id is null or s.product_id <> new.id)
        and (s.size is null or new.size is null or lower(s.size) = lower(new.size)) limit 200 loop
    perform public.notify(r.user_id, 'similar',
      jsonb_build_object('pl', 'Przyszła podobna rzecz: ' || coalesce(new.i18n->'pl'->>'title', new.title), 'en', 'A similar piece has arrived: ' || coalesce(new.i18n->'en'->>'title', new.title), 'it', 'È arrivato un capo simile: ' || coalesce(new.i18n->'it'->>'title', new.title)),
      '{}'::jsonb, '/shop/' || new.slug, 'star');
    perform public.mail_event('similar_arrived', new.id || ':' || r.user_id);
    update public.similar_alerts set notified_at = now() where id = r.id;
  end loop;
  for r in select id from public.similar_guests g
      where g.confirmed_at is not null and g.notified_at is null and g.category is not distinct from new.category and (g.product_id is null or g.product_id <> new.id)
        and (g.size is null or new.size is null or lower(g.size) = lower(new.size)) limit 200 loop
    perform public.mail_event('similar_arrived', new.id || ':g' || r.id);
    update public.similar_guests set notified_at = now() where id = r.id;
  end loop;
  return new;
end $$;

-- The letter «a similar piece has arrived» stops too while an account is paused.
create or replace function public.mail_event(p_event text, p_ref text) returns void language plpgsql security definer set search_path to '' as $$
declare v_key text; u uuid;
begin
  if p_event in ('venus_match', 'similar_arrived', 'bag_reminder', 'monday_letter', 'house_letter') then
    begin
      u := case when p_event in ('venus_match', 'similar_arrived') then split_part(p_ref, ':', 2)::uuid
        when p_event = 'house_letter' then (select p.id from public.house_letter_queue q join public.profiles p on lower(p.email) = lower(q.email) where q.id = p_ref::bigint limit 1)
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
end $$;

-- D5. The Thursday showcase (setting «showcase», off until it is switched on): drafts with a date come out all together, at that minute.
alter table public.products add column if not exists showcase_at timestamptz;
create or replace function public.showcase_next() returns jsonb language sql stable security definer set search_path to '' as $$
  select case when coalesce((select (value->>'on')::boolean from public.site_settings where key = 'showcase'), false) then
    coalesce((select jsonb_build_object('at', x.showcase_at, 'n', count(*), 'cats', jsonb_agg(distinct x.category)) from public.products x
      where x.status = 'draft' and x.showcase_at > now() and x.showcase_at = (select min(y.showcase_at) from public.products y where y.status = 'draft' and y.showcase_at > now()) group by x.showcase_at), '{}'::jsonb)
  else '{}'::jsonb end;
$$;
revoke all on function public.showcase_next() from public;
grant execute on function public.showcase_next() to anon, authenticated;
create or replace function public.showcase_tick() returns integer language plpgsql security definer set search_path to '' as $$
declare n integer;
begin
  if not coalesce((select (value->>'on')::boolean from public.site_settings where key = 'showcase'), false) then return 0; end if;
  update public.products set status = 'available', is_new = true, created_at = showcase_at, showcase_at = null where status = 'draft' and showcase_at <= now();
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.showcase_tick() from public, anon, authenticated;
select cron.schedule('hov-showcase', '* * * * *', 'select public.showcase_tick()');

-- D6. The gift voucher with a card of the tarot: the card is one more field of the voucher, and a client can ask for one (Admin › Venus Lab › Requests).
alter table public.house_requests drop constraint house_requests_kind_check;
alter table public.house_requests add constraint house_requests_kind_check check (kind = any (array['hunt', 'tradein', 'offer', 'live', 'print', 'voucher']));
create or replace function public.gift_card(p_code text) returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce((select jsonb_build_object(
      'code', c.code, 'value', c.value, 'from', c.gift->>'from', 'to', c.gift->>'to', 'sign', c.gift->>'sign', 'card', c.gift->>'card',
      'message', c.gift->>'message', 'theme', c.gift->>'theme', 'ends_at', c.ends_at,
      'used', c.uses >= coalesce(c.max_uses, 1), 'active', c.active)
    from public.discount_codes c where c.code = upper(trim(p_code)) and c.source = 'gift'), '{}'::jsonb);
$$;
create or replace function public.notify_request() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.kind in ('live', 'print', 'voucher') and (new.reply is distinct from old.reply or new.status is distinct from old.status) then
    perform public.notify(new.user_id, 'request',
      case new.kind when 'live' then jsonb_build_object('pl', 'Odpowiedź w sprawie czytania na żywo', 'en', 'An answer about your live reading', 'it', 'Risposta sulla tua lettura dal vivo')
        when 'voucher' then jsonb_build_object('pl', 'Odpowiedź w sprawie bonu podarunkowego', 'en', 'An answer about your gift voucher', 'it', 'Risposta sul tuo buono regalo')
        else jsonb_build_object('pl', 'Odpowiedź w sprawie drukowanego raportu', 'en', 'An answer about your printed report', 'it', 'Risposta sul tuo report stampato') end,
      jsonb_build_object('pl', left(coalesce(new.reply, ''), 200), 'en', left(coalesce(new.reply, ''), 200), 'it', left(coalesce(new.reply, ''), 200)),
      case new.kind when 'live' then '/live' when 'voucher' then '/gifts/voucher' else '/account/reports' end, 'reading');
  end if;
  return new;
end $$;

-- D7. Care included: when an order is delivered its pieces go in the wardrobe of who bought them, with the cloth, so the care is there.
create or replace function public.closet_from_order() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.status <> 'delivered' or old.status = 'delivered' or new.user_id is null then return new; end if;
  if coalesce((select (value->>'careIncluded')::boolean from public.site_settings where key = 'features'), true) = false then return new; end if;
  begin
    insert into public.closet_items (user_id, name, kind, fabric, venus, thumb, slug)
    select new.user_id, left(p.title, 80),
      case p.category when 'dresses' then 'dress' when 'coats' then 'outer' when 'tailoring' then 'outer' when 'tops' then 'top' when 'knitwear' then 'top' when 'skirts' then 'bottom' when 'trousers' then 'bottom' when 'shoes' then 'shoes' when 'bags' then 'bag' else 'accessory' end,
      nullif(left(coalesce(p.fabric, ''), 40), ''), coalesce(p.venus, '{}'),
      case when p.images[1] like '/media/%' or p.images[1] like 'https://%' then p.images[1] end, p.slug
    from public.order_items i join public.products p on p.slug = i.slug
    where i.order_id = new.id and not exists (select 1 from public.closet_items c where c.user_id = new.user_id and c.slug = p.slug);
  exception when others then raise warning 'closet_from_order: %', sqlerrm; -- a delivery must never stop for the wardrobe
  end;
  return new;
end $$;
drop trigger if exists closet_from_order on public.orders;
create trigger closet_from_order after update of status on public.orders for each row execute function public.closet_from_order();
revoke all on function public.closet_from_order() from public, anon, authenticated;

-- The copy of the in-depth readings the team can see goes away by itself every night (before, only when somebody made a new reading). At most 60 days.
do $$ begin perform cron.unschedule('hov-deep-clean'); exception when others then null; end $$;
select cron.schedule('hov-deep-clean', '29 3 * * *', $$delete from public.gen_events where job like 'deep:%' and at < now() - make_interval(days => least(60, greatest(1, coalesce((select (value->>'keep')::int from public.site_settings where key = 'ai_deep'), 30))))$$);

-- D54. Broken links and slow pages: once a week the function hov-links walks through the site and writes here what it found.
create table if not exists public.site_links (
  id bigint generated always as identity primary key, started_at timestamptz not null default now(), done_at timestamptz,
  pages int not null default 0, total int not null default 0, dead int not null default 0, slow int not null default 0,
  todo jsonb not null default '{}', results jsonb not null default '[]');
alter table public.site_links enable row level security;
drop policy if exists "site links: staff read" on public.site_links;
create policy "site links: staff read" on public.site_links for select to authenticated using ((select public.is_staff()));
revoke all on public.site_links from anon, authenticated;
grant select on public.site_links to authenticated;

create or replace function public.links_tick() returns void language plpgsql security definer set search_path to '' as $f$
begin
  if not public.feature_on('linkCheck') then return; end if;
  delete from public.site_links where started_at < now() - interval '120 days';
  perform net.http_post(url := 'https://kwtphyuywrnlxulanqsd.supabase.co/functions/v1/hov-links',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hov-key', public.mail_secret('hov_mail_key')), body := '{"op":"start"}'::jsonb, timeout_milliseconds := 20000);
end $f$;
revoke all on function public.links_tick() from public, anon, authenticated;
do $$ begin perform cron.unschedule('hov-links'); exception when others then null; end $$;
select cron.schedule('hov-links', '20 2 * * 1', $$select public.links_tick()$$);

-- «Fix it»: the wrong address becomes the right one in every article, page, text and setting of the dashboard (each change is in the history and can
-- be undone). With p_to null it only counts where the address is written; with p_to = '' the words stay and the link goes (articles and pages).
create or replace function public.admin_fix_link(p_from text, p_to text default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare esc text; pat text; md text; rep text; o jsonb := '{}'; n int; t record; q text;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_from is null or length(p_from) < 3 or length(p_from) > 400 or p_from !~ '^(/|https?://)' or p_from ~ '^/(pl|en|it)?/?$' then raise exception 'from'; end if;
  if p_to <> '' and (length(p_to) > 400 or p_to !~ '^(/|https://)[^[:space:]"''<>\\]*$') then raise exception 'to'; end if;
  esc := regexp_replace(p_from, '([.^$*+?()\[\]{}|\\-])', '\\\1', 'g');
  pat := case when p_from like '/%' then '(^|["''(\s>|])((?:https?://(?:www\.)?houseofvenus\.pl)?(?:/(?:pl|en|it))?)' else '(^|["''(\s>|])()' end || esc || '/?(?=$|["''\s)#?<|\\])';
  md := '\[([^\]]{1,255})\]\((?:' || case when p_from like '/%' then '(?:https?://(?:www\.)?houseofvenus\.pl)?(?:/(?:pl|en|it))?' else '' end || esc || ')/?(?:[#?][^)]*)?\)';
  rep := '\1\2' || replace(coalesce(p_to, ''), '\', '');
  for t in select * from (values ('articles', 'body', true), ('articles', 'excerpt', true), ('site_pages', 'body', true), ('site_content', 'value', true), ('site_settings', 'value', true), ('site_messages', 'value', false)) v(tbl, col, js) loop
    if p_to is null then
      execute format('select count(*) from public.%I where %I::text ~ $1', t.tbl, t.col) into n using pat;
    elsif p_to = '' then
      execute format('update public.%I set %I = regexp_replace(%I::text, $1, ''\1'', ''g'')%s where %I::text ~ $1', t.tbl, t.col, t.col, case when t.js then '::jsonb' else '' end, t.col) using md;
      get diagnostics n = row_count;
    else
      execute format('update public.%I set %I = regexp_replace(%I::text, $1, $2, ''g'')%s where %I::text ~ $1', t.tbl, t.col, t.col, case when t.js then '::jsonb' else '' end, t.col) using pat, rep;
      get diagnostics n = row_count;
    end if;
    if n > 0 then o := jsonb_set(o, array[t.tbl], to_jsonb(coalesce((o ->> t.tbl)::int, 0) + n)); end if;
  end loop;
  return o;
end $f$;
revoke all on function public.admin_fix_link(text, text) from public, anon;
grant execute on function public.admin_fix_link(text, text) to authenticated;

-- D49. The history of the changes: more parts of the dashboard in it, kept as long as the owner wants, and «as it was at that moment».
do $$ declare t text; begin
  foreach t in array array['discount_codes', 'house_letters', 'editorial_items', 'suppliers'] loop
    execute format('drop trigger if exists zz_log_changes on public.%I', t);
    execute format('create trigger zz_log_changes after insert or update or delete on public.%I for each row execute function public.log_admin_change(''id'')', t);
  end loop;
end $$;
create or replace function public.admin_undo_change(p_id bigint, p_force boolean default false) returns text language plpgsql security definer set search_path to '' as $$
declare
  c public.admin_changes; keys text[]; vals text[]; w text; cols text; cur jsonb; b jsonb; a jsonb; col text; hit int;
begin
  if not public.is_admin() then return 'forbidden'; end if;
  select * into c from public.admin_changes where id = p_id for update;
  if not found then return 'missing'; end if;
  if c.undone_at is not null then return 'done'; end if;
  if c.op = 'insert' then return 'insert'; end if;
  keys := case c.tbl when 'site_settings' then array['key'] when 'site_content' then array['key'] when 'site_media' then array['key'] when 'site_messages' then array['locale','key']
    when 'site_pages' then array['slug'] when 'product_categories' then array['slug'] when 'tarot_decks' then array['slug'] when 'articles' then array['id'] when 'products' then array['id']
    when 'discount_codes' then array['id'] when 'house_letters' then array['id'] when 'editorial_items' then array['id'] when 'suppliers' then array['id'] end;
  if keys is null then return 'table'; end if;
  vals := string_to_array(c.row_key, ' · ');
  if array_length(keys, 1) = 2 then vals := array[vals[1], substr(c.row_key, length(vals[1]) + 4)]; else vals := array[c.row_key]; end if;
  select string_agg(format('t.%I::text = %L', keys[i], vals[i]), ' and ') into w from generate_subscripts(keys, 1) i;
  execute format('select to_jsonb(t) from public.%I t where %s', c.tbl, w) into cur;
  if c.op = 'delete' then
    if cur is not null then return 'changed'; end if;
    execute format('insert into public.%I select (jsonb_populate_record(null::public.%I, $1)).*', c.tbl, c.tbl) using c.before;
  else
    if cur is null then return 'gone'; end if;
    b := c.before; a := c.after;
    if c.tbl = 'products' then b := b - 'status'; a := a - 'status'; end if;
    if b = '{}'::jsonb then return 'state'; end if;
    if not p_force then
      for col in select jsonb_object_keys(b) loop if (cur->col) is distinct from (a->col) then return 'changed'; end if; end loop;
    end if;
    select string_agg(format('%I = r.%I', x, x), ', ') into cols from jsonb_object_keys(b) x;
    execute format('update public.%I t set %s from jsonb_populate_record(null::public.%I, $1) r where %s', c.tbl, cols, c.tbl, w) using b;
    get diagnostics hit = row_count;
    if hit = 0 then return 'gone'; end if;
  end if;
  update public.admin_changes set undone_at = now() where id = p_id;
  return 'ok';
end $$;

-- Puts back everything changed since a moment, the newest first. What an undo wrote (same instant as undone_at) is left out, or it would come back.
create or replace function public.admin_undo_since(p_at timestamptz, p_tables text[] default null, p_user uuid default null, p_look boolean default true) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare ids bigint[]; i bigint; r text; ok int := 0; skip jsonb := '{}';
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_at < now() - interval '60 days' then raise exception 'far'; end if;
  select array_agg(c.id order by c.id desc) into ids from (select x.id from public.admin_changes x
    where x.at >= p_at and x.undone_at is null and x.op <> 'insert' and (p_tables is null or x.tbl = any (p_tables)) and (p_user is null or x.user_id = p_user)
      and not exists (select 1 from public.admin_changes y where y.undone_at = x.at) order by x.id desc limit 501) c;
  if ids is null then return jsonb_build_object('n', 0, 'ok', 0); end if;
  if p_look then return jsonb_build_object('n', array_length(ids, 1)); end if;
  if array_length(ids, 1) > 500 then raise exception 'many'; end if;
  foreach i in array ids loop
    r := public.admin_undo_change(i, false);
    if r = 'ok' then ok := ok + 1; else skip := jsonb_set(skip, array[r], to_jsonb(coalesce((skip ->> r)::int, 0) + 1)); end if;
  end loop;
  return jsonb_build_object('n', array_length(ids, 1), 'ok', ok, 'skip', skip);
end $f$;
revoke all on function public.admin_undo_since(timestamptz, text[], uuid, boolean) from public, anon;
grant execute on function public.admin_undo_since(timestamptz, text[], uuid, boolean) to authenticated;
do $$ begin perform cron.unschedule('hov-changes-clean'); exception when others then null; end $$;
select cron.schedule('hov-changes-clean', '41 3 * * *', $$delete from public.admin_changes where at < now() - make_interval(days => least(730, greatest(30, coalesce((select (value->>'days')::int from public.site_settings where key = 'changes_keep'), 120))))$$);
notify pgrst, 'reload schema';
