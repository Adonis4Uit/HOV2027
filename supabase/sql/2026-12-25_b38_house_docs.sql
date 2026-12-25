-- C49: the documents of the purchases. A private folder only administrators can open, and the list of the files beside each purchase and supplier.
insert into storage.buckets (id, name, public, file_size_limit) values ('house-docs', 'house-docs', false, 20971520) on conflict (id) do update set public = false;
drop policy if exists "house docs: admin" on storage.objects;
create policy "house docs: admin" on storage.objects for all to authenticated using (bucket_id = 'house-docs' and (select public.is_admin())) with check (bucket_id = 'house-docs' and (select public.is_admin()));
alter table public.piece_sources add column if not exists docs jsonb not null default '[]';
alter table public.suppliers add column if not exists docs jsonb not null default '[]';
