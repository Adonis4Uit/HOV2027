-- House of Venus, N94 (27/12/2026): the live table, version two. Notices that really arrive, a table that stays until it is closed, the cards kept with the reading,
-- translations of what is said, and how each person of the team wants to see her panels. Safe to run twice.
begin;

-- What each person of the team chooses: not to be told about live tables, and how the doors of the panels are shown to her.
alter table public.admin_prefs add column if not exists live_off boolean not null default false;
alter table public.admin_prefs add column if not exists doors jsonb;
-- Translations of a line, kept so that they are made only once: {"pl": "...", "it": "..."}.
alter table public.live_lines add column if not exists tr jsonb;

-- Who can read cards at the table: the astrologers (also as a second role), whoever has «Reads at the live table», the administrators.
create or replace function public.live_tell_team(t public.live_tables, p_who text, p_from uuid) returns void language plpgsql security definer set search_path to '' as $f$
declare v_ask boolean := t.status = 'ask'; v_q text := left(coalesce(t.state ->> 'q', ''), 140); v_when text := to_char(t.at at time zone 'Europe/Warsaw', 'DD/MM, HH24:MI');
begin
  insert into public.notifications (user_id, kind, title, body, href, icon)
  select f.id, 'staff',
    case when v_ask then jsonb_build_object('pl', 'Prośba o termin przy stole na żywo', 'en', 'Somebody asks for a time at the live table', 'it', 'Richiesta di un orario al tavolo dal vivo')
      else jsonb_build_object('pl', 'Ktoś czeka przy stole na żywo', 'en', 'Somebody is waiting at the live table', 'it', 'Qualcuno aspetta al tavolo dal vivo') end,
    (select jsonb_build_object('pl', x, 'en', x, 'it', x) from (select concat_ws(' · ', p_who, case when v_ask then v_when end, nullif(v_q, '')) x) y),
    '/desk/reader/live' || case when v_ask then '' else '?t=' || t.code end, 'tarot'
  from public.profiles f left join public.staff_cards c on c.user_id = f.id left join public.admin_prefs a on a.user_id = f.id
  where not coalesce(f.blocked, false) and f.id is distinct from p_from and not coalesce(a.live_off, false)
    and (f.role in ('admin', 'astrologer') or 'reader' = any (coalesce(f.desks, '{}')) or (f.role <> 'customer' and coalesce(c.live, false)))
  limit 50;
exception when others then raise warning 'live_tell_team: %', sqlerrm; -- a notice must never stop a table from opening
end $f$;
revoke all on function public.live_tell_team(public.live_tables, text, uuid) from public, anon, authenticated;

-- What was on the table, question by question, to be kept with the reading (the table itself is deleted after 60 days).
create or replace function public.live_kept(t public.live_tables) returns jsonb language sql stable set search_path to '' as $f$
  select coalesce(t.state -> 'past', '[]'::jsonb) || jsonb_strip_nulls(jsonb_build_object('n', (t.state ->> 'n')::int, 'spread', t.state ->> 'spread', 'deck', t.state ->> 'deck', 'topic', t.state ->> 'topic', 'q', t.state ->> 'q', 'cards', coalesce(t.state -> 'cards', '[]'::jsonb), 'extra', t.state -> 'extra'));
$f$;
revoke all on function public.live_kept(public.live_tables) from public, anon, authenticated;

create or replace function public.live_view(t public.live_tables, p_side text, p_after bigint default 0)
returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object('id', t.id, 'code', t.code, 'kind', t.kind, 'status', t.status, 'room', t.room, 'side', p_side, 'lang', t.lang, 'state', t.state, 'at', t.at,
    'created', t.created_at, 'opened', t.opened_at, 'closed', t.closed_at, 'reading', t.reading_id, 'guest_in', coalesce((t.state ->> 'guest_in')::boolean, false),
    'own', p_side = 'reader' and t.host = auth.uid(), 'note', case when p_side = 'reader' then t.note end, 'now', now(),
    'reader', (select jsonb_build_object('name', coalesce(nullif(s.name, ''), 'House of Venus'), 'photo', s.photo, 'titles', s.titles, 'bio', s.bio) from (select 1) x left join public.staff_cards s on s.user_id = t.reader where t.reader is not null),
    'lines', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'side', l.side, 'card', l.card, 'body', l.body, 'at', l.at, 'edited', l.edited_at is not null, 'round', l.round, 'mark', l.mark, 'tr', l.tr,
        'by', case when l.side = 'reader' then (select nullif(s.name, '') from public.staff_cards s where s.user_id = coalesce(l.author, t.reader)) end) order by l.id)
      from public.live_lines l where l.table_id = t.id and (l.id > p_after or l.edited_at > now() - interval '30 seconds')), '[]'::jsonb));
$f$;

create or replace function public.live_new(p_kind text, p_state jsonb, p_lang text default 'pl'::text, p_for uuid default null::uuid, p_at timestamp with time zone default null::timestamp with time zone)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_uid uuid := auth.uid(); t public.live_tables; v_code text; v_team boolean := public.can_read_cards(); s jsonb; v_n int; v_who text; v_ask boolean := coalesce((p_state ->> 'ask')::boolean, false);
begin
  if p_kind not in ('reader','two') then raise exception 'kind'; end if;
  if not public.feature_on(case p_kind when 'two' then 'fourHands' else 'liveTable' end) and not v_team then raise exception 'off'; end if;
  if p_kind = 'reader' and v_uid is null then raise exception 'auth_required'; end if;
  if p_for is not null and not v_team then raise exception 'not_allowed'; end if;
  if length(coalesce(p_state, '{}')::text) > 6000 then raise exception 'too_long'; end if;
  v_n := coalesce((p_state ->> 'n')::int, 3);
  if v_n < 1 or v_n > 20 then raise exception 'spread'; end if;
  if v_ask then
    if p_kind <> 'reader' or p_for is not null then raise exception 'kind'; end if;
    if not public.feature_on('liveAsk') then raise exception 'off'; end if;
    if p_at is null or p_at < now() + interval '20 minutes' or p_at > now() + interval '90 days' then raise exception 'when'; end if;
    if exists (select 1 from public.live_tables where host = v_uid and kind = 'reader' and status = 'ask') then raise exception 'already'; end if;
  elsif p_kind = 'reader' and p_for is null and exists (select 1 from public.live_tables where host = v_uid and kind = 'reader' and status in ('wait','open')) then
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
  insert into public.live_tables (code, kind, host, lang, state, at, reader, is_test, status)
  values (v_code, p_kind, coalesce(p_for, v_uid), case when p_lang in ('pl','en','it') then p_lang else 'pl' end, s, p_at, case when p_for is not null then v_uid end, coalesce(public.is_tester(coalesce(p_for, v_uid), 'site'), false), case when v_ask then 'ask' else 'wait' end)
  returning * into t;
  if p_for is not null then
    perform public.notify(p_for, 'live', jsonb_build_object('pl', 'Zapraszamy do stołu na żywo', 'en', 'You are invited to a live table', 'it', 'Ti aspettiamo al tavolo dal vivo'),
      jsonb_build_object('pl', 'Wybierasz karty, a czytanie powstaje na Twoich oczach.', 'en', 'You choose the cards and the reading is written before your eyes.', 'it', 'Scegli le carte e la lettura nasce davanti ai tuoi occhi.'), '/tarot/live/' || v_code, 'tarot');
    return public.live_view(t, 'reader') || jsonb_build_object('key', t.reader_key);
  end if;
  if p_kind = 'reader' then
    v_who := coalesce((select nullif(full_name, '') from public.profiles where id = v_uid), 'House of Venus');
    perform public.admin_event('live', v_who, '/desk/reader/live' || case when v_ask then '' else '?t=' || v_code end);
    perform public.live_tell_team(t, v_who, v_uid);
  end if;
  return public.live_view(t, 'host') || jsonb_build_object('key', t.host_key);
end $function$;

create or replace function public.live_join(p_code text, p_name text default null, p_key uuid default null, p_as text default null)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v_uid uuid := auth.uid(); t public.live_tables; v_side text;
begin
  select * into t from public.live_tables where code = upper(trim(coalesce(p_code, ''))) for update;
  if not found then return null; end if;
  if p_as = 'reader' then
    -- From the panel: only the person who reads, whatever this browser remembers and also when she opened the table herself to try it.
    if t.kind <> 'reader' or not public.can_read_cards() then return jsonb_build_object('full', true, 'kind', t.kind, 'status', t.status); end if;
    if t.reader is null then update public.live_tables set reader = v_uid where id = t.id returning * into t; end if;
    if t.reader = v_uid or public.is_admin() then v_side := 'reader'; end if;
  else
    -- A kept key counts only for whoever the seat belongs to: another account in the same browser does not inherit it.
    v_side := public.live_side(t, p_key);
    if (v_side = 'host' and t.host is not null and t.host is distinct from v_uid) or (v_side = 'guest' and t.guest is not null and t.guest is distinct from v_uid) or v_side = 'reader' then v_side := null; end if;
    if v_side is null and v_uid is not null then v_side := case when t.host = v_uid then 'host' when t.guest = v_uid then 'guest' end; end if;
    if v_side is null and t.kind = 'reader' and public.can_read_cards() then
      -- The client's page sends whoever reads to her panel (p_as 'client'); a page opened before this update still sits her down.
      if p_as = 'client' then return jsonb_build_object('full', true, 'desk', true, 'kind', t.kind, 'status', t.status); end if;
      if t.reader is null then update public.live_tables set reader = v_uid where id = t.id returning * into t; end if;
      if t.reader = v_uid or public.is_admin() then v_side := 'reader'; end if;
    end if;
    if v_side is null and t.kind = 'two' and t.status in ('wait','open') and not coalesce((t.state ->> 'guest_in')::boolean, false) then
      update public.live_tables set guest = v_uid, status = 'open', opened_at = coalesce(opened_at, now()),
        state = jsonb_set(state || '{"guest_in": true}', '{names,guest}', to_jsonb(coalesce(left(nullif(trim(p_name), ''), 40), ''))) where id = t.id returning * into t;
      v_side := 'guest';
    end if;
  end if;
  if v_side is null then return jsonb_build_object('full', true, 'kind', t.kind, 'status', t.status); end if;
  if v_side = 'reader' and t.status = 'wait' then
    update public.live_tables set status = 'open', opened_at = now() where id = t.id returning * into t;
    -- The person who asked is told that somebody has sat down, and the call to the team is answered for everybody.
    if t.host is distinct from v_uid then
      perform public.notify(t.host, 'live', jsonb_build_object('pl', 'Twój stół na żywo jest otwarty', 'en', 'Your live table is open', 'it', 'Il tuo tavolo dal vivo è aperto'),
        (select jsonb_build_object('pl', x || ' siedzi przy stole i czeka na Ciebie.', 'en', x || ' is at the table and waits for you.', 'it', x || ' è al tavolo e ti aspetta.') from (select coalesce((select nullif(s.name, '') from public.staff_cards s where s.user_id = t.reader), 'House of Venus') x) y), '/tarot/live/' || t.code, 'tarot');
    end if;
    update public.notifications set read_at = now() where kind = 'staff' and href = '/desk/reader/live?t=' || t.code and read_at is null;
  end if;
  if v_side = 'host' and v_uid is not null then update public.notifications set read_at = now() where user_id = v_uid and href = '/tarot/live/' || t.code and read_at is null; end if;
  return public.live_view(t, v_side) || jsonb_build_object('key', case v_side when 'host' then t.host_key when 'guest' then t.guest_key else t.reader_key end);
end $f$;

create or replace function public.live_do(p_id uuid, p_key uuid, p_act text, p jsonb default '{}'::jsonb, p_after bigint default 0)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare t public.live_tables; v_side text; c jsonb; x_ jsonb; v_p int; v_card int; v_lo int; v_hi int; v_max int; v_n int; v_body text; v_own text; v_rid uuid; v_round int;
begin
  select * into t from public.live_tables where id = p_id for update; if not found then raise exception 'missing'; end if;
  v_side := public.live_side(t, p_key); if v_side is null then raise exception 'not_allowed'; end if;
  if t.status = 'closed' and p_act not in ('note') then raise exception 'closed'; end if;
  -- After the reading is handed over the table stays: both see it whole and can still talk, until somebody closes it.
  if t.status = 'done' and p_act not in ('edit','mark','note','line','shut') then raise exception 'closed'; end if;
  if t.status = 'done' and p_act = 'line' then p := p - 'card'; end if;
  c := coalesce(t.state -> 'cards', '[]'::jsonb); x_ := coalesce(t.state -> 'extra', '[]'::jsonb); v_round := jsonb_array_length(coalesce(t.state -> 'past', '[]'::jsonb));
  v_n := (t.state ->> 'n')::int; v_max := v_n * case t.kind when 'two' then 2 else 1 end + case t.kind when 'two' then 1 else 0 end;
  if p_act = 'set' then
    if v_side = 'guest' or jsonb_array_length(c) > 0 then raise exception 'late'; end if;
    if length(p::text) > 3000 then raise exception 'too_long'; end if;
    if coalesce((p ->> 'n')::int, 3) not between 1 and 20 then raise exception 'spread'; end if;
    t.state := t.state || jsonb_strip_nulls(jsonb_build_object('n', (p ->> 'n')::int, 'spread', left(p ->> 'spread', 40), 'deck', left(p ->> 'deck', 60),
      'pool', case when p ->> 'pool' in ('22','78','56') then p ->> 'pool' end, 'topic', left(p ->> 'topic', 40), 'q', left(p ->> 'q', 500), 'rev', (p ->> 'rev')::boolean, 'ready', (p ->> 'ready')::boolean));
  elsif p_act = 'hands' then
    -- Whose hands shuffle and draw: the client's, or, when she asks for it, those of who reads.
    if t.kind <> 'reader' then raise exception 'act'; end if;
    t.state := t.state || jsonb_build_object('hands', case when p ->> 'to' = 'reader' then 'reader' else 'host' end);
  elsif p_act = 'mins' then
    if v_side <> 'reader' then raise exception 'not_allowed'; end if;
    t.state := t.state || jsonb_build_object('mins', least(240, greatest(0, coalesce((p ->> 'mins')::int, 0))));
  elsif p_act = 'more' then
    -- One more card, about one of those on the table or about the whole.
    if v_side <> 'reader' or t.kind <> 'reader' then raise exception 'not_allowed'; end if;
    if (select count(*) from jsonb_array_elements(c) x where (x ->> 'p')::int < v_max) < v_max then raise exception 'early'; end if;
    if jsonb_array_length(x_) >= 5 then raise exception 'too_many'; end if;
    v_body := left(trim(coalesce(p ->> 'why', '')), 120);
    t.state := jsonb_set(t.state, '{extra}', x_ || jsonb_strip_nulls(jsonb_build_object('p', 50 + jsonb_array_length(x_), 'of', case when (p ->> 'of')::int between 0 and v_max - 1 then (p ->> 'of')::int end, 'why', nullif(v_body, ''))));
  elsif p_act = 'pick' then
    v_p := (p ->> 'p')::int;
    if v_p is null or v_p < 0 or not (v_p < v_max or exists (select 1 from jsonb_array_elements(x_) x where (x ->> 'p')::int = v_p)) then raise exception 'place'; end if;
    if v_side = 'reader' and coalesce(t.state ->> 'hands', 'host') <> 'reader' then raise exception 'place'; end if;
    if exists (select 1 from jsonb_array_elements(c) x where (x ->> 'p')::int = v_p) then raise exception 'taken'; end if;
    if t.kind = 'two' then
      v_own := case when v_p = v_max - 1 then 'both' when v_p < v_n then 'host' else 'guest' end;
      if v_own not in ('both', v_side) then raise exception 'place'; end if;
    end if;
    v_lo := case t.state ->> 'pool' when '56' then 23 else 1 end; v_hi := case t.state ->> 'pool' when '22' then 22 else 78 end;
    select g into v_card from generate_series(v_lo, v_hi) g where not exists (select 1 from jsonb_array_elements(c) x where (x ->> 'c')::int = g) order by extensions.gen_random_uuid() limit 1;
    if v_card is null then raise exception 'empty'; end if;
    t.state := jsonb_set(t.state, '{cards}', c || jsonb_build_object('p', v_p, 'c', v_card, 'r', coalesce((t.state ->> 'rev')::boolean, true) and random() < 0.33, 'by', v_side, 'up', false));
  elsif p_act = 'turn' then
    v_p := (p ->> 'p')::int;
    t.state := jsonb_set(t.state, '{cards}', coalesce((select jsonb_agg(case when (x ->> 'p')::int = v_p and (t.kind = 'reader' or x ->> 'by' = v_side or v_p = v_max - 1) then x || '{"up": true}' else x end order by o) from jsonb_array_elements(c) with ordinality a(x, o)), '[]'::jsonb));
  elsif p_act = 'round' then
    -- A new question at the same table: what was on it is kept, with its words.
    if v_side <> 'reader' or t.kind <> 'reader' or jsonb_array_length(c) = 0 then raise exception 'not_allowed'; end if;
    if v_round >= 5 then raise exception 'too_many'; end if;
    t.state := (t.state - 'extra' - 'q' - 'ready') || jsonb_build_object('cards', '[]'::jsonb, 'past', coalesce(t.state -> 'past', '[]'::jsonb) || jsonb_strip_nulls(jsonb_build_object('n', v_n, 'spread', t.state ->> 'spread', 'deck', t.state ->> 'deck', 'topic', t.state ->> 'topic', 'q', t.state ->> 'q', 'cards', c, 'extra', t.state -> 'extra')));
    if length(trim(coalesce(p ->> 'q', ''))) > 0 then t.state := t.state || jsonb_build_object('q', left(trim(p ->> 'q'), 500)); end if;
  elsif p_act = 'line' then
    v_body := left(trim(coalesce(p ->> 'body', '')), 4000); if v_body = '' then raise exception 'empty'; end if;
    if (select count(*) from public.live_lines where table_id = t.id) >= 500 then raise exception 'too_many'; end if;
    insert into public.live_lines (table_id, side, card, body, round) values (t.id, v_side, (p ->> 'card')::smallint, v_body, v_round);
  elsif p_act = 'mark' then
    if v_side = 'reader' then raise exception 'not_allowed'; end if;
    update public.live_lines set mark = case when p ->> 'mark' in ('yes','more') then p ->> 'mark' end where id = (p ->> 'id')::bigint and table_id = t.id and side = 'reader';
  elsif p_act = 'note' then
    if v_side <> 'reader' then raise exception 'not_allowed'; end if;
    update public.live_tables set note = nullif(left(coalesce(p ->> 'body', ''), 8000), '') where id = t.id returning * into t;
    return public.live_view(t, v_side, coalesce(p_after, 0));
  elsif p_act = 'edit' then
    v_body := left(trim(coalesce(p ->> 'body', '')), 4000);
    if v_body = '' then delete from public.live_lines where id = (p ->> 'id')::bigint and table_id = t.id and side = v_side;
    else update public.live_lines set body = v_body, edited_at = now() where id = (p ->> 'id')::bigint and table_id = t.id and side = v_side; end if;
  elsif p_act = 'shut' then
    if t.kind <> 'reader' or t.status <> 'done' then raise exception 'act'; end if;
    t.status := 'closed';
  elsif p_act = 'end' then
    if t.kind = 'reader' and v_side = 'host' then
      update public.live_tables set status = 'closed', closed_at = now() where id = t.id returning * into t;
      update public.notifications set read_at = now() where kind = 'staff' and href = '/desk/reader/live?t=' || t.code and read_at is null;
    elsif t.kind = 'reader' then
      v_body := left(trim(coalesce(p ->> 'body', '')), 60000);
      if length(v_body) >= 20 and t.host is not null then
        perform set_config('hov.no_mail', '1', true);
        insert into public.readings (user_id, kind, status, currency, price, subject, body, body_at, written_by, is_test)
        select t.host, 'tarot', 'paid', 'PLN', 0, jsonb_strip_nulls(jsonb_build_object('name', p2.full_name, 'date', p2.birth_date::text, 'lang', t.lang, 'live', t.code, 'question', t.state ->> 'q')) || jsonb_build_object('table', public.live_kept(t)), v_body, now(), t.reader, t.is_test
        from public.profiles p2 where p2.id = t.host returning id into v_rid;
        perform set_config('hov.no_mail', '', true);
        if v_rid is not null then
          perform public.notify(t.host, 'reading', jsonb_build_object('pl', 'Twój odczyt jest gotowy', 'en', 'Your reading is ready', 'it', 'La tua lettura è pronta'),
            jsonb_build_object('pl', 'Karty i słowa ze stołu na żywo czekają na Twoim koncie.', 'en', 'The cards and the words of the live table are in your account.', 'it', 'Le carte e le parole del tavolo dal vivo sono nel tuo account.'), '/readings/view/' || v_rid, 'reading');
          begin perform public.mail_event('reading_ready', v_rid::text); exception when others then raise warning 'live mail: %', sqlerrm; end;
        end if;
      end if;
      t.status := 'done'; t.reading_id := v_rid; t.closed_at := now();
    else
      t.status := 'done'; t.closed_at := now();
    end if;
  else raise exception 'act'; end if;
  update public.live_tables set state = t.state, status = t.status, reading_id = t.reading_id, closed_at = t.closed_at where id = t.id returning * into t;
  return public.live_view(t, v_side, coalesce(p_after, 0));
end $function$;

-- The table left open after the reading closes by itself after twelve hours.
create or replace function public.live_tidy() returns void language sql security definer set search_path to '' as $f$
  update public.live_tables set status = 'closed' where kind = 'reader' and status = 'done' and closed_at < now() - interval '12 hours';
$f$;
revoke all on function public.live_tidy() from public, anon, authenticated;
do $c$ begin if exists (select 1 from pg_catalog.pg_namespace where nspname = 'cron') then perform cron.schedule('hov-live-tidy', '17 * * * *', 'select public.live_tidy()'); end if; end $c$;

-- What waits in each panel: for the readers also which table, so that the door opens on it.
create or replace function public.live_calls() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if auth.uid() is null or not public.can_read_cards() then return '{}'::jsonb; end if;
  return jsonb_build_object(
    'asks', (select count(*) from public.live_tables where kind = 'reader' and status = 'ask' and at > now()),
    'wait', coalesce((select jsonb_agg(jsonb_build_object('code', t.code, 'who', coalesce(nullif(p.full_name, ''), 'House of Venus'), 'since', t.created_at) order by t.created_at) from public.live_tables t left join public.profiles p on p.id = t.host
      where t.kind = 'reader' and t.status = 'wait' and (t.at is null or t.at < now() + interval '30 minutes') and t.created_at > now() - interval '1 day'), '[]'::jsonb),
    'open', coalesce((select jsonb_agg(jsonb_build_object('code', t.code, 'who', coalesce(nullif(p.full_name, ''), 'House of Venus'), 'mine', t.reader = auth.uid()) order by t.opened_at desc) from public.live_tables t left join public.profiles p on p.id = t.host
      where t.kind = 'reader' and t.status in ('open', 'done') and coalesce(t.opened_at, t.created_at) > now() - interval '12 hours'), '[]'::jsonb));
end $f$;
revoke all on function public.live_calls() from public, anon;
grant execute on function public.live_calls() to authenticated, service_role;

-- A translated line, written only by the function that translates.
create or replace function public.live_line_tr(p_line bigint, p_lang text, p_text text) returns void language sql security definer set search_path to '' as $f$
  update public.live_lines set tr = coalesce(tr, '{}'::jsonb) || jsonb_build_object(p_lang, left(p_text, 6000)) where id = p_line and p_lang in ('pl','en','it');
$f$;
revoke all on function public.live_line_tr(bigint, text, text) from public, anon, authenticated;
grant execute on function public.live_line_tr(bigint, text, text) to service_role;

-- The phone: what is happening at a live table rings on every device that has been switched on, like the reminders asked for.
do $p$ declare d text; begin
  d := pg_get_functiondef('public.push_send()'::regprocedure);
  if position('''live''' in d) = 0 then execute replace(d, 'f.kind in (''reminder'', ''staff'')', 'f.kind in (''reminder'', ''staff'', ''live'')'); end if;
  d := pg_get_functiondef('public.notifications_pause()'::regprocedure);
  if position('''live''' in d) = 0 then execute replace(d, 'not in (''order'', ', 'not in (''live'', ''order'', '); end if;
  -- The team is told above, directly: without this the people who had ticked «live» would hear it twice.
  d := pg_get_functiondef('public.staff_push()'::regprocedure);
  if position('new.kind = ''live''' in d) = 0 then execute replace(d, 'if not public.feature_on(''staffPush'') then return new; end if;', 'if not public.feature_on(''staffPush'') or new.kind = ''live'' then return new; end if;'); end if;
end $p$;

-- The readings already given at a live table get their cards back.
update public.readings r set subject = r.subject || jsonb_build_object('table', public.live_kept(t)) from public.live_tables t where t.reading_id = r.id and not (r.subject ? 'table');

commit;
notify pgrst, 'reload schema';
select 'OK: database aggiornato' as esito;
