-- Private vault: the second copy of an image (Supabase ↔ site server) kept as a backup.
alter table public.ai_images add column if not exists backup text;
