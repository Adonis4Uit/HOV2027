# House of Venus — houseofvenus.pl

Editorial vintage boutique guided by your natal Venus.

```bash
pnpm install
pnpm dev            # web on :3000, api on :4000
pnpm --filter @hov/astro test
```

- `apps/web` — Next.js site (en / pl, it ready), light/dark
- `apps/api` — Hono REST API, OpenAPI at `/openapi.json`
- `apps/mobile` — reserved for the future Expo app
- `packages/astro` — self-contained astronomy (Venus, Sun, Moon, Ascendant, transits)
- `packages/ui` — design tokens
- `packages/db` — Drizzle schema
- `packages/api-client` — typed client for web and mobile

See `docs/ARCHITECTURE.md` and `docs/BRAND.md`. Copy `.env.example` to `.env.local`; never commit secrets.
