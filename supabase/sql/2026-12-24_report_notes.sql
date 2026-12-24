-- 24/12/2026, owner's request: «Explain it simply» and the questions stay saved in the report; everything is in the diary of the AI part.
alter table public.gen_questions add column if not exists kind text not null default 'ask' check (kind in ('ask','explain'));
alter table public.gen_questions add column if not exists folded boolean not null default false;
alter table public.gen_questions drop constraint gen_questions_question_check;
alter table public.gen_questions add constraint gen_questions_question_check check (kind = 'explain' or (char_length(question) between 5 and 400));
create index if not exists gen_questions_order on public.gen_questions (order_id, created_at);
-- Fold, open or delete one's own note. Deleting also takes the words out of the diary; the numbers (model, time, tokens) stay.
create or replace function public.gen_note(p_id uuid, p_do text) returns boolean language plpgsql security definer set search_path to '' as $$
declare u uuid := auth.uid();
begin
  if u is null or p_do not in ('fold', 'open', 'delete') then return false; end if;
  if p_do = 'delete' then
    delete from public.gen_questions where id = p_id and user_id = u and status = 'ready';
    if not found then return false; end if;
    update public.gen_events set detail = (detail - 'part' - 'question' - 'answer' - 'raw' - 'system') || '{"erased": true}'::jsonb where step in ('ask', 'explain') and detail ->> 'note' = p_id::text;
    return true;
  end if;
  update public.gen_questions set folded = (p_do = 'fold') where id = p_id and user_id = u;
  return found;
end $$;
revoke all on function public.gen_note(uuid, text) from public, anon;
grant execute on function public.gen_note(uuid, text) to authenticated;
-- The questions of the last day are counted without the explanations.
do $$ declare f text; begin
  f := pg_get_functiondef('public.gen_ask(uuid,text,text)'::regprocedure);
  if position('kind = ''ask''' in f) = 0 then
    f := replace(f, 'where user_id = u and created_at > now() - interval ''1 day''', 'where user_id = u and kind = ''ask'' and created_at > now() - interval ''1 day''');
    execute f;
  end if;
end $$;
-- The explanations already asked come back to their owners.
insert into public.gen_questions (order_id, user_id, kind, quote, question, answer, status, credits, created_at, updated_at)
select e.order_id, o.user_id, 'explain', left(e.detail ->> 'part', 3000), '', e.detail ->> 'answer', 'ready', 0, e.at, e.at
from public.gen_events e join public.gen_orders o on o.id = e.order_id
where e.step = 'explain' and e.level = 'ok' and coalesce(e.detail ->> 'answer', '') <> '' and coalesce(e.detail ->> 'part', '') <> '' and o.user_id is not null
  and not exists (select 1 from public.gen_questions q where q.order_id = e.order_id and q.kind = 'explain' and q.answer = e.detail ->> 'answer');
-- …and the diary knows which note each one became (so that deleting it also takes the words out).
update public.gen_events e set detail = e.detail || jsonb_build_object('note', q.id) from public.gen_questions q
where e.step = 'explain' and e.level = 'ok' and q.order_id = e.order_id and q.kind = 'explain' and q.answer = e.detail ->> 'answer' and e.detail ->> 'note' is null;
