# Deploy and hosting — House of Venus

Italian version: [it/DEPLOY.md](it/DEPLOY.md). Step-by-step guide for working on the code yourself:
[REPOSITORY-GUIDE.md](REPOSITORY-GUIDE.md).

Everything needed to put the site online: on Hostinger (as today), by hand on Hostinger, or on any
other server. Nothing secret is written here: secrets live only in Supabase and in the host's
environment variables.

## 1. How it runs today (Hostinger, automatic)

| Item | Value |
|---|---|
| Host | Hostinger Cloud, account `u866475500`, website `houseofvenus.pl` (also `www.`) |
| Test address | https://august-olivedrab-shark-11.hostingersite.com |
| Source | GitHub `Adonis4Uit/HOV2027`, branch `main`, Git auto-deployment **on** (every push to `main` deploys) |
| Node.js | 22 |
| Package manager | pnpm (`packageManager: pnpm@10`), `.npmrc` → `node-linker=hoisted` (flat node_modules; required, see below) |
| App type | `other` |
| Root directory | repository root (`.`) |
| Build script | `build:web` (root `package.json` → `turbo run build --filter=@hov/web`) |
| Output directory | `.` |
| Entry file | `apps/web/.next/standalone/apps/web/server.js` |
| Environment variables | none needed (see §4) |
| CDN | Hostinger CDN **on**, server cache on |
| SSL | Let's Encrypt, HTTPS redirect on |

A deploy takes about 2.5–4 minutes. When it is finished, **purge the CDN** or visitors may get old
pages for a while: hPanel › Website › Performance › CDN › *Purge cache*, or with the Hostinger
connector the operation `hosting_cache_clear { domain: "houseofvenus.pl" }`.

What `build:web` does (`apps/web/package.json`):
1. `node scripts/media-manifest.mjs` — lists the images in `public/media` for the admin image library.
2. `next build` — `output: "standalone"` (see `next.config.ts`): a self-contained `server.js` with the
   traced `node_modules`.
3. `node scripts/standalone-assets.mjs` — copies `.next/static` and `public/` into the standalone folder,
   so `server.js` serves the whole site on its own.

Why `node-linker=hoisted`: Hostinger copies the build and dereferences symlinks; pnpm's default
symlinked layout then breaks inside the standalone server.

Why `src/proxy.ts` and not `middleware.ts`: Next.js 16 renamed middleware to proxy.

### Checking a deploy
- hPanel › Websites › houseofvenus.pl › Deployments (build log), or the connector
  `hosting_get-deployment { domain: "houseofvenus.pl" }`.
- Open https://houseofvenus.pl/api/ping — it answers `ok` when the server is up.
- A failed build leaves the previous version online.

### Rolling back
Revert the bad commit on `main` (`git revert <sha> && git push`): the auto-deploy publishes the
previous code. Database changes are additive (never destructive), so a rollback of the code is safe.

## 2. Deploying by hand on Hostinger (without GitHub)

1. On your computer: `pnpm install` then `pnpm build:web` (Node 22, pnpm 10).
2. Zip the folder `apps/web/.next/standalone` (it already contains `apps/web/server.js`,
   `apps/web/.next/static`, `apps/web/public` and `node_modules`).
3. hPanel › Websites › your site › **Node.js** › Settings: app type *Other*, Node 22, entry file
   `apps/web/server.js` (relative to the folder you upload), no build script.
4. Upload the zip in *Deploy from archive* (or File Manager → `public_html`, then *Deploy*).
5. Purge the CDN.

Alternative: upload the whole repository as an archive and use the same build settings as §1
(build script `build:web`, entry `apps/web/.next/standalone/apps/web/server.js`).

## 3. Any other server (VPS, Docker, another host)

Requirements: Node.js 22+, pnpm 10, 1 GB RAM for the build (the running server needs ~200–350 MB).

```bash
git clone https://github.com/Adonis4Uit/HOV2027.git && cd HOV2027
pnpm install
pnpm build:web
# run (the port and host are read from the environment)
PORT=3000 HOSTNAME=0.0.0.0 node apps/web/.next/standalone/apps/web/server.js
```

Keep it running with PM2 or systemd:

```bash
npm i -g pm2
PORT=3000 HOSTNAME=127.0.0.1 pm2 start apps/web/.next/standalone/apps/web/server.js --name hov
pm2 save && pm2 startup
```

Nginx in front (HTTPS with certbot):

```nginx
server {
  server_name houseofvenus.pl www.houseofvenus.pl;
  client_max_body_size 25m;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}
```

Docker (minimal):

```dockerfile
FROM node:22-slim AS build
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile && pnpm build:web
FROM node:22-slim
WORKDIR /app
COPY --from=build /app/apps/web/.next/standalone ./
ENV PORT=3000 HOSTNAME=0.0.0.0 NODE_ENV=production
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
```

Important on a new host:
- **Supabase Auth URLs**: Supabase › Authentication › URL Configuration: *Site URL* = the new domain,
  and add `https://<new-domain>/**` to the redirect allow-list (otherwise sign-in links and
  password reset fail).
- `SITE_URL` comes from `NEXT_PUBLIC_SITE_URL` (default `https://houseofvenus.pl`, `src/lib/site-url.ts`): set the
  variable on the new host if the domain changes (it is read at build time, so rebuild after setting it).
- The image optimizer (`/_next/image`) needs `sharp` (installed with Next). Keep `.next/cache`
  between restarts if you can: resized images are stored there.
- Put a CDN in front if possible and purge it after each deploy.

## 4. Environment variables and secrets

The site needs **no** environment variables to run: the Supabase URL and the *publishable* key are
in `src/lib/supabase/config.ts` (public by design, protected by Row Level Security). Optional
overrides:

| Variable | Use |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | another Supabase project (build-time) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | its publishable key (build-time) |
| `NEXT_PUBLIC_SITE_URL` | the public address if it is not houseofvenus.pl (build-time) |
| `PORT`, `HOSTNAME` | where `server.js` listens |

Secrets are **never** in the repository or in the chat:
- Resend API key, Send-Email hook secret, Instagram token → Supabase Vault, set from
  Admin › E-mails / Social (`admin_set_mail_secret`).
- Edge Function secrets (Supabase › Edge Functions › Secrets) for `hov-mail`, `hov-social`, `hov-import`.
- Future payment keys (Stripe, Przelewy24) → Hostinger environment variables or Supabase secrets.

## 5. Supabase (database, auth, storage, functions)

- Project `kwtphyuywrnlxulanqsd`, region eu-west-1, URL `https://kwtphyuywrnlxulanqsd.supabase.co`.
- Migrations are applied with the Supabase connector (`apply_migration`), always **additive**.
- Storage: public bucket `media` (staff upload), `social`, `avatars`.
- Edge Functions: `hov-mail` (all e-mails via Resend), `hov-social` (social feed sync), `hov-import`, `hov-admin`
  (test accounts). Deploy one with `supabase functions deploy <name>` (see REPOSITORY-GUIDE.md §5).
- Cron (pg_cron): `hov-refresh-fx` (EUR rate from NBP, every 6 h), `hov-social-sync` (daily 05:17),
  `hov-keep-awake` (pings `/api/ping` every 4 min so the Node app never sleeps).
- Auth providers: e-mail + password; Google / Facebook keys only inside Supabase.

## 6. Domain, DNS and e-mail

- Domain at Hostinger, DNS managed in hPanel.
- Business mailbox **hov@houseofvenus.pl** (Hostinger Mail, MX records of Hostinger). It is also the
  contact address shown on the site (Admin › Settings › Contacts).
- Transactional e-mail is sent through **Resend** (domain id `08ad1ea2-4858-44c8-b678-d2f9459fe784`):
  TXT `resend-domain-verification`, DKIM and SPF records for the sending subdomain are in the same
  DNS zone. Do not delete them when editing MX records: Hostinger Mail and Resend coexist.

## 7. After a deploy — checklist

1. Wait for the build (2.5–4 min) → purge the CDN.
2. Open the home page in a private window, change language, open a product, the shop and `/admin`.
3. `/sitemap.xml` and `/robots.txt` answer.
4. If something looks old, purge again and reload with Ctrl+Shift+R.
