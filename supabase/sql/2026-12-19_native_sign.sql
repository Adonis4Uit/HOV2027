-- Android signing key for the native apps built by GitHub (repository is public: the key never lives in it).
-- The two Vault secrets are created once, by hand or by Claude with the owner's yes:
--   select vault.create_secret('<keystore base64>', 'hov_android_ks', 'Android signing keystore (PKCS12, base64)');
--   select vault.create_secret('<password>', 'hov_android_pass', 'Password of hov_android_ks');
-- Only the edge function hov-sign (service role) can read them, after checking GitHub's OIDC token.
create or replace function public.native_sign_key()
returns json
language sql
security definer
set search_path = ''
as $$
  select json_build_object(
    'ks',   (select decrypted_secret from vault.decrypted_secrets where name = 'hov_android_ks'),
    'pass', (select decrypted_secret from vault.decrypted_secrets where name = 'hov_android_pass')
  );
$$;
revoke all on function public.native_sign_key() from public, anon, authenticated;
grant execute on function public.native_sign_key() to service_role;
