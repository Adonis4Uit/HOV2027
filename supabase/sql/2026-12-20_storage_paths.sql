-- Admin › File manager › «Use the files from» (Supabase · Mix · Server): the site compares the files of a public bucket
-- with the copies on its own server to know whether a category really comes from both places («Mix»).
-- Read-only, admins only.
create or replace function public.admin_storage_paths(p_bucket text)
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select o.name from storage.objects o
  where o.bucket_id = p_bucket and p_bucket in ('media', 'social') and public.is_admin()
    and o.name not like '%/.emptyFolderPlaceholder';
$$;
revoke all on function public.admin_storage_paths(text) from public, anon;
grant execute on function public.admin_storage_paths(text) to authenticated;
