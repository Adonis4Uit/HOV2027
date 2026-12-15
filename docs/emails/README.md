# House of Venus e-mails

Branded templates, built by `python3 docs/emails/build.py` (edit the texts there, then rebuild).
Logo: `https://houseofvenus.pl/brand/email-logo-white.png` (PNG, works in Gmail/Outlook).

## Supabase Auth (registration, password, magic link…)
Supabase › Authentication › Email Templates: for each template paste the subject (`*.subject.txt`)
and the body (`*.html`):

| Supabase template | File | Language |
|---|---|---|
| Confirm signup | `confirm-signup.html` | English (owner's choice) |
| Invite user | `invite.html` | English |
| Magic Link | `magic-link.html` | pl / en / it from `user_metadata.locale` |
| Change Email Address | `change-email.html` | pl / en / it |
| Reset Password | `reset-password.html` | pl / en / it |
| Reauthentication | `reauthentication.html` | pl / en / it |

Sender (Supabase › Authentication › SMTP Settings), recommended **Brevo** (EU, free 300 e-mails/day,
SMTP + newsletter editor in Polish) or **Resend** (free 3 000/month, 100/day; best API):
- Brevo: smtp-relay.brevo.com, port 587, user = Brevo login, password = SMTP key (Brevo › SMTP & API).
- Resend: smtp.resend.com, port 465, user `resend`, password = API key.
- Sender: `noreply@houseofvenus.pl`, name `House of Venus`. Verify the domain (SPF/DKIM/DMARC DNS
  records) in the provider first; the DNS of houseofvenus.pl is at Hostinger.

## Newsletter and orders
`newsletter.html` and `order-reserved.html` have `[[…]]` placeholders: import them as templates in
Brevo (Campaigns › Templates › Import HTML) or use them with Resend Broadcasts.
