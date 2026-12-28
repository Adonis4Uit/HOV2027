-- N100 (28/12/2026): at the live table the person who reads is always called by name. Without a card of her own the name of the profile is used
-- (before: «House of Venus»); the reader also sees the picture of the client. Safe to run twice.
create or replace function public.staff_name(p uuid) returns text language sql stable security definer set search_path to '' as $f$
  select coalesce((select nullif(trim(s.name), '') from public.staff_cards s where s.user_id = p), (select nullif(trim(x.full_name), '') from public.profiles x where x.id = p), 'House of Venus');
$f$;
revoke all on function public.staff_name(uuid) from public, anon, authenticated;

do $do$
declare f record; d text; n text;
begin
  for f in select p.oid, p.proname from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname in ('live_view', 'live_join', 'live_mine') loop
    d := pg_get_functiondef(f.oid); n := d;
    n := replace(n, $a$coalesce((select nullif(s.name, '') from public.staff_cards s where s.user_id = t.reader), 'House of Venus')$a$, 'public.staff_name(t.reader)');
    if f.proname = 'live_view' then
      n := replace(n, $a$coalesce(nullif(s.name, ''), 'House of Venus')$a$, 'public.staff_name(t.reader)');
      n := replace(n, $a$then (select nullif(s.name, '') from public.staff_cards s where s.user_id = coalesce(l.author, t.reader)) end$a$, 'then public.staff_name(coalesce(l.author, t.reader)) end');
      if position('''face''' in n) = 0 then
        n := replace(n, $a$'note', case when p_side = 'reader' then t.note end,$a$, $a$'note', case when p_side = 'reader' then t.note end, 'face', case when p_side = 'reader' then (select left(u.raw_user_meta_data ->> 'avatar', 500) from auth.users u where u.id = t.host) end,$a$);
      end if;
    end if;
    if n <> d then execute n; end if;
  end loop;
end $do$;

select case when (select count(*) from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname in ('live_view', 'live_join', 'live_mine') and p.prosrc like '%staff_name(t.reader)%') = 3
  and (select prosrc like '%''face''%' from pg_proc where oid = 'public.live_view'::regproc) then 'OK: database aggiornato' else 'ATTENZIONE: manca qualcosa' end as risultato;
