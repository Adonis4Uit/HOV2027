-- Applied on 22/12/2026 (session 39, night): migration ai_live. A row while a model answers (written by the AI functions).
create table public.ai_live (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  src text not null check (char_length(src) <= 40),
  kind text not null check (char_length(kind) <= 80),
  model text not null,
  provider text,
  max_tokens integer,
  prompt_chars integer,
  wait_s integer,
  user_id uuid references public.profiles(id) on delete cascade,
  order_id uuid references public.gen_orders(id) on delete cascade
);
create index ai_live_at on public.ai_live (at);
create index ai_live_user on public.ai_live (user_id);
create index ai_live_order on public.ai_live (order_id);
alter table public.ai_live enable row level security;
revoke all on public.ai_live from anon, authenticated;
grant select on public.ai_live to authenticated;
create policy "staff read ai live" on public.ai_live for select to authenticated using ((select public.is_staff()));
