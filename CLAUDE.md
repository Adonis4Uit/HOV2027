# House of Venus — rules for every Claude session

Read this file, then `docs/PROJECT.md` (what exists, how it works) and `docs/HANDOFF.md` (what is
done and what comes next) before touching anything.

## Fundamental rules
1. **Documentation at the end of every session (mandatory).** Before the session ends, update
   `docs/HANDOFF.md` (done / in progress / next, with exact file paths, DB tables, job ids) and, if
   the architecture changed, `docs/PROJECT.md`. Commit and push them. Then write the user a final
   summary message in Italian that another Claude account could continue from. Guides written for the owner
   (how-to, deploy, setup) exist in **English and Italian** (`docs/` and `docs/it/`, index `docs/README.md`):
   keep both up to date.
2. Reply to the owner in **Italian**. Every user-facing text on the site and in the dashboard
   exists in **three languages: Polish (default), English, Italian** — always all three.
3. **Never commit secrets** (`.env`, tokens, service keys). Only the Supabase *publishable* key is in
   code (protected by RLS). Server secrets go in Hostinger environment variables.
4. Use connectors (GitHub, Supabase, Hostinger, Higgsfield, Unsplash), never tokens pasted in chat.
5. Do not insert users directly into `auth.users` via SQL (blocked as a security bypass).
6. Product photos for samples: stock (Unsplash), not AI. Editorial / tarot / emblems: Higgsfield.
7. Don't redraw brand logos by hand; use official files from packages.
8. Prices: base in PLN; EUR from the NBP rate unless a piece has a manual EUR price.
9. Everything on the site must be editable from the dashboard (texts, images, menus, footer,
   pages, oracle, decks, categories, payment marks).
10. Before pushing: `pnpm build` in `apps/web` must pass (typecheck included). Pushing to `main`
    deploys automatically to Hostinger in ~1.5 min.
11. **Higgsfield credits: always the cheap models.** Graphics, icons, banners, animations and video are made with the
    economical models (images `nano_banana_2`, video `kling3_0` standard, 5 s, no audio). A more advanced or more
    expensive model (or many credits for one thing) is used only after proposing it to the owner and getting a yes
    (say what, why and how many credits). The same rule holds for the HOV APP and for every other repository of the
    owner (ADOStudio AI, NOVAdonis).
12. **Native apps (`native/`): version rule.** The Android APK («HOV Venus App») and the Windows / Linux app
    («House of Venus») share `native/VERSION`, which started at **1.0.0 and always goes up by 0.0.1**, never jumps.
    Every release builds the APK, the Windows installer + portable and the Linux AppImage
    (`.github/workflows/native.yml`). The Android signing key is never in the repository (it is public): see
    `docs/NATIVE-APPS.md`.
13. **«Vintage» means second-hand garments** (pre-owned, sometimes new old stock), not a historical era. No more
    1900/1950/1960-style graphics or copy unless the owner asks: images and texts show beautiful pre-loved clothes today.
14. **Legal & cookies (EU/Polish rules).** No cookie or storage outside «necessary» before consent (`lib/consent.ts`,
    `useConsent`/`hasConsent`); every new service that sets cookies or embeds third-party content goes in
    `COOKIE_ROWS` (`lib/legal.ts`) and behind `ExternalGate`; bump the cookie version in Admin › Legal & cookies.
    Legal texts: `lib/legal-docs-{pl,en,it}.ts`, editable in the dashboard; see `docs/LEGAL.md`.
15. **Living lists (owner's request 20/12).** At the end of every session also update, in Italian:
    `docs/it/LISTA-LAVORI.md` (everything still to do, paused, owner to-dos, done today), `docs/it/IDEE.md` (ideas to
    approve / approved / done — new proposals go in «Da approvare») and `docs/it/RIPRESA.md` (the paste-ready message
    for the next account). Send these files to the owner with the final summary.
16. **Hand-over message at every session end (owner's request 21/12).** The owner works with several Claude accounts.
    At the end of EVERY session (and whenever he says he is moving to another account): update all the docs above,
    add the session's novelties to `apps/web/src/lib/whats-new.ts` (Admin › What's new), rewrite
    `docs/it/RIPRESA.md` as a complete paste-ready message (who he is, where everything is, what to read first, how to
    work, where we are, what to do next in order, his own to-dos, the end-of-session rule), push, then send him the
    living lists and RIPRESA.md and write, in Italian, the summary plus the full message for the next account.
    Every message to the owner, also the short ones between steps, is in Italian.
