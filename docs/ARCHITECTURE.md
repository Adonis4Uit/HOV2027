# Architecture (as built, December 2026)

```
 Browser (pl / en / it)
   │  HTML + RSC + JS (Next.js 16, React 19)
   ▼
 Hostinger Cloud — Node 22, standalone Next server (apps/web)
   │  • src/proxy.ts: locale routing (next-intl), maintenance gate
   │  • server components read Supabase with the publishable key (RLS)
   │  • server actions (src/lib/actions/*) write with the signed-in user's session
   │  • /_next/image resizes pictures (sharp), cache warmed at start (src/instrumentation.ts)
   │  • Hostinger CDN in front (purge after each deploy)
   ▼
 Supabase (eu-west-1)
   • Postgres + RLS (docs/DATABASE.md) · Auth · Storage (media, social, avatars)
   • Edge Functions: hov-mail (Resend), hov-social, hov-import · Vault for secrets · pg_cron
   ▼
 Resend (transactional e-mail) · NBP (EUR rate) · Instagram/TikTok (previews)
```

## Web app layers (`apps/web/src`)
- `app/[locale]/(site)` public pages; `app/[locale]/admin` dashboard; `app/[locale]/hovapp` the app;
  `app/api/*` small endpoints (auth callbacks, chart, cities, ping, search index, sky ICS, sitemap).
- `components/<area>` UI; `components/admin` dashboard UI.
- `lib/settings.ts` + `site_settings`: every switch and look, normalised with defaults.
- `lib/actions/*`: server actions (guarded by role, see `ACCESS` in `lib/admin-i18n.ts`).
- `i18n/request.ts`: messages from `messages/*.json` overlaid by `site_messages` (Admin › Texts).
- `packages/astro`: positions of the planets computed offline (astronomy-engine), no external API.

## Design choices
- Everything editable from the dashboard → settings rows with defaults in code, so the site works
  even if a row is missing.
- No server secrets in the app: the web app only needs the public key; privileged work runs in
  Supabase functions with secrets in Vault.
- Light pages: images through `next/image` (WebP), uploads shrunk in the browser, page covers
  pre-resized at start, CDN.
- Additive database changes only, so any older code version still runs against the current schema.
