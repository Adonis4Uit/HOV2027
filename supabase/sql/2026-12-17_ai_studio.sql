-- AI Studio (session 20, 2026-12-17): chats of the internal chatbot and the image gallery, staff only.
-- ai_chats: each staff member sees only their own chats (folders, pins, settings, messages in jsonb).
-- ai_images: every image made in the studio (shared by the staff), the file lives in Storage media/ai/…

create table if not exists public.ai_chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default '',
  folder text not null default '',
  pinned boolean not null default false,
  settings jsonb not null default '{}'::jsonb,
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ai_chats_user_idx on public.ai_chats (user_id, updated_at desc);
alter table public.ai_chats enable row level security;
create policy ai_chats_own_select on public.ai_chats for select using (user_id = (select auth.uid()) and public.is_staff());
create policy ai_chats_own_insert on public.ai_chats for insert with check (user_id = (select auth.uid()) and public.is_staff());
create policy ai_chats_own_update on public.ai_chats for update using (user_id = (select auth.uid()) and public.is_staff()) with check (user_id = (select auth.uid()));
create policy ai_chats_own_delete on public.ai_chats for delete using (user_id = (select auth.uid()) and public.is_staff());

create table if not exists public.ai_images (
  id uuid primary key default gen_random_uuid(),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  path text not null,
  url text not null,
  prompt text not null default '',
  model text not null default '',
  provider text not null default '',
  params jsonb not null default '{}'::jsonb,
  width int,
  height int,
  favorite boolean not null default false,
  nsfw boolean not null default false,
  album text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists ai_images_created_idx on public.ai_images (created_at desc);
alter table public.ai_images enable row level security;
create policy ai_images_staff_select on public.ai_images for select using (public.is_staff());
create policy ai_images_staff_insert on public.ai_images for insert with check (public.is_staff());
create policy ai_images_staff_update on public.ai_images for update using (public.is_staff()) with check (public.is_staff());
create policy ai_images_staff_delete on public.ai_images for delete using (public.is_staff());
