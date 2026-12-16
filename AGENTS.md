# Working on House of Venus — guide for AI agents and developers

Read in this order: `CLAUDE.md` (rules) → this file (how) → `docs/PROJECT.md` (where) →
`docs/HANDOFF.md` (what is open). Reply to the owner (Adonis) in **Italian**.

## Non-negotiable rules
- Every user-facing text exists in **pl (default), en, it**. Site texts go in `apps/web/messages/*.json`
  (all three files, same keys); dashboard texts in `src/lib/admin-i18n.ts` or in a local `T = { it, en, pl }`.
- Everything visible must be **editable from the dashboard** (text, image, order, on/off) and every
  customisable thing needs a **"back to the original / default" button**.
- **No secrets** in code, commits or chat. Only the Supabase publishable key is in code.
- Database migrations are **additive only** (new tables/columns/policies/functions; never drop or rewrite data).
  Use the Supabase connector `apply_migration`; if it times out, check before retrying.
- Never insert into `auth.users` by SQL.
- Product photos: stock or the owner's. Editorial images, icons, emblems: Higgsfield, cheap models,
  few credits (ask before spending a lot). Never redraw brand logos.
- Prices are in PLN; EUR comes from the NBP rate unless a piece has its own EUR price.
- The 3D mannequin (`lib/fit/*`, `components/fitting/*`, `lib/tryon*.ts`, `lib/packshot.ts`,
  `lib/venus-wear.ts`) is **paused**: do not touch it unless the owner asks.

## Before pushing
```bash
cd apps/web
npx tsc --noEmit -p .          # types
pnpm build                     # or the compile-only local build if fonts/network are blocked
```
Pushing to `main` deploys to Hostinger automatically (2.5–4 min). Then purge the CDN
(`hosting_cache_clear { domain: "houseofvenus.pl" }`) and check the live page. At the end of a work
session update `docs/HANDOFF.md` (+ `docs/PROJECT.md` if the architecture changed, + `CHANGELOG.md`).

## Conventions that matter

### Next.js 16
- Middleware is `src/proxy.ts`. Read `node_modules/next/dist/docs/` before using an API you are unsure of.
- Server components by default; `"use client"` only where needed. Client components must not import
  `src/lib/settings.ts` for runtime values (it pulls the Supabase client into the bundle): put small
  constants in their own file (example: `lib/dock-spacing.ts`).

### Supabase
- Queries are **lazy**: they run only when awaited or `.then()`-ed. `void sb.rpc(...)` never runs —
  write `sb.rpc(...).then(() => {}, () => {})`.
- Reads for public pages: `createPublicClient()`; dashboard actions: the session client from `getAdmin()`.
- RLS everywhere; staff checks with `is_staff()`, `is_admin()`, `has_role(...)`.

### Site settings
- One table `site_settings` (key → JSON). Read with `getSettings()` (`lib/settings.ts`), normalised
  by a `normalizeX()` function so a missing or broken value falls back to the default.
- Save from the dashboard with `setSetting(key, value)` (`lib/actions/admin.ts`): add the key to the
  `allowed` list and map it to a dashboard section in the `guard(...)` call.

### Dashboard
- A section = an entry in `ACCESS` (`lib/admin-i18n.ts`, which roles can open it; order = menu
  order), labels in the three `nav:{}` dictionaries, an icon in `ICONS` (`components/admin/AdminShell.tsx`)
  and a page in `app/[locale]/admin/<section>/page.tsx` that starts with `getAdmin()` + `allowed()`.
- Shared UI: `components/admin/ui.tsx` (`PageHead` needs `lead`, `Card`, `Field`, `btnPrimary`…),
  `useToast()(text, "ok" | "error")`, `ImageUploader`, `IconUpload`, `MediaLibrary`.
- Live previews: inject the same CSS into an `<iframe src="/{locale}">` (see `HeaderLookEditor`).

### Sections and menus
- Section switches: `lib/sections.ts` (`SECTION_KEYS`, `SECTIONS_DEFAULT`, `SECTION_PATHS`), labels in
  `SectionsManager.tsx`. A page checks `sectionOn(key)`.
- Menus: top (`lib/site-structure.ts` + Admin › Menus › Top), header look (`lib/header-style.ts`),
  footer, phone bottom bar, fan menu (`FloatDock`, `lib/dock-styles.ts`).

### Images and speed
- Use `next/image` with correct `sizes`; heroes use `preload`.
- Uploads are shrunk in the browser (`lib/shrink-image.ts`); heavy Storage files can be re-encoded in
  Admin › Images › Image speed (`lib/actions/media-optimize.ts`).
- `src/instrumentation.ts` warms the image cache of the page covers after each start.

### Texts
- Add keys to all three message files (a merge script is handy); run an i18n check that every `t("…")`
  exists in pl/en/it.

## Gotchas found the hard way
- Sandbox shells usually cannot reach houseofvenus.pl or Supabase over HTTP: use the connectors or the
  owner's Chrome (never type passwords).
- Google Fonts are blocked in some sandboxes: swap them for a local font only for the local build and
  restore the file (never commit the swap).
- Hostinger copies builds dereferencing symlinks → `node-linker=hoisted` is required.
- After a deploy the CDN serves the old version until purged.
- Unlayered CSS beats Tailwind utilities (they are in a layer): handy for runtime styles from settings.
