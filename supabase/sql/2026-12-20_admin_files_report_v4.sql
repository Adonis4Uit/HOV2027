-- v4: the light copies «name.light.webp» count as used when their main picture is used.
CREATE OR REPLACE FUNCTION public.admin_files_report(p_bucket text, p_keep text[] DEFAULT '{}'::text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'storage', 'pg_temp'
AS $function$
declare blob text; res jsonb;
begin
  if not public.has_role(array['admin']::public.app_role[]) then raise exception 'forbidden'; end if;
  if p_bucket not in ('media', 'social') then raise exception 'bucket'; end if;
  -- Everything that may point to a file of the bucket.
  select concat_ws(' ',
    (select string_agg(value::text, ' ') from site_settings),
    (select string_agg(url, ' ') from site_media),
    (select string_agg(images::text || coalesce(audio_url, ''), ' ') from products),
    (select string_agg(coalesce(cover, ''), ' ') from articles),
    (select string_agg(coalesce(image, ''), ' ') from auctions),
    (select string_agg(coalesce(image, ''), ' ') from looks),
    (select string_agg(coalesce(image, ''), ' ') from order_items),
    (select string_agg(coalesce(avatar_url, '') || ' ' || coalesce(cover_url, ''), ' ') from community_profiles),
    (select string_agg(coalesce(icon, '') || ' ' || coalesce(image, ''), ' ') from forum_categories),
    (select string_agg(coalesce(image, '') || ' ' || coalesce(url, '') || ' ' || coalesce(media::text, ''), ' ') from social_posts),
    (select string_agg(coalesce(cover, ''), ' ') from tarot_decks),
    (select string_agg(coalesce(url, ''), ' ') from ai_images),
    (select string_agg(coalesce(layout::text, '') || ' ' || coalesce(body, ''), ' ') from gen_orders where layout is not null or body like '%![%'),
    (select string_agg(coalesce(body, ''), ' ') from readings where body is not null),
    array_to_string(p_keep, ' ')
  ) into blob;
  with o as (
    select name, coalesce((metadata->>'size')::bigint, 0) size, coalesce(metadata->>'mimetype', '') mime, metadata->>'eTag' etag, created_at
    from storage.objects where bucket_id = p_bucket and name not like 'trash/%'
  )
  select jsonb_build_object(
    'total', (select jsonb_build_object('count', count(*), 'size', coalesce(sum(size), 0)) from o),
    'folders', coalesce((select jsonb_agg(jsonb_build_object('folder', f, 'count', n, 'size', s) order by s desc) from (select split_part(name, '/', 1) || case when split_part(name, '/', 2) <> '' and name like '%/%/%' then '/' || split_part(name, '/', 2) else '' end f, count(*) n, sum(size) s from o group by 1) x), '[]'::jsonb),
    'types', coalesce((select jsonb_agg(jsonb_build_object('type', t, 'count', n, 'size', s) order by s desc) from (select coalesce(nullif(split_part(mime, '/', 1), ''), 'other') t, count(*) n, sum(size) s from o group by 1) x), '[]'::jsonb),
    'biggest', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'size', size, 'mime', mime) order by size desc) from (select * from o order by size desc limit 40) x), '[]'::jsonb),
    'dups', coalesce((select jsonb_agg(jsonb_build_object('size', size, 'names', names) order by size * (array_length(names, 1) - 1) desc) from (select max(size) size, array_agg(name order by created_at) names from o where etag is not null and name not like 'gen/%' group by etag, size having count(*) > 1 limit 200) x), '[]'::jsonb),
    'unused', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'size', size, 'mime', mime, 'at', created_at) order by size desc) from (select * from o where mime like 'image/%' and strpos(blob, case when name like '%.light.webp' then left(name, length(name) - 11) else name end) = 0 and name not like 'gen/%' order by size desc limit 400) x), '[]'::jsonb),
    'unusedCount', (select count(*) from o where mime like 'image/%' and strpos(blob, case when name like '%.light.webp' then left(name, length(name) - 11) else name end) = 0 and name not like 'gen/%')
  ) into res;
  return res;
end $function$
;
