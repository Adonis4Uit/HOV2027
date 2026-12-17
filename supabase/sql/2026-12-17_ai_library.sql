-- House of Venus — AI library: uploaded photos next to generated images, and the prompt archive (additive).
alter table public.ai_images add column if not exists kind text not null default 'gen';   -- gen | upload | edit
alter table public.ai_images add column if not exists source text;                          -- chat | images | mini | studio | lab
alter table public.ai_images add column if not exists tags text[] not null default '{}';
create index if not exists ai_images_kind_at on public.ai_images (kind, created_at desc);

create table if not exists public.ai_prompts (
  id uuid primary key default gen_random_uuid(),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  title text not null default '',
  prompt text not null default '',
  negative text not null default '',
  kind text not null default 'image',            -- image | text | video | chat | vision
  model text not null default '',
  params jsonb not null default '{}',
  tags text[] not null default '{}',
  collection text not null default '',
  favorite boolean not null default false,
  rating smallint,
  notes text not null default '',
  refs jsonb not null default '[]',              -- reference images [{id,url}]
  results jsonb not null default '[]',           -- images made with it [{id,url}]
  versions jsonb not null default '[]',          -- earlier texts [{prompt,negative,at}]
  uses int not null default 0,
  source text not null default '',               -- studio | chat | mini | manual | import
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ai_prompts enable row level security;
drop policy if exists ai_prompts_staff on public.ai_prompts;
create policy ai_prompts_staff on public.ai_prompts for all using (public.is_staff()) with check (public.is_staff());
create index if not exists ai_prompts_updated on public.ai_prompts (updated_at desc);
