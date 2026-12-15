# House of Venus e-mails

**One source:** `apps/web/src/lib/emails/house-emails.ts` — every message × 3 languages (pl, en, it) × 3 designs
(`noir`, `atelier`, `celeste`). Dependency-free: the dashboard renders previews with it and the Supabase Edge
Function `hov-mail` sends with it.

After editing it: `node apps/web/scripts/sync-mail-function.mjs` (copies it to `supabase/functions/hov-mail/`)
and redeploy the function `hov-mail` (Supabase connector `deploy_edge_function`, verify_jwt **false**, files
`index.ts` + `house-emails.ts`).

## Who sends what
| Caller | Messages | How |
|---|---|---|
| Supabase Auth **Send Email hook** → `hov-mail` | signup, recovery, magiclink, email_change (current + new), reauthentication, invite, password/email changed, other security notices | Standard Webhooks signature, secret `send_email_hook_secret` |
| Database triggers → `public.mail_event()` → `hov-mail` (pg_net, header `x-hov-key`) | welcome (e-mail confirmed), newsletter_welcome, order_reserved/paid/shipped/delivered/cancelled, reading_received/ready | key `hov_mail_key` in Vault |
| Dashboard (Admin › E-mails, admin JWT) | test sends with sample data, `[TEST]` subject | |

Links in auth e-mails go to `/api/auth/confirm?token_hash=…&type=…&next=/<locale>/…` (works on any device).

**Language:** auth e-mails follow the page the request came from (`next=/en/...` inside `redirect_to`), then
`profiles.locale`, then `user_metadata.locale`; sign-up uses the language chosen in the form. House e-mails use
`profiles.locale` (newsletter: `newsletter.locale`).

**Settings:** `site_settings.emails` = `{ design, per: {kind: design}, off: [kind], from?, replyTo? }` (Admin › E-mails).
**Secrets (Vault):** `resend_api_key`, `send_email_hook_secret` (pasted in Admin › E-mails › Connection; RPC
`admin_set_mail_secret`), `hov_mail_key` (created by the migration). Read only by the function via `mail_secret()`.
**Log:** table `email_log` (status sent / error / skipped), shown in Admin › E-mails.

Sender: `House of Venus <hello@houseofvenus.pl>` via Resend (domain `houseofvenus.pl` verified, id
`08ad1ea2-4858-44c8-b678-d2f9459fe784`, eu-west-1).
