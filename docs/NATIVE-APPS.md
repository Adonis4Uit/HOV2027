# The native apps — Android «HOV Venus App» and «House of Venus» for Windows / Linux

Everything lives in `native/`. The pages are the **live site**: anything changed on houseofvenus.pl or in the
dashboard is already in the apps, no new version needed. A new version is only for the window around it
(icon, menu, links, offline page…).

| App | What it opens | Files you get |
| --- | --- | --- |
| **HOV Venus App** (Android, Capacitor 8) | `houseofvenus.pl/hovapp` only | `HOV-Venus-App-<v>.apk` |
| **House of Venus** (Windows and Linux, Electron) | the boutique **and** the HOV Venus App (menu: Ctrl+1 boutique, Ctrl+2 app) | `House-of-Venus-Setup-<v>.exe` (installer), `House-of-Venus-Portable-<v>.exe`, `House-of-Venus-<v>.AppImage` |

Download: the repository's Releases, tag `native-v<version>` (the newest is «Latest»):
https://github.com/Adonis4Uit/HOV2027/releases/latest

## Versions (rule)
* One version for all the native apps: `native/VERSION`. It **starts at 1.0.0 and always goes up by 0.0.1**
  (1.0.1, 1.0.2 … 1.0.9, 1.1.0 …), never jumps. Write the changes in `native/CHANGELOG.md` (`## x.y.z`, EN + IT).
* Push to `main` with a change in `native/` → GitHub Actions (`.github/workflows/native.yml`) builds the APK, the
  Windows installer + portable and the Linux AppImage, and creates the Release `native-v<version>` if it is not
  there yet (if it is, the files are replaced). The repository is public: these builds cost no minutes.
* The Android `versionCode` comes from the version (1.2.3 → 10203), so each new APK installs over the old one.

## Android: how it behaves
* Pages of the app stay inside; the boutique's pages open in a browser tab (`MainActivity.isSitePage` on the
  Android side, `components/hovapp/NativeBridge.tsx` for in-page links). Sign-in returns, password reset and
  payments (Stripe, Przelewy24) stay inside.
* Google / Facebook / Apple sign-in: those pages refuse app windows, so the app opens them in a browser tab
  (`AppAuth` with `skipBrowserRedirect`) and the return to `/api/auth/callback` comes back into the app as an
  **App Link**, checked by `apps/web/public/.well-known/assetlinks.json` (package `pl.houseofvenus.hovapp` and the
  key's SHA-256). Links to `/hovapp` in e-mails open the app too.
* The site knows it is in the app from the user agent (`HOVApp/<v>` Android, `HOVDesktop/<v>` computer):
  `lib/native.ts`; the «install the app» offers are hidden there (`installStore`, `AppInstall`, `Opening`).
* Camera permission for the self scanner. Offline page `native/android/www/offline.html` (PL / EN / IT), only for pages that are not kept.
* **Without internet (from 1.0.2).** `native/android/pack.mjs` runs in the build and puts a first copy of the app from the live site in
  `assets/pack` (32 pages × 3 languages, program, pictures; not in git; about 40 MB more in the APK). `OfflinePack.java` answers from it when
  the phone has no network, and always for `/_next/static/` (addresses that change with the content: faster start). The newer copy kept by
  the page (service worker, `docs/HOV-APP.md` › Without internet) comes first. If the site does not answer during the build, the APK is made
  without the copy, with a warning. On the computer the copy is the service worker's one: it needs one visit with a network.

* **Notifications (from 1.0.3).** The WebView has no Web Push, so the app uses `@capacitor/local-notifications`: the page
  (`components/notifications/NativeReminders.tsx`) plans the member's reminders of the next 30 days on the phone (at most 400) and plans them
  again at every visit or change; a tap opens the page of the notice inside the app. Channel `reminders`, white icon
  `res/drawable-*/ic_stat_hov.png`. The phone asks for permission the first time. Shop notices (orders, price drops…) reach the phone only
  through the site opened in Chrome or the installed web app (Web Push, `docs/PROJECT.md` › Phone notifications). An older APK says «update».

* **Widgets of the home screen (from 1.0.4).** `DayWidget` (card and Moon of the day) and `MoonWidget`, both drawn by `HomeWidgets.java`; layouts
  `res/layout/widget_*.xml`, sizes `res/xml/widget_*.xml`, names in `res/values{,-pl,-it}/strings.xml`. Every two days they ask the site for
  the names of the 22 cards and the Moon of 15 days (`/api/hovapp/widget?l=&d=`) and, once a day, for the picture of the card
  (`/api/hovapp/card/image?v=card`); the card of the day is worked out on the phone (`HomeWidgets.card`, twin of `lib/day-card.ts`). The page tells
  them language, deck and date of birth through the plugin `HomeWidgetPlugin` (`components/hovapp/WidgetSync.tsx`, `lib/native.ts`) and offers
  the button «add to the screen» on `/hovapp/widget`. Android refreshes them every two hours and whenever the app opens. Switch `homeWidget`.
  The iPhone has no way to give tiles to a site: there the page explains the shortcut.

## The signing key (important)
The repository is **public**, so the Android key is never in it (`.gitignore` blocks `*.p12`, `*.jks`,
`keystore.properties`). It lives in **Supabase Vault** (secrets `hov_android_ks` = PKCS12 in base64 and
`hov_android_pass`). The build asks GitHub for an OIDC token (audience `hov-sign`) and sends it to the edge function
`hov-sign` (`supabase/functions/hov-sign`), which checks it is GitHub, this repository (ids 1496852750 / owner
226127874), the `main` branch, the workflow `native.yml`, a push or a manual run, and only then reads the key through
`public.native_sign_key()` (service role only, `supabase/sql/2026-12-19_native_sign.sql`). The build checks the APK
signature: SHA-256 `72:FB:57:BE:9D:CB:65:48:B5:77:65:91:3B:BE:C5:66:21:30:E9:91:7F:4D:7B:50:E8:20:36:E3:AB:F3:68:BE`.
**Never lose or change this key**: every future APK must be signed with it, or it will not install over the
previous one (and `assetlinks.json` would have to change).

## Windows: what to expect
* Not signed with a paid code-signing certificate: the first time Windows SmartScreen says «Windows protected your
  PC» → «More info» → «Run anyway». The portable runs without installing.
* The app checks the Releases for a newer version 8 s after starting (Help › Check for updates) and offers the
  download (Windows: the installer, Linux: the AppImage).
* Settings (start page boutique / app / last page, window size, zoom) in the user's app-data folder `settings.json`.

## Change something
* Android window: `native/android/capacitor.config.json` (start address, allowed hosts), `native/android/android/`
  (Java in `app/src/main/java/pl/houseofvenus/hovapp/MainActivity.java`, icons and splash in `app/src/main/res`).
* Computer app: `native/desktop/main.js` (menu, texts PL / EN / IT, links), `preload.js`, `offline.html`,
  icons in `native/desktop/build/`.
* Then raise `native/VERSION` by 0.0.1, add the `## x.y.z` section to `native/CHANGELOG.md`, push.
