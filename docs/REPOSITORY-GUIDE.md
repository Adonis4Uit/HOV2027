# Working with the repository — a guide for the owner

Written 16 Dec 2026 for Adonis (owner). Italian version: [it/GUIDA-REPOSITORY.md](it/GUIDA-REPOSITORY.md).

This guide is for the days you want to change or publish the site **yourself**, without Claude: what is in the
repository, how to run it on your computer, how a change reaches houseofvenus.pl, how to undo a bad change, and how to
move the site to another host. The technical details of hosting are in [DEPLOY.md](DEPLOY.md)
(Italian: [it/DEPLOY.md](it/DEPLOY.md)).

---

## 1. The big picture

```
your computer / GitHub website / Claude
          │  git push (branch main)
          ▼
GitHub  Adonis4Uit/HOV2027  ──(auto-deploy)──►  Hostinger: builds and starts the Node.js server  ──►  houseofvenus.pl
                                                                                         │
                                            Supabase (database, logins, files, e-mails) ◄┘
```

* **GitHub** keeps the code. Every change is a *commit*; the branch `main` is what is online.
* **Hostinger** watches `main`: on every push it downloads the code, builds it (about 4–6 minutes) and restarts the
  site. If the build fails, the previous version stays online — nothing breaks.
* **Supabase** is the database (products, orders, users, texts edited in Admin, images uploaded in Admin). It is not
  in the repository and it is not touched by a deploy: a code deploy never deletes data.
* Almost everything you see on the site (texts, images, menus, prices, sections) is edited from **Admin**, not from
  the code. You only need the repository for new features or fixes.

---

## 2. What is in the repository

| Folder / file | What it is |
| --- | --- |
| `apps/web` | **The website** (Next.js 16, React 19, Tailwind 4). This is what runs on houseofvenus.pl. |
| `apps/web/src/app` | The pages. `[locale]` = language (pl, en, it); `(site)` = public site, `admin` = admin panel, `hovapp` = HOV APP, `api` = small server routes. |
| `apps/web/src/components` | The building blocks of the pages (header, shop, calculator, admin editors…). |
| `apps/web/src/lib` | Logic: prices, astrology, settings, server actions (`lib/actions`), Supabase clients. |
| `apps/web/messages/pl.json`, `en.json`, `it.json` | **All the default texts** in the three languages. Texts changed in Admin override them. |
| `apps/web/public` | Images, icons, videos, fonts shipped with the site. |
| `packages/astro` | Astrology calculations (planets, signs, charts). |
| `packages/*` (others), `apps/api`, `apps/mobile` | Shared code and future apps (not online). |
| `supabase/functions` | The Supabase Edge Functions (`hov-mail` e-mails, `hov-admin` test accounts, `hov-social`, `hov-import`). |
| `docs/` | Documentation (this guide, deploy, database, admin, brand, payments and shipping, handoff). |
| `CLAUDE.md` | Rules every Claude session follows. |
| `package.json`, `pnpm-lock.yaml`, `turbo.json`, `.npmrc` | Build configuration. Do not change them unless you know why. |

The database structure is described in [DATABASE.md](DATABASE.md); the admin panel in [ADMIN.md](ADMIN.md).

---

## 3. Small change without a computer (GitHub website)

Good for a typo in a default text or a small fix.

1. Open https://github.com/Adonis4Uit/HOV2027 and sign in.
2. Find the file (press `t` and type its name, e.g. `en.json`).
3. Click the pencil ✏️ (*Edit this file*), change the text, keep the quotes and commas as they are.
4. *Commit changes…* → write what you changed → *Commit directly to the main branch* → *Commit changes*.
5. Hostinger starts the deploy by itself. After 5–6 minutes: purge the CDN (§6) and check the site.

⚠️ A missing comma or quote in a `.json` file makes the build fail. The site stays on the previous version, but
your change is not online until you fix it. If in doubt, change texts from **Admin › Content** (the texts editor) instead: no deploy
needed and nothing can break.

Bigger edits in the browser: on the repository page press `.` (dot) to open the full editor (github.dev).

---

## 4. Working on your computer

### 4.1 Install once

| Program | How |
| --- | --- |
| **Git** | https://git-scm.com (Windows: keep the default options). |
| **Node.js 22** | https://nodejs.org → version 22 LTS (or with nvm: `nvm install 22`). |
| **pnpm 10** | In a terminal: `corepack enable` then `corepack prepare pnpm@10 --activate` (or `npm i -g pnpm@10`). |
| An editor | Visual Studio Code is fine. |

### 4.2 Get the code

```bash
git clone https://github.com/Adonis4Uit/HOV2027.git
cd HOV2027
pnpm install          # 2–5 minutes the first time
```

The repository is private: Git asks you to sign in to GitHub (in the browser window that opens, or with a personal
access token instead of the password). Never paste that token in a chat or in a file of the repository.

### 4.3 Run the site on your computer

```bash
pnpm --filter @hov/web dev
```

Open http://localhost:3000. It uses the **real** Supabase database (same products, same users): orders and changes you
make here are real. Use a test account (Admin › Settings › Test, or Admin › HOV APP › Test) for experiments.

### 4.4 Check before publishing

```bash
cd apps/web
npx tsc --noEmit -p .     # type check: must print nothing
cd ../..
pnpm build:web            # the same build Hostinger does: must end without "Error"
```

If both pass, the deploy will pass too.

### 4.5 Publish

```bash
git add -A
git commit -m "What I changed, in one line"
git pull --rebase         # take the changes made meanwhile (by Claude or on GitHub)
git push                  # → Hostinger starts the deploy
```

Then purge the CDN (§6) and check the site.

### 4.6 Rules worth keeping (the same Claude follows)

* Every text the visitor sees exists in **pl, en and it** (`messages/*.json`).
* Everything must stay editable from Admin, with a "back to default" button.
* No secret (API keys, passwords, tokens) in the code, in `.env` files committed to Git or in the chat. Secrets go in
  Hostinger environment variables or Supabase secrets.
* Database changes only **add** things (new tables or columns), never delete or rename: an older version of the code
  must still work.

---

## 5. Changing the database or the Edge Functions by hand

### Database

* Supabase dashboard → project `kwtphyuywrnlxulanqsd` → **SQL Editor**. Write the SQL, run it.
* Prefer `create table if not exists`, `alter table … add column if not exists`. Never `drop` on live data.
* Row Level Security is on: a new table needs policies, or nobody can read it from the site.
* Write what you changed in `docs/DATABASE.md`.

### Edge Functions (`supabase/functions/*`)

With the Supabase CLI (https://supabase.com/docs/guides/cli):

```bash
npm i -g supabase
supabase login
supabase link --project-ref kwtphyuywrnlxulanqsd
supabase functions deploy hov-mail           # or hov-admin, hov-social, hov-import
supabase secrets set NAME=value              # a secret for the functions
```

Changing code in `supabase/functions` and pushing to GitHub does **not** deploy the function: it has to be deployed
with the command above (or by Claude with the Supabase connector).

---

## 6. After every deploy

1. Wait for the build: hPanel › Websites › houseofvenus.pl › **Deployments** (state *Completed*).
2. **Purge the CDN**: hPanel › Websites › houseofvenus.pl › Performance › **CDN** › *Purge cache* (otherwise some
   visitors see the old pages for a while).
3. Open the site in a private window; check home, a product, the shop, a calculator, `/admin`.
4. `https://houseofvenus.pl/api/ping` must answer `ok`.

If the build failed: open the build log in Deployments, the error is near the end (usually a missing comma in a
`.json` file or a type error). Fix it and push again; the old version stays online meanwhile.

---

## 7. Undo a bad change

On the computer:

```bash
git log --oneline -10          # find the commit that broke something
git revert <commit-id>         # creates a new commit that undoes it
git push
```

On GitHub: the commit page → `...` → *Revert* (creates a pull request: merge it into `main`).

Code reverts are safe because the database only ever grows. Data entered in Admin is not affected.

---

## 8. Publishing somewhere else

### 8.1 Another Hostinger website (or after a reset)

1. hPanel › Websites › *Add website* → **Node.js app** → *Import from GitHub* (connect the GitHub account the first
   time and allow the repository `HOV2027`).
2. Build settings (exactly these):

   | Setting | Value |
   | --- | --- |
   | Node version | 22 |
   | Package manager | pnpm |
   | Root directory | (empty = repository root) |
   | Build command / script | `build:web` |
   | Output directory | `.` |
   | Entry file | `apps/web/.next/standalone/apps/web/server.js` |
   | Branch | `main`, auto-deploy on |

3. Environment variables: none needed (Supabase URL and publishable key are in the code; set `NEXT_PUBLIC_SITE_URL`
   only if the address is not houseofvenus.pl). Payment and shipping keys,
   when they come, go here (hPanel › Node.js › Environment variables).
4. Connect the domain (hPanel › Domains), turn on SSL and the HTTPS redirect, turn on the CDN.
5. **Supabase › Authentication › URL Configuration**: set *Site URL* to the new address and add
   `https://<new-address>/**` to *Redirect URLs*, or logins and password resets will not work.

### 8.2 Without GitHub (upload an archive)

```bash
pnpm install
pnpm build:web
# zip the folder apps/web/.next/standalone
```

hPanel › Node.js › *Deploy from archive*: upload the zip, entry file `apps/web/server.js`, no build command.

### 8.3 Any other host

* **A VPS (Hostinger VPS, Hetzner, OVH…)**: Node 22 + pnpm, `pnpm build:web`, run
  `node apps/web/.next/standalone/apps/web/server.js` with PM2, Nginx in front with HTTPS (exact commands in
  [DEPLOY.md](DEPLOY.md) §3).
* **Docker** (Railway, Render, Fly.io, your own server): the Dockerfile in [DEPLOY.md](DEPLOY.md) §3.
* **Vercel / Netlify**: they build Next.js by themselves; set the project root to `apps/web`, install with pnpm. The
  standalone settings are not needed there.

Whatever the host: update the Supabase Auth URLs (§8.1 step 5), set the environment variable `NEXT_PUBLIC_SITE_URL` (default `https://houseofvenus.pl`, in
`apps/web/src/lib/site-url.ts`) if the domain changes, and put the payment/shipping keys in the new host's environment variables.

---

## 9. Where things are when you need them

| I want to… | Where |
| --- | --- |
| Change a text, image, menu, price, section | Admin (no code) |
| See why a page shows an error | Supabase › Table editor › `client_errors` (errors from visitors' browsers), Hostinger › Deployments › build log |
| See which e-mails were sent | Admin › E-mails › Log |
| Read what Claude did last | `docs/HANDOFF.md` (newest section at the bottom) |
| Turn on online payments and couriers | [PAYMENTS-AND-SHIPPING.md](PAYMENTS-AND-SHIPPING.md) |
