# House of Venus — project reference

Fashion magazine + boutique of 1-of-1 vintage and couture pieces, driven by the natal **Venus**.
Domain **houseofvenus.pl** (set on the Node site in hPanel on 2026-12-15, DNS propagating);
test URL https://august-olivedrab-shark-11.hostingersite.com.

- **Pictures to choose from (N99):** `lib/media-picks.ts` (setting `media_picks` {pick, old}; ready alternatives `MEDIA_ALTS`, today the covers of the panels in `lib/desk-alts.ts`, files `/gen/desk/<name>-<n>.jpg`). A pick wins over an upload and does not depend on «Custom»; `saveMedia` and `pickMedia` (lib/actions/admin.ts) keep every replaced picture in `old`. UI: `components/admin/PictureChoices.tsx` on the covers and in every tile of Admin › Images. Nothing made is ever deleted.
- **Covers and tiles (N98):** `COVER_KEYS`/`TILE_PIC_KEYS` in `lib/site-media.ts`, `components/ui/HubTiles.tsx` (9 tiles on a phone, then «Show all»), `AppBackdrop` behind the titles of the HOV APP.
- **Telegram (N95, N99):** function `hov-telegram` (commands only read), text of the guide in `lib/telegram-guide.ts`, page Admin › Guides › Telegram, documents written by `node scripts/telegram-doc.mjs`.

## Stack
- Monorepo pnpm + Turborepo, Node 22. `apps/web`: Next.js 16 (Turbopack, `src/proxy.ts` instead of
  middleware), React 19, Tailwind 4, next-intl 4 (`pl` default, `en`, `it`, prefix always),
  next-themes (light default), Lenis. `packages/astro` (`@hov/astro`): `computeChart`, `SIGNS`.
- Build: `cd apps/web && pnpm build` (runs `scripts/media-manifest.mjs`, `next build`,
  `scripts/standalone-assets.mjs`). Local run:
  `PORT=3100 HOSTNAME=127.0.0.1 node .next/standalone/apps/web/server.js` (kill old `next-server`
  first, a stale server serves an old public folder).
- Hosting: Hostinger Cloud, auto-deploy from GitHub `Adonis4Uit/hov2027` (now `HOV2027`) branch
  `main`. Standalone output, `node-linker=hoisted`.

## Supabase (project `kwtphyuywrnlxulanqsd`, eu-west-1)
URL `https://kwtphyuywrnlxulanqsd.supabase.co`, publishable key in `src/lib/supabase/config.ts`.
Auth URL config: Site URL `https://houseofvenus.pl`; redirect allow-list must contain
`https://houseofvenus.pl/**` (and the test domain while DNS propagates).

Tables (all RLS): `profiles` (role, locale, theme, venus…), `site_settings` (key/value JSON:
shop_enabled, announcement, shipping, reading_prices, payment, contact, payment_methods, fx, nav,
nav_extra, footer, hero_video), `products` (price PLN, optional price_eur; `i18n jsonb` = texts in the other languages, see `lib/piece-i18n.ts`: always read a piece with `listProducts(locale)`/`localizePiece`, names alone with `pieceNames(locale)`), `product_categories`,
`wishlist`, `orders`, `order_items`, `readings`, `articles`, `newsletter`, `site_pages`,
`site_media` (image overrides), `site_messages` (text overrides per locale),
`site_content` (oracle patches `tarot.N`, `number.N`), `tarot_decks`, `saved_charts`, `discount_codes`,
`discount_redemptions`, `email_log`. Edge Function `hov-mail` (all e-mails, see docs/emails/README.md). Payments and shipping providers (to connect when the shop goes live): docs/PAYMENTS-AND-SHIPPING.md. Route `/api/me/astro` saves the astral profile. Settings keys also: sections, home_blocks, zodiac_style, mobile_nav, maintenance, referral.
Functions: `is_admin`, `is_staff`, `has_role`, `place_order`, `set_order_status`,
`cancel_my_order`, `order_reading`, `admin_stats`, `piece_price`, `discount_for`, `check_discount`,
`my_referral_code` (place_order takes `p_code`), `refresh_fx`/`eur_rate`/`admin_refresh_fx`
(NBP rate, cron `hov-refresh-fx` every 6 h), `admin_media_list`.
Roles: customer (Venus User), moderator, editor, shop_manager, astrologer, admin.
adonis.gagliardi@gmail.com is admin automatically (trigger `handle_new_user`).
Storage: public bucket `media` (staff upload/update/delete).

## Where things live (apps/web/src)
- `lib/settings.ts` site settings · `lib/site-structure.ts` nav/footer/payment defaults ·
  `lib/catalog.ts` products · `lib/categories.ts` · `lib/oracle.ts` (+ `components/matrix/OracleProvider.tsx`)
  tarot/number overrides and decks · `lib/decks.ts` · `lib/tarot.ts` 22 arcana (n 1–21, 22 = Fool) ·
  `lib/numbers.ts` · `lib/site-media.ts` editable images · `lib/pages.ts` · `i18n/request.ts`
  (overlays `site_messages` on `messages/*.json`) · `lib/actions/admin.ts` all dashboard actions ·
  `lib/admin-i18n.ts` dashboard dictionary (it/en/pl) and `ACCESS` per role.
- Dashboard `app/[locale]/admin/*`: overview, products (+ editor), categories, orders, readings,
  users, journal (rich editor), pages, content (texts), oracle (decks, tarot, numbers), media
  (images), site (site editor: nav, footer, payments, hero video, live preview), sections (switches,
  home blocks, zodiac style, mobile nav, maintenance), discounts, emails, guides, newsletter,
  settings (shop switch, shipping, reading prices, FX, contacts + company/NIP, bank transfer).
  Shared admin UI: `Lightbox.tsx` (zoom), `Toaster.tsx` (notifications), providers in `AdminShell`.
- Image library: `components/admin/MediaLibrary.tsx` (uploads via `admin_media_list` + bundled
  `lib/bundled-media.json`), used by every `ImageUploader` and by Images.
- Public: home (hero with video loop `public/media/hero/hero-loop*.mp4`), shop (filters),
  product, venus guide, calculator, matrix, tarot (reading table), numerology, readings (paid),
  journal, atelier, drops, astrology (hub), about, account, auth pages, `/shipping` `/privacy` `/terms` `/p/[slug]`.
  Site-wide client context `components/ui/SiteUi.tsx` (zodiac style, sections, mobile nav); maintenance gate,
  phone bottom bar, service worker and referral capture are mounted in `app/[locale]/(site)/layout.tsx`.
- Build check: `pnpm install` works in the sandbox, but Google Fonts and Supabase are blocked there: run `npx tsc --noEmit`
  in apps/web and a compile-only build with the fonts swapped to a local file (restore the layout after). Final check:
  push to `main` and read the Hostinger build log
  (`hosting_get-deployment`). Syntax-only local check: TypeScript `transpileModule` on changed files.
- Assets: `public/media/{hero,products,venus,guide,oracle,tarot,decks,emblems,atelier,journal}`,
  `public/payments/*.svg` (MPL-2.0 `payment-icons`, CC0 `simple-icons`).

## Scripts and helpers (outside the repo, recreate if needed)
- `docs/decks/fetch_jobs.py` + `docs/decks/higgsfield-jobs.txt`: download Higgsfield results by
  job id (index: deck×100 + card n; 99 = card back; decks 1 Noir Déco, 2 Atelier Sketch,
  3 Celeste, 4 Rose Baroque, 5 Angels).
- Text strings: merge `{"en":{},"pl":{},"it":{}}` into `messages/*.json` (keep the 3 in parity).
- Tools: `components/tools/*` (gift finder, scanner), calculator dossier `components/calculator/StyleDossier.tsx`,
  canvas 3D sky `components/ui/Orbits.tsx`. Discounts/referrals in DB RPCs (`place_order` applies the code).
  Settings keys added: `maintenance`, `referral`, `decks_limit`, `sections`, `home_blocks`, `zodiac_style`, `mobile_nav`.

## Fitting room and HOV APP dashboard (session 8)
- `/fitting` + `/hovapp/fitting`: `components/fitting/*` (three.js mannequin, look reading, own pieces, pictures).
  Pieces: `site_settings.tryon_garments` (samples in `lib/tryon.ts` until saved). Options and HOV APP links:
  `site_settings.hov_app`. Prices: `site_settings.app_plans`.
- Admin › HOV APP: `/admin/hovapp` (`HovAppManager.tsx`), access key `hovapp`.
- The app's own tables (`app_*`) are designed but not created yet: see HANDOFF, session 8, Next 1.

## Fit engine (session 11): the Realistic mannequin
- Body: a scanned GLB per gender (`site_settings.hov_app.scanFemale/scanMale`, files in `media/gen/tryon/`), read
  once in the browser by `lib/fit/body.ts` into a `BodyMap`; if it cannot be read, `lib/fit/standin.ts`.
- Clothes are not models: they are cut in code on the BodyMap (`lib/fit/garments.ts`) from a piece's category,
  shape, colour, fabric (`finish`), and optional `cut` / `pattern`. Shoes are the foot's own surface lifted off it.
- Drawing: `components/fitting/engine.ts` (skeleton, skinning, poses, motions) + `fabrics.ts`; `Mannequin3D.tsx`
  hosts it for the `scan` style (Couture / Classic are the older sculpted figures, untouched).
- Checking: `lib/fit/audit.ts` + `GET /api/fit-probe` (see HANDOFF, session 11).
- Menus: `NavItem.children` (sub-menus), `site_settings.bottom_nav` (phone bar), page `/extra`.

## Venus Lab (session 12)
- `lib/lab.ts` (pure rules: wheel, tension, decans, scent, palette, sound, club tiers, measures), `components/lab/*`,
  pages `/wardrobe`, `/today`, `/date-night`, `/hunt`, `/trade-in`, `/certificate/[id]`, `/account/certificates`,
  `/account/club`. Switches: `site_settings.lab` (Admin › Venus Lab). Requests: table `house_requests`. RPCs
  `garment_certificate`, `birthday_code`, `resend_mail`. Texts: namespace `Lab`. Pictures: slots `lab.*`, `app.*`.
- App looks: `lib/app-skins.ts`; all app options live in `site_settings.hov_app` (`HovAppSettings` in `lib/settings.ts`).

## Fit engine, session 12 additions
- `trunk()` options added: `under` (the surface of what is already worn: the piece clears it), `folds`, `cap` (gusset),
  `open.blend / cut / cutFrom` (slanted lap, cutaway). `trunk()` returns `{piece, outer, u}` so legs can be laid on the
  seat (`legTube(..., shell)`).
- `skin.ts`: hanging cloth below the crotch is weighted by its distance from the leg.
- `lib/packshot.ts` `fabricOf` / `clothOf`: colour, swatch and a real-size, light-free tile of the cloth from a packshot.
- `lib/tryon.ts`: `GARMENT_FINISHES`, `GARMENT_PATTERNS`, `Garment.cut`, `Garment.pattern`; labels in `lib/tryon-labels.ts`.
- `lib/venus-wear.ts` (verdict, score, look per sign) + `components/fitting/VenusAdvice.tsx`.


## Session 14 additions
- Settings keys: `zine`, `seo`, `help`, `analytics` (`{enabled}`); sections `zine`, `help`, `comfort`.
- Tables: `privacy_requests`, `site_stats` (cookieless daily counters, rpc `track_hit`, `track_search`).
- Public routes: `/zine`, `/zine/[slug]`, `/help`, `/sitemap.xml`, `/robots.txt`.
- Admin routes: `/admin/zine`, `/admin/sitemap` (map + SEO), `/admin/help`, `/admin/stats`; quick search Ctrl/⌘ K.
- Salon alert triggers: `notify_salon_dm`, `notify_salon_wall`, `notify_salon_like` (kinds message, wall, like).

## Session 17 additions
- Scanner v2: `lib/face-scan.ts` (MediaPipe Face Landmarker 1.4.0 at runtime, colour reading, face shape) +
  `components/hovapp/SelfScannerV2.tsx`; `/hovapp/self` picks v2 or the classic `SelfScanner` from `hovApp.scanner`.
- App design: `lib/app-brand.ts` (`app_brand`), `lib/app-fonts.ts`, `lib/app-skins.ts`, `components/admin/AppDesignEditor.tsx`;
  in-app admin `/hovapp/admin`.
- Page header videos: `lib/page-videos.ts` (`page_videos`), `components/ui/PageVideo.tsx`, `PageHero page=`.
- Passports: `lib/passports.ts`, `components/account/PassportTools.tsx`, `components/hovapp/{PassportsBlock,VenusTodayWidget}.tsx`.
- Site effects: `siteTheme.fx` in `lib/site-themes.ts`, `NavMotion fx`, `components/layout/CardCursor.tsx`.


## Session 18 additions
- Feature switches: `lib/features.ts` (setting `features`) + `useFeature()` in `components/ui/SiteUi.tsx`; admin
  `components/admin/FeaturesEditor.tsx` (tab in Admin › HOV APP).
- Scanner extras `components/hovapp/ScanExtras.tsx` (helpers `scanImage`, `scanHistory/pushScan`, `garmentColour`,
  `colourFit` in `lib/face-scan.ts`; `lib/colour-names.ts`).
- App: `TodayExtras.tsx`, `Badges.tsx` (`lib/app-badges.ts`), `/hovapp/widget` (`WidgetView.tsx`), manifest shortcuts.
- Passports: `components/account/PassportExtras.tsx` (AffinityRank, PrintPassport, BirthdayVideoButton).
- Site: `lib/lunar-shop.ts`, `components/astrology/VenusPerfume.tsx`, `/venus-quiz` (`components/quiz/VenusQuiz.tsx`),
  `components/layout/SiteFxExtra.tsx` (SitePointer, SkyBackdrop, NightMode, `sunTimes`), `SiteFx` gained pointer, sky,
  curtainColor, curtainMark, curtainLogo.
- HOV APP without internet: `scripts/app-pack.mjs`, `/api/hovapp/pack`, `lib/offline/*`, `public/sw.js`, setting `app_offline`
  (details: `docs/HOV-APP.md` › Without internet).
- Skins with a photographic background: `lib/textures.ts`, pictures in `public/media/textures/`, used by the site (`lib/site-themes.ts`)
  and by the app (`lib/app-brand.ts`, `lib/app-skins.ts`). Each has a matching icon set.
- Raster menu icon sets in `public/media/tabs/<set>/` (`RASTER_SETS` in `components/icons/TabIcons.tsx`).

## Currency (from session 19)
Prices are set in PLN; every price may have its own euro price (empty = PLN at the day's NBP rate, `fx.eur_pln`).
The same rule lives in the database (`piece_price`, `app_price`, `order_reading_v2`). Helpers in `lib/money.ts`;
visitors outside Poland see euro first (`geoCurrency`). Number inputs use `components/ui/NumInput.tsx`.

## AI (session 19, 2026-12-17)

Guide: [AI.md](AI.md). Two Supabase Edge Functions (verify_jwt off, they check the caller themselves):

* `supabase/functions/hov-vision`: photos (face, garment, wardrobe). Settings `site_settings.vision`
  (`src/lib/vision-settings.ts`), client `src/lib/vision.ts` (`askVision`, `visionOp`, `toDataUrl`).
  Used by `SelfScannerV2` (applies `withAi` from `face-scan.ts`), `ScanExtras` › Garment, `tools/Scanner.tsx`.
* `supabase/functions/hov-ai`: text, staff only. Tasks agent/write/translate/summary, providers ovh, kilo (no key),
  nano, arliai, groq, gemini, openrouter, mistral. The agent has read-only tools (stats, orders, products, members,
  readings, app, ai) used through a ```tool JSON block, max 6 rounds. Settings `site_settings.ai`
  (`src/lib/ai-settings.ts`), client `src/lib/ai-client.ts` (`askAi`, `aiProviders`, `aiModels`).
* Table `vision_calls` (SQL in `supabase/sql/2026-12-17_vision_calls.sql`), read by `src/lib/ai-admin.ts`.
* Admin: `/admin/ai` and `/admin/hovapp?tab=ai` → `components/admin/AiManager.tsx` (photo side) with the text tabs from
  `components/admin/AiAssistant.tsx` (`AiChat`, `AiStudio`, `AiTextSettings`, `AiProvidersList`). Section `ai` in
  `ACCESS` (shop_manager, admin).

## AI Venus Studio (session 20, 2026-12-17)

* Route `/aistudio` (`components/aistudio/AiVenusStudio.tsx`), sections `home, chat, images, arliai, library, prompts,
  models, costs, control, app, settings, guide`. Components: `ImageStudio`, `ArliAiStudio`, `MediaLibrary`,
  `PromptVault`, `ModelsExplorer`, `ModelCard`, `ModelChip`, `AiCosts`, `AiControl` (`saveAi`, `ProviderSwitches`),
  `BillTag` (`BillTag`, `ProviderFilter`, `BillLegend`), `StudioGallery`, `StudioGuide`.
* `site_settings.ai` adds `subs` (subscriptions), `brain` (Venus + AI / Pure AI per place, house knowledge),
  `adminSite`, `adminApp` (switches) and `off` (switched-off services). Defaults in `src/lib/ai-settings.ts` and at the
  top of `hov-ai`.
* Tables `ai_images` (library: kind, source, album, favorite, nsfw, tags, cost_usd, est_usd) and `ai_prompts`;
  `vision_calls` adds provider, real_model, billing, est_usd. SQL in `supabase/sql/2026-12-17_ai_*.sql`.
* `supabase/functions/_shared/providers.ts` is the source of the providers (copied as `providers.ts` into `hov-ai` and
  `hov-vision`): keys with rotation, image creation (`makeImages`, ArliAI SD.Next with mask, hires, clip skip, flow
  shift…), catalogues, `arliaiLists`, `upscale`, real/hypothetical costs. hov-ai ops: providers, models, imgModels,
  arliaiLists, image, upload, gallery, imgUpdate, imgDelete, upscale, saveImage, ping, modelInfo, costs, prices, chat.
* Cost tags: `src/lib/ai-bill.ts` (`setBill`, `useBill`, `modelBill`, `provBill`, `groupModels`).


## AI Venus Studio 2 (session 21, 2026-12-17)

* Sections of `/aistudio`: `home, chat, vchat, images, arliai, library, vault, prompts, models, costs, control, app,
  settings, guide` (`vault` only for the owners of the vault). Skins `ivory | duo | night` and the entrance password
  switch in `site_settings.ai.studio` (`AiStudioLook`, `AI_STUDIO_DEFAULT` in `src/lib/ai-settings.ts`).
* Light skin inside a dark site: the root has `data-hov-light`; `globals.css` defines the light tokens for it and the
  Tailwind `dark` variant is `[data-theme="dark"]` minus `[data-hov-light]`. Dark skin: `data-theme="dark"` on the root.
* `components/aistudio/Icon.tsx` (line icons), `VenusChat.tsx` (table `ai_chats`: id, user_id, title, folder, pinned,
  settings jsonb, messages jsonb; photos are not saved), `Vault.tsx` + `src/lib/ai-vault.ts` (password kept in memory
  only; `vaultExtra` adds `private` + `password` to the calls of `lib/ai-client.ts` and `lib/ai-library.ts` while
  private mode is on).
* Private images: column `ai_images.private`, bucket `ai-private` (private), table `ai_vault` (keys `vault` {salt,
  hash, owners}, `gate` {salt, hash}, `fails:*`), RLS of `ai_images` = staff and not private. Only `hov-ai` (service
  role) reads them, for an owner with the password.
* `components/tools/ScanRing.tsx`: progress ring used by the three scanners while the AI answers.
* App: `app_brand.site` (link to the site, `components/hovapp/SiteBanner.tsx`); `hov_app.fitOpen` (`photo` | `last`).

## AI Venus Studio 3 (session 22, 2026-12-17)

* Shared image UI in `components/aistudio/`: `ZoomViewer.tsx` (full screen, zoom/pan/swipe), `ImageInfo.tsx`
  (`InfoImg` type, `ImageInfo` sheet, `ImageViewer<I>` = both; private images → vault ops), `ImageGrid.tsx`
  (`ImageGrid` views grid|large|list, `BulkBar`, `AlbumChips`, `ViewSwitch`, `useSelection`, `each`),
  `ModelTips.tsx` (`suggestFor(model)` → steps/cfg/sampler/flow/size/negative from the catalogue or the family,
  `ModelTips` card, `ModelTags`, `useAutoTips` = localStorage `hov-model-auto`).
* Used by `MediaLibrary.tsx` (Library + picker), `Vault.tsx` (VaultSection), `ImageStudio.tsx`, `ArliAiStudio.tsx`.
  `StudioGallery.tsx` is not mounted anywhere (old).
* `ImageStudio` generates one image per call (`runRef` counter = Stop), mode default `pure`.
* hov-ai: `vaultList` accepts `kind`, `source`; `vaultUpdate` accepts `tags`. Deployed as an entry stub that imports
  `supabase/functions/hov-ai/index.ts` from a pinned commit (v12).

## HOV APP areas, deep readings, promotions (session 23, 2026-12-17)

* `src/lib/app-areas.ts`: `AREA_DEFS` (key, path, label), `AreaMode`, `AreaRule`, `normalizeAppAreas`, `areaOf(path)`,
  `siteLinkAllowed`. Settings `appAreas` (`app_areas`) and `appPromo` (`app_promo`, `src/lib/app-promo.ts`) in
  `getSettings`; both in the `setSetting` allowed list (guard `hovapp`) and in the app config (`useAppConfig().areas`,
  `.promo`, passed by `app/[locale]/hovapp/layout.tsx`).
* App shell: `AreaGate` around the page, `PromoRunner` in a Suspense. `SiteLink` for links leaving the app.
* Server rules: `app_gate(kind)` handles `area.*` and `deep.*`; `app_unlock` returns `need: "closed"` for closed areas.
* Deep readings: edge function `hov-deep`, table `app_deep_readings`, UI `components/hovapp/DeepReading.tsx`.
* **Deep readings, managed (session 41, 25/12):** settings in `site_settings.ai_deep` (`normalizeDeep` in `lib/ai-prompts.ts`, shared by the
  dashboard and the edge functions: no `@/` imports there). `components/admin/DeepManager.tsx` = Admin › AI › Deep readings and the `ai` tab of the three doors
  (`DEEP_OF` in `lib/astro-hub.ts`). Diary = `gen_events` rows with `job = "deep:<kind>"`, one `detail.run` per reading; staff ops `test` / `clear`
  (`lib/deep-client.ts`). Prompts of the reports: `ai_gen.prompts` (`ReportPromptsCard.tsx`), used by `hov-gen` and `hov-ask`.
* Promotions: `app_join` (trial), `app_birthday_gift()`, `app_invite_redeem(code)`; code = first 10 hex chars of the id.

## Session 25 additions (2026-12-19)

* **Native shells** in `native/` (Capacitor Android = `/hovapp` only, Electron desktop = site + app), shared
  `native/VERSION` (1.0.0, +0.0.1 each release), workflow `.github/workflows/native.yml`, signing key from the edge
  function `hov-sign` (GitHub OIDC → Vault RPC `native_sign_key()`); site side `lib/native.ts`,
  `components/hovapp/NativeBridge.tsx`, `public/.well-known/assetlinks.json`. Guide: `docs/NATIVE-APPS.md`.
* **Matrix Pro**: `lib/matrix-pro.ts` (Ladini method: points, couple, chakras, age line, code, year) and
  `components/matrix/MatrixPro.tsx`; messages `MatrixPro`; section key `matrixPro`; on `/matrix#pro` and HOV APP Oracle.
* **Angel numbers**: `components/numerology/AngelHours.tsx`, messages `Angel`, section key `angelHours`.
* **House images**: constants point to `${SITE_URL}/gen/...`; route `app/gen/[...path]/route.ts` answers 307 to the
  server copy `/files/media/gen/...` (when «Use the files from» says server for site/app and the file exists) or to the
  Supabase public URL.
* **Vault backup**: `ai_images.backup` (other copy of a private image); hov-ai ops `vaultStore`, `vaultToServer`,
  `vaultToSupabase` (batches of 20); File manager card `VaultStoreCard` (private folder, owner only).

## Session 26 additions (2026-12-19 night)
* **AI generators (paid reports)**: `lib/gen.ts` (types, `normalizeGen`, `genList`, `genCalc` = numbers computed in the
  browser, `chineseOf`), `lib/gen-defaults.json` (10 products, made by a script outside the repo), `lib/gen-client.ts`
  (`genOrder` RPC, `genStart`/`genTest` → edge `hov-gen`, `printReport`). Pages `/reports`, `/account/reports[/id]`,
  `/hovapp/reports[/id]`; components `components/reports/*`; admin `components/admin/GenManager.tsx` = AiManager tab
  `gen` (products, orders, reviews, stats, test). DB: `gen_orders`, `gen_reviews`, RPC `gen_order`, `gen_set_status`,
  `gen_review` (`supabase/sql/2026-12-19_gen_engine.sql`). Setting `ai_gen`. Edge `hov-gen` v1 = stub importing
  commit 3033dfe from GitHub (re-deploy with the new commit after changing it). Guide: `docs/REPORTS.md`.
* **Energies 1–22**: `lib/energies.json` (made by `/home/claude/work/energies.py`, outside the repo) + `lib/energies.ts`
  (`getEnergies` with patches from `site_content` key `energy.<n>`, `CHAKRA_NAME`, `toArcanum`). Admin › Oracle tab
  «Energies 1–22» (`EnergyForm` in OracleEditor; `saveContent` accepts `energy.*`). Pages `/matrix/energy`,
  `/matrix/energy/[n]` (static params 1–22), strip on `/matrix#energies`, quiz `components/numbers/ArcanaQuiz.tsx`.
* `/numbers` (`components/numbers/NumberSearch.tsx`, `?n=` prefill), `/calculators` (ITEMS list in the page, pictures
  `public/media/reports/*.webp` from Higgsfield job f80bebcb).
* Sections `energies` (listed BEFORE `matrix` so `sectionOf` matches `/matrix/energy`), `numbers`, `calculators`,
  `reports`. Features `scrollFades`, `scrollPeek`, `scrollSwipe`, `scrollArrows`, `appReports`.
* **Scroll hints**: `components/layout/ScrollHints.tsx` = `ScrollHints` (site and HOV APP, switches from features) and
  `ScrollHintsCore` (admin); re-scan with a MutationObserver; scans `main`, `nav`, dialogs, `[data-scroll-root]`,
  `.hov-scroll-x` (CSS class in globals.css: no scrollbar, contained). Phone «Swipe» label = event `hov:strip`.

## Legal & compliance (session 27)
Cookie consent (`lib/consent.ts`, `hov_consent`, `consent_log`), legal documents in three languages with an
editing dashboard and PDF route, withdrawal form and e-mail, test-phase notices, reusable markdown → PDF engine
(`lib/pdf/`). Full guide: `docs/LEGAL.md` / `docs/it/LEGALE.md`.

## Session 28 additions (2026-12-20)
- AI policy: `lib/gen-policy.ts` + `lib/gen-text.ts`, editor `components/admin/GenPolicyEditor.tsx`; total switch
  `aiGate` in `lib/settings.ts`; admin helper `components/admin/AdminAiHelper.tsx`.
- Oracle tools strip `components/oracle/OracleNav.tsx`; header/menu groups (`menuGroups`).
- Images: `lib/media-defaults.ts` (Default 1 modern `gen/v1/…`, Default 2 classic; setting `media_defaults`),
  merged in `getMediaOverrides` (`lib/site-media.ts`); switch in `components/admin/MediaManager.tsx`.
- Fonts proxy `/api/gfonts/css` and `/api/gfonts/f/[...p]` (used by `lib/header-style.ts`).
- HOV APP: catalog `lib/app-catalog.ts`, `components/hovapp/AppExplore.tsx` (home block `explore`, More = `AppHubView`),
  design `venere`, skin `silk`, material `couture`; icons in `public/brand/` (old in `public/brand/legacy/`).

## Picture sets (2026-12-20)
Admin › Images chooses the built-in set: «1» modern 2026 (default), «2» the original darker classic pictures,
«3» modern classic (black/burgundy velvet, gold light), «Mix», or «4» = the owner's own saved snapshot.
`media_defaults` setting (`src/lib/media-defaults.ts`), paths in `src/lib/media-set-paths.ts`, resolution in
`getMediaOverrides()` (`site-media.ts`). «Custom» on = own uploads in `site_media` win. Files live in Storage
`media/gen/v1/…` and `media/gen/v3/…`, served through `/gen/<path>`. Details and job ids: `docs/media/generated.md`
and `docs/HANDOFF.md` session 29.

## Weight of the pages (22/12, session 39)
- **Texts for the browser** are no longer inside every page. `scripts/i18n-ns.mjs` (part of `build`) finds the message groups used by client components → `src/lib/i18n-ns.json`;
  `src/lib/i18n-store.ts` makes a version `it-<hash>`; `/i18n/it-<hash>.js` (`src/app/i18n/[file]/route.ts`) serves them, cached for a year; `components/layout/I18nProvider.tsx` hands them to next-intl.
  Texts changed in the dashboard change the hash by themselves. The service worker and the offline pack of the HOV APP keep the file.
- **Logo**: `public/brand/hov-logo-1.svg` (`#logo`, `#mark`), used with `<use href>` by `components/brand/Logo.tsx`. It is cached for a year: if the drawing changes, save it as `hov-logo-2.svg` and update the name.
- **Oracle**: the layouts send only the changes made in the dashboard (`patches`), the cards' own texts are in the code.
- **Videos** at the top of pages: `components/ui/useCalmVideo.ts` (after the load, never on slow or data-saving connections, paused off screen).
- **3D**: every new scene uses `mountStage` (`lib/stage3d.ts`) or, with its own renderer, `glSeat` of `lib/gl-budget.ts`; reflected rooms are made with `studioLight` or `keepRoom`.
- **Pictures in a plain `<img>`**: always `{...lightImg(src, shownWidth)}` (`lib/light-img.ts`); in three.js `planetMap(url)`. A new page video: keep the original, make a `.light.mp4`
  (`ffmpeg -an -vf scale='min(1280,iw)':-2 -c:v libx264 -crf 24 -preset slow -movflags +faststart`) and name it in `lib/hero-videos.ts`.

## Cards of the house and the playroom (23/12, session 39)
- **Decks (28/12/2026)**: 12 decks with 78 cards, `FULL_DECKS` in `lib/minor.ts` (a deck goes there only when its files are on the server), stories in `lib/deck-stories.ts`, page `/tarot/decks`. The new ones (liberty, porcelain, editorial, marseille, sola-busca) have their majors there too: `hd/01.webp…22.webp`, `hd/back.webp`. Switch `minorsVenus` (off): minors only from the Venus deck.
- **Tiles (28/12/2026)**: `lib/tile-pics.ts`: 120 pictures `gen/tiles/<key>.jpg` (lower-case names only: the importer refuses capitals), which tool shows which, for the site (`SITE_TILE`, `tilePicsNow`) and the app (`appPic`, `useAppPic`). Switch `tilePics`.
- **The 56 minor arcana** are files on the site server, not in the repository: `~/hov-files/public/decks/venus/` (`<suit>-NN.webp` 420 px, `hd/` 960 px), address `/files/decks/venus/…`. The 1909 ones stay in `decks/rws/` for who chooses that deck (`lib/minor.ts`).
- **Playroom**: `components/play/*`, each a section of its own that works on the site and in the app; `PlayRoom.tsx` (`ROOM`) is the wall of tiles of `/hovapp/play`. A new game = a component, a line in `ROOM`, a name in `PageNav`, a switch in `lib/features.ts`, a line in the app page.
- **Printing from the dashboard**: `lib/admin-print.ts` (labels with QR 70 × 37 mm, sheet of a piece), texts in `lib/admin-print-text.ts`.

## 3D and interactive things, and switches for one place only (24/12/2026)
Admin › 3D and interactive (`/admin/interactive`) reads `apps/web/src/lib/interactive.ts` (one line for each thing: kinds, how it is used, subject, places) and `lib/places.ts` (the places). A switch has its general value (`features`,
`venus_plus`, `lab`, `sections`, `home_blocks`) and, for things met in several places, exceptions in `site_settings.place_off` («feature:pigments@venus»). Every page calls `getSettings("<place>")`; client components keep using `useFeature`.
New search box: always `finder()` from `lib/find.ts` (accents, order and plurals do not matter) and, for garments, `pieceKeys()` from `lib/piece-words.ts`.
New 3D / interactive thing: switch in `features.ts`, subject in `option-topics.ts`, line in `interactive.ts`, `getSettings("<place>")` in its page, then `npx tsx scripts/check-interactive.ts` and `node scripts/check-messages.mjs` (0 mistakes).

### Card backs and the three doors (24/12/2026)
- Any card lying face down uses `<DeckBack />` / `<CardBack src />` (`components/matrix/CardBack.tsx`): the back of the deck in use; no back = stripes with ♀; `site_settings.card_back` own|stripes|frame.
- Admin › «Astro, Num, Matrix & Tarot» (`/admin/astro`) gathers everything about sky, numbers, cards: catalogue `lib/astro-hub.ts`. Nothing is stored there: same settings of the other sections.
- Uploading a picture: `components/ui/PhotoButtons.tsx` (TakePhoto only on touch devices, ChoosePhoto).
- Report notes: `gen_questions.kind` ask|explain + `gen_note()`; diary in `gen_events` (steps explain, ask), shown by `components/admin/ReportTalks.tsx`.
- Menus: three levels (entry › sub-menu › group). Venus = `lib/venus-world.ts`; `world:true` on a saved entry = its children follow that list. `linkOn(href, settings)` (`lib/places.ts`) decides if a menu link shows.

## The world of Venus and the portrait (24/12/2026, session 40)
- One list of everything about Venus: `lib/venus-world.ts` (menus and the index on /venus follow it). Whole pages hang on their switch through `PAGE_SWITCH` in `lib/places.ts` (`pageOn`), pages of signs included.
- `/portrait` (+ `/portrait/[rising|midheaven]/[sign]`): `computePortrait` in `packages/astro/src/portrait.ts`, `/api/portrait`, `components/portrait/*`. Works without the time of birth (possible Ascendants with their hours).
- `/venus/looks`, `/venus/[sign]/looks` (occasions, volume, capsule, seasons, accessories, ages, for him, aesthetics), `/venus/beauty`, `/venus/[sign]/beauty` (point of the body on the 3D mannequin, make-up, hair, photos), `/venus/school/[topic]` (eight lessons), `/venus/lookbook` (36 replaceable pictures).
- `/account/venus` «My Venus» = everything about the member's own Venus. All of it also under `/hovapp/…`, with the same components and `app`.

## Shop, club, own look, diary (24/12/2026, session 41)
- Guide for the owner: [SHOP-CLUB.md](SHOP-CLUB.md). SQL: `supabase/sql/2026-12-24_shop_club_reports_41.sql`.
- **Percentages and hours** live in `site_settings` (`look_price`, `bag_mail`, `club_gifts`, `member_look`, `ai_gen.again`), shapes and defaults in `lib/perks.ts`, `lib/my-look.ts`, `lib/gen.ts`. The database reads the same settings: `together_quote` / `place_order` (whole look or capsule, the higher one), `club_give` / `club_mine`, `bag_tick`, `gen_again` / `gen_order`.
- **Guests** may call only `freed_pieces` and `together_quote`. `piece_freed` and `gen_again_sent` are for the server only.
- **Cron**: `hov-bags` (every hour at :47) → `mail_event('bag_reminder', user)` → hov-mail; `hov-club` (07:19) → presents and yearly reports.
- **Own look**: `profiles.look` {skin, font}; `components/layout/MyLook.tsx` writes `<style id="hov-mine">`, kept ready in `hov.look` so that the page does not flash; never on /admin; the HOV APP takes the typeface only.
- **`readings` has two links to `profiles`** (`user_id`, `written_by`): name the relation in every query (`profiles!readings_user_id_fkey(…)`).
- **Prices**: always `<Price pln eur />` (`components/shop/Price.tsx`): it follows the currency chosen by the visitor (site and app). `priceFormatter` only for e-mails, JSON-LD and `<option>`.
- **Pictures under /gen**: a file missing on the site server is copied there once from Storage and then served from the server (Supabase free plan: 5 GB of cached traffic a month). Never point a component straight to the Supabase address of a picture. Addresses saved in settings or decks are turned into `/gen/…` when they are read (`lib/home-url.ts`, `lightUrl` in `lib/light-img.ts`, 24/12).

## Phone notifications (24/12/2026, session 41)
- Guide for the owner: [NOTIFICATIONS.md](NOTIFICATIONS.md). SQL: `supabase/sql/2026-12-24_phone_notifications.sql`. Switches: `phonePush` (account), `cardPush` (HOV APP).
- **Three ways**, chosen by `pushWay()` in `lib/push.ts`: `web` (Web Push: browsers, installed web app, iPhone only from the Home Screen), `native` (Android app ≥ 1.0.3:
  local notifications planned on the phone), `none`/`iphone`/`update` (explained in words).
- **Web Push**: `public/sw.js` (`push`, `notificationclick`) ← edge function `hov-push` (`webpush.ts` = RFC 8291/8292 with WebCrypto, `card.ts` = the same card as `lib/day-card.ts`) ←
  trigger `push_send` on `notifications` (reads its key from `push_keys`, sends with pg_net). `push_devices.everything` = also orders, messages, prices; otherwise only reminders.
- **The card of the day is one**: `lib/day-card.ts` (`dayCard(day, seed)`); `scripts/check-push.ts` compares it with the function's copy: run it after touching either.
- Reminders: `member_reminders.opts` {show, born}; `run_member_reminders()` writes the notice with `reminder_text()` (words in `site_settings.reminder_texts`, defaults in `lib/reminder-texts.ts` and in SQL: change both).
- Picture of the card in the notice: `/api/hovapp/card/image`. Signing out removes the device (`pushOff`).

## The 28 ideas of 24/12 (N48, session 41)
- Guide for the owner: [SELLING.md](SELLING.md). SQL: `supabase/sql/2026-12-24_n48_ideas.sql`. What each idea is made of (files, switches): HANDOFF, «Session 41», blocks A–E.
- **What a member keeps**: table `member_items(user_id, kind, ref, data)`, one for all the small things (diary of numbers, readings to check, saved folders…). In the browser always `useItems(kind)` from `lib/my-items.ts`: account when signed in, this phone for a visitor. A new thing = a new `kind`, no new table.
- **Sky of the cycles**: `packages/astro/src/cycles.ts` (Saturn and Venus returns, void Moon, Lilith, Chiron). Dates shown in client components come from the server as text (`dateTimeRange` differs between server and browser).
- **Question of the week**: `lib/week-question.ts`, table `week_answers` (moderated like the Salon), own questions in `site_settings.week_questions`.
- **Lists edited in Admin › Journal**: `vintage_places`, `reading_paths` (defaults in `lib/`, «back to default»).
- **Sold in person**: rpc `market_sale` (staff only, checks and locks the piece) writes a delivered order with `shipping_method = 'market'`; `mail_on_order` skips it. Undo = `set_order_status(..., 'cancelled')`. QR reading: `BarcodeDetector`, else `jsqr` loaded only when the camera opens.
- **Feeds**: `app/feeds/[file]/route.ts` + `lib/product-feed.ts`, always from `listProducts()` (so never drafts or Velvet Rope pieces). When the pieces come from the offline fallback (no `id`) the answer is 503, because an empty or invented list would make Google drop or show wrong products. `?currency=PLN|EUR` on a link sets the currency of the first visit (`startCurrency`).
- **Team alerts**: `admin_prefs.push text[]` → trigger `staff_push` on `admin_events` → notification kind `staff` → `hov-push` rings on every device of that person (list `ALWAYS`).
- **Interest in a piece**: rpc `piece_interest(days)`; advice in `lib/still-pieces.ts` (compared with the other pieces, so it holds for a quiet site too).

## The 21 ideas of the second list (N50, 25/12/2026, session 41)
- Guides for the owner: [PLAN-AND-LETTERS.md](PLAN-AND-LETTERS.md) (groups, Letters, Plan, From the sky). SQL: `supabase/sql/2026-12-25_n50_ideas.sql`. Files and switches of each idea: HANDOFF, «Session 41».
- **Sky module** `@hov/astro/skies` (`packages/astro/src/skies.ts`): chapters of the Venus cycle, stays in a sign, retrogrades, Lahiri shift and lunar mansions, planets seen from a city, touches of a day on a chart. Loaded in the browser only when a page needs it (`import("@hov/astro/skies")`).
- **Planned changes**: table `planned_changes` (what, data, at, back_at, status) → cron `hov-plan` every 2 minutes → `plan_tick()` does it and, with `back_at`, undoes it. What can be planned: `lib/plan.ts`. A failed change stays in the list with its reason and rings on the phone of the team (kind `plan`).
- **Groups and Letters**: groups are counted by the database (`group_counts`, `group_list`), never stored. A Letter goes only to people with the consent for the newsletter: `letter_start` fills `house_letter_queue`, cron `hov-letters` (10 minutes) → `letter_tick()` → `mail_event('house_letter', queue id)` → hov-mail. Daily limit `site_settings.house_letters.day` (80, Resend free plan = 100 a day with the other e-mails).
- **E-mail kinds** live in `lib/emails/house-emails.ts`; the function uses a copy: after a change run `node scripts/sync-mail-function.mjs`, push, then deploy the stub again.
- **Account**: `member_trash` (30 days, emptied by cron `hov-keep`), `my_sessions` (devices), `point_gifts` (Venus Points given with a link `/present/[code]`), steps of a return on `withdrawals`. `lib/returns.ts` holds the steps.
- **Old translations**: triggers `text_touch` write when a text changes; `lib/stale-texts.ts` compares the three languages.
- **Photo check and price hint** work in the browser and on our own data (`lib/photo-check.ts`, `lib/price-hint.ts`): nothing goes to outside services.
- **Words under the phone tabs**: `tabWord()` in `lib/cn.ts` closes the letters of a long word instead of cutting it with dots.
- **Computer header** between 1280 and 1440 px: the gaps shrink little by little (`lib/header-style.ts`); classes on `SiteHeader` do not win over that CSS.

### Readings of numbers and Matrix, classic and Couture (N67, 25/12/2026)
- `components/sheet/*` + `lib/sheet.ts`: `SheetBand` (a finished reading; `fold` in the app Oracle page), `SheetRoom` (date form + reading, the Couture pages), `SheetWall` (whole wardrobe), `SheetLinks` (strip classic / Couture).
- Facts counted in the browser (`lib/number-facts.ts`, `lib/matrix-facts.ts`) → `app/api/sheet/route.ts` → `lib/brain/number-read.ts` / `matrix-read.ts` (see `docs/BRAIN.md`).
- Setting `reading_rooms`; texts `site_content` `numlore.*` / `arclore.*`; switches `numbersCouture`, `matrixCouture`; admin tabs `sheets` and `lore`. The person stays in sessionStorage `hov.sheet`, this tab only.

## The D ideas (N73, 25/12/2026, session 41)
- Files, switches and texts of every D idea: HANDOFF, sections «25/12, evening» and «25/12, night». SQL: `supabase/sql/2026-12-25_b39_d_ideas.sql`.
- **Travel mode** `components/venus/TripMode.tsx`: works from the page alone; the cards' words come from the server once (`lib/brain/trip.ts`).
- **Library of the readings** `/admin/astro/library`: one list over the same `site_content` keys as the editors; own sheets in `site_settings`.
- **Notes for the AI** `/api/brain` + `functions/_shared/brain.ts`: what the brain knows about a person's facts, short, sent with the prompt.
- **Privacy centre** `components/account/PrivacyCentre.tsx`: 13 groups of data, counts, download, deletion.
- **Links check** `functions/hov-links` + `site_links`, **log with undo** `admin_undo_change` / `admin_undo_since`, **front page** of the dashboard `FrontPage.tsx`.
- **Phone tiles**: native Android widgets, see `docs/NATIVE-APPS.md`. **Wardrobe from photos**: `lib/closet-snap.ts`.
