# House of Venus — houseofvenus.pl

Editorial boutique of one-of-a-kind vintage and couture pieces, read against the natal **Venus**:
shop, astrology (Venus sign, tarot, Destiny Matrix, numerology, paid readings), a community
(the Salon), the HOV APP (`/hovapp`) and a 3D fitting room. Three languages everywhere:
**Polish (default), English, Italian**. Everything on the site is editable from the dashboard (`/admin`).

Live: https://houseofvenus.pl · Repository: `Adonis4Uit/HOV2027` (private)

## Quick start

```bash
pnpm install                 # Node 22+, pnpm 10
pnpm --filter @hov/web dev   # http://localhost:3000  (the site talks to the live Supabase project)
pnpm build:web               # production build (standalone server)
node apps/web/.next/standalone/apps/web/server.js
```

No `.env` file is needed for the web app: it uses the public Supabase URL and publishable key
(RLS protects the data). Secrets never go in the repository — see [docs/DEPLOY.md](docs/DEPLOY.md).

## Repository

| Path | What |
|---|---|
| `apps/web` | the website and dashboard (Next.js 16, React 19, Tailwind 4, next-intl) |
| `apps/web/src/app/[locale]/(site)` | public pages |
| `apps/web/src/app/[locale]/admin` | dashboard |
| `apps/web/src/components` | UI by area (layout, shop, astro, matrix, salon, admin…) |
| `apps/web/src/lib` | data, settings, server actions, astrology helpers |
| `apps/web/messages/{pl,en,it}.json` | all texts (overridable from Admin › Texts) |
| `apps/web/public/media` | bundled images and video |
| `packages/astro` | astronomy (Venus, Sun, Moon, Ascendant, transits), offline |
| `packages/ui`, `packages/api-client`, `packages/db`, `packages/config` | shared tokens, client, schema, config |
| `apps/api`, `apps/mobile` | reserved for the future REST API and native app |
| `supabase/functions` | Edge Functions: `hov-mail`, `hov-social`, `hov-import` |
| `docs/` | documentation (below) |

## Documentation

| File | For |
|---|---|
| [AGENTS.md](AGENTS.md) | rules and conventions for AI agents and developers working on the code |
| [CLAUDE.md](CLAUDE.md) | the short rule sheet every Claude session reads first |
| [docs/PROJECT.md](docs/PROJECT.md) | technical reference: stack, Supabase, where things live |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | how the pieces fit together |
| [docs/FEATURES.md](docs/FEATURES.md) | every feature of the site, page by page |
| [docs/ADMIN.md](docs/ADMIN.md) | the dashboard, section by section, with roles |
| [docs/DATABASE.md](docs/DATABASE.md) | tables, settings keys, functions, cron |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Hostinger settings, manual deploy, other servers, DNS, secrets |
| [docs/HANDOFF.md](docs/HANDOFF.md) | session log: what was done, what is open, what comes next |
| [CHANGELOG.md](CHANGELOG.md) | what changed, version by version |
| [docs/BRAND.md](docs/BRAND.md) | brand, colours, type |
| `docs/emails/`, `docs/decks/`, `docs/media/` | e-mail templates, tarot decks, media notes |
