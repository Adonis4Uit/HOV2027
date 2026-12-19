# Changelog — House of Venus

Newest first. Each entry is one work session; details (files, tables, commits) are in
`docs/HANDOFF.md`. Dates are 2026.

## 19 December — session 25 (native apps, Matrix Pro, angel numbers, files on the server)
- **Native apps 1.0.0**: Android APK «HOV Venus App» (HOV APP only) and «House of Venus» for Windows and Linux (site +
  HOV APP). The APK is built only once the owner stores the signing key in the Supabase Vault.
- **Destiny Matrix Pro** (on the site under the classic matrix and in HOV APP › Oracle): full octagram with 32 points,
  every point explained, couple matrix, chakra table, age line with today's age, matrix code, purposes, year arcanum.
- **Angel numbers and mirror hours** (Numerology and HOV APP): any number or hour, the mirror hour now and the next one.
- **House images** follow «Use the files from»: the server copy when it exists, Supabase otherwise.
- **Private vault on the server**: one button copies the private images to the server; the Supabase copy stays as a
  backup and you can go back at any time.

## 16 December — session 18 (21 ideas, each with its switch)
- **Fixes**: admin shield icon in the app, tighter header icons on phones when signed out, login from another browser
  no longer stuck, gifts now show pieces of the right Venus sign.
- **Extra features with on/off switches** in Admin › HOV APP › Extra features (night mode off by default).
- **Scanner**: scan history with summer/winter trend, before/after, live colour drape, couple scanner, «does this
  garment suit me?», pieces of your palette from the shop.
- **App**: outfit of the day and alert when Venus changes sign, voice reading, lunar shopping, Venus perfume, badges,
  «My Venus today» page with home-screen shortcuts.
- **Passports**: affinity ranking, printable A4 passport, birthday video.
- **Site**: lunar shopping calendar, «Which Venus are you?» quiz, curtain colour and logo, custom mouse pointer,
  animated sky background, night mode after sunset, two new menu icon sets made with Higgsfield.

## 16 December — session 17 (scanner v2, app design, effects)
- **New colour scanner in the HOV APP**: it finds the face by itself (478 points, eyes and iris included), with a
  live camera guide that shoots on its own when the face is steady, or a photo. A realistic scan animation (mesh,
  laser, measures) is followed by screens: season and nuance, warmth/depth/brightness/contrast gauges, palette,
  face shape with advice for necklines, earrings, glasses and hair, your Venus, and a card to share. The previous
  scanner is kept and can be chosen again in Admin › HOV APP.
- **HOV APP design**: admin-only skins, fonts and stars, logo and texts (Admin › HOV APP › Design, also inside the
  app); visitors' "Dress the app" has 3 new colourings, default **Nero cobalto**.
- **Admin panel inside the app** (shield icon for admins), synced with the website.
- **Venus Passports**: compare two passports, gift postcard, next birthdays; in the app the «Your Venus today»
  widget and the passports list.
- **Video in the page headers**: each page can have its own loop (default: as before), one-click reset.
- **Site**: 3 new skins (Cobalt black, Venus nocturne, Sand & terracotta); page change with velvet curtain or star
  shower, sparkles on cards (Admin › Theme Site › Effects, default = original).
- Fixed: "Calculate your Venus" from the home could open a blank error page after an update.

## 16 December — session 16 (previews, hero videos, Venus page)
- **Admin previews** (Header look, Site editor, Fan menu): one shared device preview with 12 real screen
  sizes (iPhone SE → Full HD), wider default phone (412 px) and tablet (834 px), rotate, frame on/off,
  reload and open; the last choice is remembered.
- **Phone header tighter**: new sliders for icon gap, icon size and space from the logo on phones
  (defaults 0 / 26 px / 10 px); the search icon no longer touches the centred logo.
- **5 new hero videos** (Moon, Atelier, Garnet, Salon, Garden) besides Still and Halo, plus "Random":
  Admin › Site › Hero.
- **Venus guide page**: instead of "Find your Venus", the visitor who already has birth data sees a compact
  card with their Venus (emblem, degree, element, Sun and Moon) and "Your wardrobe" / "Recalculate";
  without data a mini finder (date, time, place) whose **Reveal** opens the calculator already filled in,
  to be confirmed there.
- **Venus Passports** (Account › Venus Passports, also in the member menu): your passport and those of the
  people you keep, as cards (emblem, Venus, Sun, Moon, Ascendant) with Open passport, Matrix, Numbers,
  Wardrobe; "New Venus Passport" opens the calculator on "someone else"; under a result calculated for
  someone else a "Save this Venus Passport" bar.
- Buttons grow with their text (wrap, balanced, smaller letter spacing on phones): no text cut or squashed.
- Phone header: icons spread from beside the logo to the edge, larger profile circle (34 px); both editable.
- **Venus Passport** is now the name everywhere (Paszport Wenus, Passaporto di Venere); on Astrology the
  button reads "Create my Venus Passport" with "Calculate my Venus" underneath.

## 16 December — session 15 (header, menus, speed, docs)
- **Header look editor** (Admin › Menus › Header look): 9 ready-made skins (Classic, Original, Atelier,
  Editorial, Minimal, Noir, Glass, Couture, Plum), layout per device (logo left / centred / right,
  menu right, magazine two rows), 14 typefaces (Tenor Sans by default), size, weight, letter spacing,
  gaps, colours, hover and opening effects, drop-down size, logos for light and dark (upload your own),
  per-entry style, right-side items, live preview on desktop/tablet/phone, "Back to the original".
  Default header: narrower side margins, Tenor Sans 10 px, line under the entry on hover.
- Header: the Astrology entry is aligned with the others; its drop-down opens with **Astrology**, then
  Matrix, then Numerology.
- **Social drop-down**: Social then **Salon** (in the phone menu Salon comes right after Social).
- **Member menu** (avatar) fully editable in Admin › Menus › Member menu; Salon added after My Destiny Matrix;
  **My account** is now a pale highlighted bar (plum/gold, see-through) under the dark Admin bar, also in the phone menu.
- **Fan menu**: more space above the opening button; distances (button → first sphere, between spheres,
  curve) editable per opening type; live preview; "whole fan menu as at the start".
- Phone bottom bar: "Back to the original".
- Shop: the category strip has its own arrows on mouse screens.
- Astrology: the "Explore in 3D" tile is shown on tablets and phones too (no more grey hole).
- Venus sign pages: the Journal + "A reading for this Venus" row fills the width (wide reading card).
- Home: the social ribbon is endless (never an empty space), two rows when there are many posts,
  a gold pop when a post is opened.
- Custom cursor stays visible over opened posts and every pop-up.
- **Speed**: photos are made lighter in the browser before upload (max 2560 px, WebP);
  Admin › Images › *Image speed* re-encodes heavy Storage pictures in one click; the page covers are
  resized right after each server start.
- **Documentation**: README, AGENTS.md, docs/DEPLOY.md, FEATURES.md, ADMIN.md, DATABASE.md,
  ARCHITECTURE.md (rewritten), this CHANGELOG.

## 16 December — session 14
Sitemap and robots, SEO editor (Admin › Site map & SEO), help centre `/help`, reading comfort panel,
Salon alerts (messages, wall, likes), Ctrl K command palette in the dashboard, order progress and
tracking, anonymous statistics (Admin › Statistics), Zine, "Your data" (export / requests).

## 16 December — session 13
Cosmic Hold (hold a piece 24 h), Velvet Rope (hidden pieces), Venus match alerts, site notifications
and Admin › Notifications, shop off hides the shop everywhere.

## 16 December — session 12
Venus Lab (astral wardrobe and experiments), Matrix by chapters, HOV APP scanner choice page,
Salon moderation tools, app order e-mail.

## 16 December — session 11
Fit engine v2 (realistic mannequin, now paused), fit probe, fitting room close-ups and studio stills,
header fixes on tablets.

## 15–16 December — sessions 6–10
HOV APP (`/hovapp`) with its own users, credits, plans and skins; 3D fitting room; Google/Facebook
login; image-to-3D experiments; order e-mails; many page upgrades (see HANDOFF).

## 15 December — session 5
Social v2 (house posts with photos/videos), About flip cards, Matrix for two, number of the day,
the Salon (community), page transitions, notifications.

## 15 December — session 4
Generated editorial media (Higgsfield → Storage), cinematic page heroes, social posts, 404 page,
Matrix purposes.

## 15 December — session 3
E-mail system rebuilt (Resend, three languages, gender-neutral), mobile navigation motion,
Mars and Mercury in the chart, "for your Venus" in the shop, users management, newsletter unsubscribe.

## 15 December — session 2
Section switches, maintenance mode, discounts and referrals, sales on pieces, Admin E-mails and Guides,
footer legal line, About page, dashboard lightbox.

## 14–15 December — session 1
Backend (auth, roles, shop, orders, paid readings, journal, newsletter), the Studio dashboard, image
library, pl/en/it everywhere, dual PLN/EUR prices, tarot reading table with decks, hero video loops.
