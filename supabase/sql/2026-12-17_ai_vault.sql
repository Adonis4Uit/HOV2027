-- AI private vault and studio gate (session 21, 2026-12-17).
-- ai_images.private: a private image lives in the Storage bucket `ai-private` (not public) and is never listed with the
-- others: only the Edge Function hov-ai (service role) reads it, for the owners of the vault and after the vault password.
-- ai_vault: passwords (salt + sha256, never the text) and the owners. RLS on and NO policy: only the service role reads it.
-- The rows of ai_vault are created by hand (not in this file): keys `vault` {salt, hash, owners: [emails]} and `gate` {salt, hash}.

alter table public.ai_images add column if not exists private boolean not null default false;
create index if not exists ai_images_private_idx on public.ai_images (private, created_at desc);

drop policy if exists ai_images_staff_select on public.ai_images;
drop policy if exists ai_images_staff_insert on public.ai_images;
drop policy if exists ai_images_staff_update on public.ai_images;
drop policy if exists ai_images_staff_delete on public.ai_images;
create policy ai_images_staff_select on public.ai_images for select using (public.is_staff() and not private);
create policy ai_images_staff_insert on public.ai_images for insert with check (public.is_staff() and not private);
create policy ai_images_staff_update on public.ai_images for update using (public.is_staff() and not private) with check (public.is_staff() and not private);
create policy ai_images_staff_delete on public.ai_images for delete using (public.is_staff() and not private);

create table if not exists public.ai_vault (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.ai_vault enable row level security;
revoke all on public.ai_vault from anon, authenticated;

insert into storage.buckets (id, name, public) values ('ai-private', 'ai-private', false) on conflict (id) do update set public = false;
