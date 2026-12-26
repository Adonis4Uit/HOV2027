-- House of Venus · N90, part 3 (26/12/2026): shortcuts and favourites also for who only reads the cards, and what the AI wrote, for the weekly marks (F15).
-- Safe to run twice. At the end it must say «OK: database aggiornato».
begin;

-- 1 · Own preferences of the panel: also for the people who have only the readings.
drop policy if exists "admin_prefs_staff" on public.admin_prefs;
create policy "admin_prefs_staff" on public.admin_prefs for all to authenticated
  using (user_id = (select auth.uid()) and ((select public.is_staff()) or (select public.can_read_cards())))
  with check (user_id = (select auth.uid()) and ((select public.is_staff()) or (select public.can_read_cards())));

-- 2 · What the AI wrote for clients in the last days: only for administrators, with no name and no address of the client.
create or replace function public.ai_answers(p_days integer default 35)
returns table (k text, id uuid, nr bigint, at timestamptz, lang text, title text, body text, model text)
language plpgsql stable security definer set search_path to '' as $f$
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  return query
    select 'report'::text, o.id, o.number, o.ready_at, o.lang, coalesce(o.title, o.product), coalesce(o.body_ai, o.body), o.model
      from public.gen_orders o where o.ready_at > now() - make_interval(days => least(greatest(p_days, 1), 120)) and coalesce(o.body_ai, o.body) is not null
    union all
    select 'deep'::text, r.id, null::bigint, r.created_at, r.lang, coalesce(r.title, r.kind), r.body, r.model
      from public.app_deep_readings r where r.created_at > now() - make_interval(days => least(greatest(p_days, 1), 120)) and r.body is not null
    union all
    select 'answer'::text, q.id, null::bigint, q.updated_at, o.lang, q.question, q.answer, o.model
      from public.gen_questions q join public.gen_orders o on o.id = q.order_id where q.updated_at > now() - make_interval(days => least(greatest(p_days, 1), 120)) and q.answer is not null
    order by 4 desc limit 600;
end $f$;
revoke all on function public.ai_answers(integer) from public, anon;
grant execute on function public.ai_answers(integer) to authenticated;

commit;
select 'OK: database aggiornato' as esito;
