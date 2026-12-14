# House of Venus — Architecture (proposal v0.1)

Monorepo (pnpm workspaces + Turborepo), TypeScript end to end.

| Layer | Choice | Why |
|---|---|---|
| Web | Next.js 16 (App Router, RSC), React 19 | SEO for the magazine, fast shop pages, PWA |
| Styling | Tailwind CSS 4 + `@hov/ui` tokens | one token source for web and mobile |
| i18n | next-intl 4 — `en`, `pl` live, `it` ready | locale-prefixed URLs |
| Theme | next-themes (`data-theme` light/dark/system) | |
| API | Hono + `@hono/zod-openapi` (`apps/api`, `/v1/...`) | API-first, OpenAPI 3.1 contract for the APK |
| API client | `@hov/api-client` (openapi-fetch, generated types) | same client in web and Expo |
| Auth | Better Auth (sessions + bearer tokens for mobile) | self-hosted, shared accounts |
| DB | PostgreSQL + Drizzle ORM (`@hov/db`) | typed schema, migrations |
| Astro | `@hov/astro` on astronomy-engine (MIT, offline, ~1′ accuracy) + luxon | no external astro API |
| Payments | Stripe (cards, BLIK, Przelewy24, PLN/EUR) | Poland + EU |
| Editorial CMS | Payload CMS 3 (Postgres, inside Next) — to confirm | Journal, Venus guides, drops |
| Media | Higgsfield MCP → object storage/CDN | |
| Mobile (later) | Expo (React Native) in `apps/mobile` | reuses astro, client, tokens |
| Hosting | Web: Vercel or Node host; API + DB: managed Postgres | to decide |

## @hov/astro
- Sun, Moon, Venus: apparent geocentric tropical longitude (true ecliptic of date).
- Ascendant from apparent sidereal time, true obliquity and birth latitude.
- Unknown birth time: noon, Ascendant omitted, `moonUncertain` flag if the Moon changes sign that day.
- Dominant element weighted Venus 3 · Sun 2 · Ascendant 2 · Moon 1.
- `nextIngress()` finds the next Venus sign change (Venus Transit Drops).
- Birthplace → lat/lon + IANA zone via offline GeoNames + geo-tz (historical DST via luxon).
