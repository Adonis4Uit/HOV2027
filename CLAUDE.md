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
11. **Higgsfield: first what is free, credits only for videos (owner's rule, 27/12/2026, 00:32–00:36; replaces the one of 24/12).** Before every
    generation ask the connector what is free now (`balance` and `models_explore` with `unlim: true`): the answer changes with time, so check every
    time, never from memory. On 27/12 the plan is Plus: UNLIMITED pictures through the connector with `use_unlim: true` (Nano Banana Pro,
    Seedream 5 Pro, GPT Image 2.5 / 2.6 / 2.6 Flare quality low or medium, Nano Banana, Seedream 4.5 and 5 Lite, Kling Image 4.0 at 2k, Flux 2 Pro;
    resolution 1k or 2k), and about 6,800 free «Soul» pictures with `use_free_gens: true` (`soul_2`, `soul_cinematic`; people, fashion, film scenes).
    Pictures are made ONLY that way: Seedream 5 Pro and Nano Banana Pro for moods and covers, GPT Image 2.6 for precise things, Soul for people.
    Never `nano_banana_2` with credits while the unlimited ones answer. No video is unlimited: `kling3_0` std 5 s without sound costs 7.5 credits, so tell
    him first (what, why, how many). Small groups, fair use. Check `balance` after the first one of a session: the credits must not have moved.
    The 56 minor arcana may be made by us too (owner, 28/12/2026, 09:37): for the classic decks the public-domain originals,
    for our own decks the unlimited models. The same rule holds for the HOV APP and for his other repositories.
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
17. **Document as you go, nothing gets lost (owner's request 21/12).** Sessions can end suddenly (context full), so the
    docs are written DURING the work, not only at the end:
    - At the start of a session open its section in `docs/HANDOFF.md` («## Session N (date time →) — topic») and note
      every owner request at once, in words (also those sent as screenshots), with the time.
    - Every new owner request goes at once into `docs/it/LISTA-LAVORI.md` (and ideas into `docs/it/IDEE.md`).
    - After every finished block, and before any long job (generations, imports, builds): add to the session section
      what was done / is in progress / comes next, with exact file paths, settings keys, DB tables, migrations, job ids,
      queue rows, commits; push the docs together with the code.
    - Never delete history from HANDOFF: correct with a new dated line. Leftovers of a session are carried into
      LISTA-LAVORI and into the «Next» of the following session.
    - A new doc file is added to `docs/README.md`, to the reading list in `docs/it/RIPRESA.md` and, for guides, in both
      English (`docs/`) and Italian (`docs/it/`).
    - When the owner says the session is almost over (e.g. «siamo al 9x%»), stop the work and do the end-of-session
      routine (rules 1, 15, 16) first.
18. **Uploading a picture: always two buttons (owner's rule, 24/12/2026).** «Take a photo» (opens the camera) and «Choose a photo» (opens the
    gallery / file manager), never one button for both. On a computer only «Choose a photo». Use `components/ui/PhotoButtons.tsx`. Same rule for the
    HOV APP and the owner's other apps.
19. **Database changes: ask in the chat, never send him to do it by hand (owner's rule, 24/12/2026, 21:54).** Say in plain words what changes, then send the
    migration with the Supabase connector (`apply_migration`) so that he only has to accept in the chat; the SQL is saved in `supabase/sql/` as always. The
    file to paste in the SQL editor is the last resort: only when the request really does not reach him, and saying so.
    **At once (owner's rule, 25/12/2026, 12:21):** as soon as he says «manda» (or a change is ready and he is in the chat) send the request IMMEDIATELY as the
    first action of the turn, with no waiting message before it: the window stays open only 2 minutes and he waits for it. If it expires, say so and send it again at his next word.
    **Always both (owner's rule, 26/12/2026, 14:28):** for every migration (1) send the SQL file with SendUserFile and, next to it, the manual steps («if the window does not
    appear»: direct link https://supabase.com/dashboard/project/kwtphyuywrnlxulanqsd/sql/new, paste, green **Run** button, what must appear at the bottom, write «fatto»), then (2) at once the
    window with `apply_migration`. The file must be safe to run twice and end with a line that shows «OK: database aggiornato», so he can do it himself whenever he opens the app.
20. **«Aggiorna il cervello» (owner's words, 25/12/2026, 16:24).** The «brain» is the knowledge base of the house: `apps/web/src/lib/brain/` (texts in pl/en/it, read only on the
    server) + the additions made in the dashboard. When he says «aggiorna il cervello», add NEW knowledge there: definitions, interpretations, crossings, readings (tarot, numerology,
    Destiny Matrix, astrology, style). More is better, no size limit, but everything is loaded only by who asks for it (never in the browser bundle). The same base feeds the
    readings, the reports and what is sent to the AI models. Write every addition in `docs/BRAIN.md` / `docs/it/CERVELLO.md`.
21. **The brand is «House of Venus», full stop (owner's rule, 25/12/2026, 19:11).** In Polish, English and Italian, everywhere (site, HOV APP, e-mails, dashboard, AI prompts and AI
    answers): never «the house», «our house», «la casa», «la maison», «dom», «nasz dom» to mean the brand. The word house / casa / dom stays only for a real home, for another
    fashion house («casa di moda», «dom mody») and for the 12 astrological houses; there say «astrological house» / «casa astrologica» / «dom astrologiczny» wherever it could be
    taken for the brand. For the AI the rule is `BRAND_RULE` in `apps/web/src/lib/gen-policy.ts`.
22. **Nothing made is ever deleted (owner's rule, 28/12/2026, 13:40).** Every picture generated for House of Venus stays as a choice, also when another takes its place: ready
    alternatives go in `MEDIA_ALTS` (`lib/media-picks.ts`, covers of the panels in `lib/desk-alts.ts`), a replaced picture stays in `media_picks.old`. The first picture is always one of the choices.
