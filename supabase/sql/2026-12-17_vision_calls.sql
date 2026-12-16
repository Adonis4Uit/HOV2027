-- Applied on 2026-12-17 (Supabase migration "vision_calls"). Log of every AI call (photos and texts).
create table if not exists public.vision_calls (
  id bigserial primary key,
  at timestamptz not null default now(),
  who text,
  user_id uuid,
  kind text not null,
  model text,
  ok boolean not null default false,
  ms integer,
  tokens_in integer,
  tokens_out integer,
  cost_usd numeric(10,6),
  error text
);
create index if not exists vision_calls_who_at on public.vision_calls (who, at desc);
create index if not exists vision_calls_at on public.vision_calls (at desc);
alter table public.vision_calls enable row level security;
create policy vision_calls_staff_read on public.vision_calls for select using (public.is_staff());
