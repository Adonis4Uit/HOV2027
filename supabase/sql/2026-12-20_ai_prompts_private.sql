-- Session 29: private prompts + «Private mode for the other admins» (Master options). Applied 20/12 11:05 as migration ai_prompts_private_master.
alter table public.ai_prompts add column if not exists private boolean not null default false;
create or replace function public.private_allowed() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_super() or coalesce((select (value->>'priv')::boolean from public.site_settings where key = 'master'), true)
$$;
revoke all on function public.private_allowed() from public;
grant execute on function public.private_allowed() to authenticated;
drop policy if exists ai_prompts_staff on public.ai_prompts;
create policy ai_prompts_read on public.ai_prompts for select using (public.is_staff() and (not private or created_by = auth.uid() or public.is_super()));
create policy ai_prompts_insert on public.ai_prompts for insert with check (public.is_staff() and (not private or (created_by = auth.uid() and public.private_allowed())));
create policy ai_prompts_update on public.ai_prompts for update using (public.is_staff() and (not private or created_by = auth.uid() or public.is_super())) with check (public.is_staff() and (not private or ((created_by = auth.uid() or public.is_super()) and public.private_allowed())));
create policy ai_prompts_delete on public.ai_prompts for delete using (public.is_staff() and (not private or created_by = auth.uid() or public.is_super()));
update public.ai_prompts set private = true where prompt ilike '%nude%' or prompt ilike '%naked%';
