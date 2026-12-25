-- N68 (25/12/2026): readings in levels. Applied with the connector (migration n68_reading_levels).
-- New paid kinds: a longer tarot and matrix reading, two for numerology, and «talk with your cards» (one row per
-- conversation in app_deep_readings, kind talk). Prices: Admin > HOV APP > Access.
alter table public.app_deep_readings drop constraint if exists app_deep_readings_kind_check;
alter table public.app_deep_readings add constraint app_deep_readings_kind_check
  check (kind in ('matrix', 'compat', 'tarot', 'solar', 'scan', 'tarotplus', 'matrixplus', 'number', 'numberplus', 'talk'));

-- The starting prices, in one place (the same as lib/app-access.ts).
create or replace function public.app_gate_defaults()
returns jsonb language sql immutable set search_path to 'public', 'pg_temp' as $$
  select '{"selfscan":{"mode":"either","cost":10},"scanCompare":{"mode":"either","cost":5},"scanLive":{"mode":"either","cost":8},"scanCouple":{"mode":"either","cost":5},"wardrobeScan":{"mode":"either","cost":3},"scanHistory":{"mode":"free","cost":0},"paletteShop":{"mode":"free","cost":0},"matrix":{"mode":"either","cost":20},"compat":{"mode":"either","cost":10},"tarot":{"mode":"either","cost":5},"natalWheel":{"mode":"either","cost":10},"solarReturn":{"mode":"either","cost":15},"weeklyAudio":{"mode":"premium","cost":0},"course":{"mode":"either","cost":30},"cardStats":{"mode":"premium","cost":0},"voiceReading":{"mode":"free","cost":0},"venusTwin":{"mode":"premium","cost":0},"rituals":{"mode":"free","cost":0},"wallpaper":{"mode":"free","cost":0},"boards":{"mode":"free","cost":0},"deep.matrix":{"mode":"credits","cost":15},"deep.compat":{"mode":"credits","cost":12},"deep.tarot":{"mode":"credits","cost":8},"deep.solar":{"mode":"credits","cost":12},"deep.scan":{"mode":"credits","cost":10},"deep.tarotplus":{"mode":"credits","cost":20},"deep.matrixplus":{"mode":"credits","cost":30},"deep.number":{"mode":"credits","cost":10},"deep.numberplus":{"mode":"credits","cost":22},"deep.talk":{"mode":"credits","cost":2}}'::jsonb
$$;
revoke all on function public.app_gate_defaults() from public, anon, authenticated;

create or replace function public.app_gate(p_kind text)
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
declare k text := left(p_kind, 40); a jsonb; m text; c int; s jsonb; g jsonb; saved boolean; cc text;
begin
  if k like 'area.%' then
    a := (select value from public.site_settings where key = 'app_areas') -> 'rules' -> substr(k, 6);
    m := coalesce(a->>'mode', 'open');
    c := case when (a->>'cost') ~ '^\d{1,6}$' then (a->>'cost')::int else 10 end;
    return jsonb_build_object('mode', case when m in ('open', 'account') then 'free' when m in ('credits', 'premium', 'either') then m else 'closed' end,
      'cost', greatest(0, least(100000, c)));
  end if;
  s := coalesce((select value from public.site_settings where key = 'app_plans'), '{}'::jsonb);
  g := coalesce(s->'gates'->k, public.app_gate_defaults()->k);
  saved := s->'gates' ? k;
  cc := s->'costs'->>k;
  return jsonb_build_object(
    'mode', case when g->>'mode' in ('free', 'premium', 'credits', 'either') then g->>'mode' else 'either' end,
    'cost', greatest(0, least(100000, coalesce(
      case when saved and (g->>'cost') ~ '^\d{1,6}$' then (g->>'cost')::int end,
      case when cc ~ '^\d{1,6}$' then cc::int end,
      case when (g->>'cost') ~ '^\d{1,6}$' then (g->>'cost')::int end, 10))));
end $$;
