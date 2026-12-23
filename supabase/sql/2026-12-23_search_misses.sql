-- Applied on 23/12/2026 (session 39): migration search_misses. A new kind «miss» in site_stats: words searched with no result, daily totals only.
alter table public.site_stats drop constraint if exists site_stats_kind_check;
alter table public.site_stats add constraint site_stats_kind_check check (kind = any (array['view','visit','path','ref','dev','lang','search','miss']));
create or replace function public.track_miss(p_q text) returns void language plpgsql security definer set search_path to '' as $f$
declare d date := (now() at time zone 'Europe/Warsaw')::date; q text := left(lower(trim(regexp_replace(coalesce(p_q, ''), '\s+', ' ', 'g'))), 40);
begin
  if length(q) < 3 or q like '%@%' or q ~ '[0-9]{5,}' or array_length(string_to_array(q, ' '), 1) > 5 then return; end if;
  update public.site_stats set n = n + 1 where day = d and kind = 'miss' and key = q;
  if found then return; end if;
  if (select count(*) from public.site_stats where day = d and kind = 'miss') >= 300 then return; end if;
  insert into public.site_stats (day, kind, key, n) values (d, 'miss', q, 1) on conflict (day, kind, key) do update set n = public.site_stats.n + 1;
end $f$;
revoke all on function public.track_miss(text) from public;
grant execute on function public.track_miss(text) to anon, authenticated;

-- Applied on 23/12/2026 at 18:42, after the owner's yes: migration product_occasions (idea 6, filter by occasion).
alter table public.products add column if not exists occasions text[] not null default '{}';
