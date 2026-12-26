-- House of Venus · N91b (26/12/2026): at the live table everybody sits in their own seat. Whoever enters from the astrologer's panel is always the one who reads;
-- the client's page never gives the reader's seat; a seat belongs to the account, not to the browser; every line remembers who wrote it.
-- Safe to run twice. At the end it must say «OK: database aggiornato».
begin;

alter table public.live_lines add column if not exists author uuid references public.profiles(id) on delete set null;

create or replace function public.live_view(t public.live_tables, p_side text, p_after bigint default 0)
returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object('id', t.id, 'code', t.code, 'kind', t.kind, 'status', t.status, 'room', t.room, 'side', p_side, 'lang', t.lang, 'state', t.state, 'at', t.at,
    'created', t.created_at, 'opened', t.opened_at, 'closed', t.closed_at, 'reading', t.reading_id, 'guest_in', coalesce((t.state ->> 'guest_in')::boolean, false),
    'own', p_side = 'reader' and t.host = auth.uid(),
    'reader', (select jsonb_build_object('name', coalesce(nullif(s.name, ''), 'House of Venus'), 'photo', s.photo, 'titles', s.titles, 'bio', s.bio) from (select 1) x left join public.staff_cards s on s.user_id = t.reader where t.reader is not null),
    'lines', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'side', l.side, 'card', l.card, 'body', l.body, 'at', l.at, 'edited', l.edited_at is not null,
        'by', case when l.side = 'reader' then (select nullif(s.name, '') from public.staff_cards s where s.user_id = coalesce(l.author, t.reader)) end) order by l.id)
      from public.live_lines l where l.table_id = t.id and (l.id > p_after or l.edited_at > now() - interval '30 seconds')), '[]'::jsonb));
$f$;

drop function if exists public.live_join(text, text, uuid);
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
  if v_side = 'reader' and t.status = 'wait' then update public.live_tables set status = 'open', opened_at = now() where id = t.id returning * into t; end if;
  return public.live_view(t, v_side) || jsonb_build_object('key', case v_side when 'host' then t.host_key when 'guest' then t.guest_key else t.reader_key end);
end $f$;
revoke all on function public.live_join(text, text, uuid, text) from public;
grant execute on function public.live_join(text, text, uuid, text) to anon, authenticated, service_role;

-- Who wrote a line.
create or replace function public.live_line_author() returns trigger language plpgsql security definer set search_path to '' as $f$
begin new.author := auth.uid(); return new; end $f$;
revoke all on function public.live_line_author() from public, anon, authenticated;
drop trigger if exists live_line_author on public.live_lines;
create trigger live_line_author before insert on public.live_lines for each row execute function public.live_line_author();

-- The super administrator reads too: her card is ready for the live table, with all the titles.
insert into public.staff_cards (user_id, name) select id, left(coalesce(full_name, ''), 80) from public.profiles where super on conflict (user_id) do nothing;
update public.staff_cards set live = true, titles = case when cardinality(titles) = 0 then array['astrologer','tarot','numerology','matrix'] else titles end where user_id in (select id from public.profiles where super);

commit;
select 'OK: database aggiornato' as esito;
