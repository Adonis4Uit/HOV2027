-- Applied 20/12/2026 as migration «gen_set_files_list».
-- Which built-in set pictures exist in the public bucket «media» (gen/v1, gen/v3, gen/hero). The site uses it to never
-- show a broken set picture. Storage has no SELECT policy for visitors, so listing the folders with the public key
-- returned nothing and every slot fell back to the classic picture (the chosen set was ignored on the site).
-- Only names of public files under gen/ are returned.
create or replace function public.gen_set_files()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select substr(o.name, 5) from storage.objects o
  where o.bucket_id = 'media' and (o.name like 'gen/v1/%' or o.name like 'gen/v3/%' or o.name like 'gen/hero/%' or o.name like 'gen/extra/%'); -- gen/extra added 20/12 (migration gen_set_files_extra)
$$;
revoke all on function public.gen_set_files() from public;
grant execute on function public.gen_set_files() to anon, authenticated;
