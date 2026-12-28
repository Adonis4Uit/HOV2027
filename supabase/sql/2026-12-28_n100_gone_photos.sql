/* House of Venus, 28/12/2026 (N100). When an account is closed, its photographs (face, photos of its cards, looks, reviews) leave
   the storage too, the same night. Accounts joined to another one are left alone: their photographs live on in the other account.
   Safe to run twice. */
create table if not exists public.gone_people (id uuid primary key, gone_at timestamptz not null default now(), cleaned_at timestamptz, files integer);
alter table public.gone_people enable row level security;
revoke all on public.gone_people from anon, authenticated;
comment on table public.gone_people is 'Closed accounts whose photographs still have to leave the storage (hov-clean, every night).';

create or replace function public.gone_person() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if not exists (select 1 from public.account_joins j where j.old_id = old.id and j.status = 'done') then
    insert into public.gone_people (id) values (old.id) on conflict (id) do nothing;
  end if;
  return old;
exception when others then return old; -- closing an account never fails because of this
end $f$;
revoke all on function public.gone_person() from public, anon, authenticated;
drop trigger if exists gone_person on public.profiles;
create trigger gone_person after delete on public.profiles for each row execute function public.gone_person();

create or replace function public.gone_people_tick() returns integer language plpgsql security definer set search_path to '' as $f$
declare v_key text; n integer;
begin
  select count(*) into n from public.gone_people where cleaned_at is null;
  delete from public.gone_people where cleaned_at < now() - interval '90 days';
  if n = 0 then return 0; end if;
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'hov_mail_key';
  if v_key is null then return 0; end if;
  perform net.http_post(url := 'https://kwtphyuywrnlxulanqsd.supabase.co/functions/v1/hov-clean',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hov-key', v_key), body := '{}'::jsonb);
  return n;
end $f$;
revoke all on function public.gone_people_tick() from public, anon, authenticated;
do $$ begin perform cron.unschedule('hov-gone-photos'); exception when others then null; end $$;
select cron.schedule('hov-gone-photos', '17 4 * * *', 'select public.gone_people_tick()');
notify pgrst, 'reload schema';
select 'OK: database aggiornato' as risultato;
