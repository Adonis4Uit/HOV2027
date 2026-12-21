-- AI keys pasted in the admin (Admin › AI › Providers & keys), next to the Supabase function secrets.
-- The key itself lives encrypted in Supabase Vault (name «aikey_<id>»); this table keeps only what the admin shows.
-- Per provider the house chooses where keys come from (site_settings.ai.keysrc[provider]: supabase | pasted | both,
-- default supabase); the Edge Functions read pasted keys with ai_keys_for_functions() (service role only).

create table if not exists public.ai_keys (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider ~ '^[a-z0-9_-]{2,40}$'),
  label text not null default '' check (char_length(label) <= 80),
  tail text not null default '',          -- the last 4 characters, to recognise it
  is_on boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);
alter table public.ai_keys enable row level security;
-- No policies: nobody reads the table directly; everything goes through the functions below.
revoke all on public.ai_keys from anon, authenticated;

-- The list for the admin: never the key, only its last 4 characters.
create or replace function public.ai_keys_list()
returns table (id uuid, provider text, label text, tail text, is_on boolean, created_at timestamptz, updated_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query select k.id, k.provider, k.label, k.tail, k.is_on, k.created_at, k.updated_at from public.ai_keys k order by k.provider, k.created_at;
end $$;

-- Add (p_id null) or change a key. p_key empty = keep the key, change only name / on-off.
create or replace function public.ai_key_save(p_id uuid, p_provider text, p_label text, p_key text, p_on boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid := p_id; v_key text := btrim(coalesce(p_key, ''));
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if v_id is null then
    if v_key = '' then raise exception 'key missing'; end if;
    insert into public.ai_keys (provider, label, tail, is_on) values (lower(btrim(p_provider)), left(coalesce(p_label, ''), 80), right(v_key, 4), coalesce(p_on, true)) returning id into v_id;
    perform vault.create_secret(v_key, 'aikey_' || v_id::text, 'AI key pasted in the admin (' || lower(btrim(p_provider)) || ')');
  else
    update public.ai_keys set provider = lower(btrim(p_provider)), label = left(coalesce(p_label, ''), 80), is_on = coalesce(p_on, is_on), updated_at = now(),
      tail = case when v_key <> '' then right(v_key, 4) else tail end
    where id = v_id;
    if not found then raise exception 'not found'; end if;
    if v_key <> '' then
      perform vault.update_secret(s.id, v_key) from vault.secrets s where s.name = 'aikey_' || v_id::text;
      if not found then perform vault.create_secret(v_key, 'aikey_' || v_id::text, 'AI key pasted in the admin'); end if;
    end if;
  end if;
  return v_id;
end $$;

-- Show / copy the whole key: super administrators only.
create or replace function public.ai_key_reveal(p_id uuid)
returns text language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_super() then raise exception 'forbidden'; end if;
  return (select decrypted_secret from vault.decrypted_secrets where name = 'aikey_' || p_id::text limit 1);
end $$;

create or replace function public.ai_key_delete(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  delete from vault.secrets where name = 'aikey_' || p_id::text;
  delete from public.ai_keys where id = p_id;
end $$;

-- For the Edge Functions (service role): every key that is on, with its provider.
create or replace function public.ai_keys_for_functions()
returns table (provider text, key text)
language sql stable security definer set search_path = '' as $$
  select k.provider, d.decrypted_secret from public.ai_keys k
  join vault.decrypted_secrets d on d.name = 'aikey_' || k.id::text
  where k.is_on order by k.provider, k.created_at;
$$;

revoke all on function public.ai_keys_list() from public, anon;
revoke all on function public.ai_key_save(uuid, text, text, text, boolean) from public, anon;
revoke all on function public.ai_key_reveal(uuid) from public, anon;
revoke all on function public.ai_key_delete(uuid) from public, anon;
revoke all on function public.ai_keys_for_functions() from public, anon, authenticated;
grant execute on function public.ai_keys_list() to authenticated;
grant execute on function public.ai_key_save(uuid, text, text, text, boolean) to authenticated;
grant execute on function public.ai_key_reveal(uuid) to authenticated;
grant execute on function public.ai_key_delete(uuid) to authenticated;
grant execute on function public.ai_keys_for_functions() to service_role;
