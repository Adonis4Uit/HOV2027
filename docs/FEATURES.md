# Features of houseofvenus.pl — page by page

Every page exists in `/pl` (default), `/en`, `/it`. Every section can be switched off in
Admin › Sections & modules (it then answers 404 and disappears from menus, sitemap and search).

## Everywhere
- **Header**: menu with sub-menus (Astrology › Astrology, Matrix, Numerology), languages, PLN/EUR,
  light/dark theme, search (Ctrl/⌘ K), notifications bell, account, bag. Look fully customisable in
  Admin › Menus › Header look (skins, layouts per device, fonts, spacing, logos, per-entry style).
- **Venus ticker** under the header: where Venus is now and when it changes sign.
- **Fan menu** (floating ♀ orb): spheres to every main section, back-to-top ring; style, opening,
  distances editable.
- **Phone bottom bar** (Today, Venus, Oracle, Extra, Readings, Shop, Profile) or full-screen menu.
- **Search palette** over pieces, articles, pages, signs.
- **Reading comfort** (footer): text size, contrast, calm motion, readable font, underlined links, spacing.
- **Install as app** (PWA), offline page, service worker.
- **Custom cursor** on computers, page transitions, Lenis smooth scrolling, sideways strips with
  arrows on mouse screens.
- **SEO**: sitemap with pl/en/it alternates, robots, Open Graph, JSON-LD (Organization, WebSite,
  Product, Article, FAQ).
- **Anonymous statistics** (no cookies): pages, visitors per day, searches, devices.

## Shop and pieces
- `/shop`: category strip (with arrows), sale, filters (size, era, price, Venus sign, element),
  "pieces for your Venus", sold archive.
- `/shop/<slug>`: gallery with zoom, price PLN/EUR, size guide, hold a piece for 24 h, wishlist,
  Venus match, share.
- `/drops`: Venus-transit capsules. `/velvet`: hidden pieces (code or own Venus).
- `/checkout`: bank transfer / BLIK now, cards and Przelewy24 ready for when keys exist; discount and
  referral codes. Order e-mails in the customer's language. `/certificate/<id>`: digital certificate
  of a bought piece. Trade-in and gift finder (`/trade-in`, `/gifts`).

## Astrology
- `/venus` and `/venus/<sign>`: the Venus calculator (date, time, place), the full guide of each sign:
  wardrobe, palette, rituals, pieces, oracle card, affinity wheel, Venus in the sky, journal and
  a reading.
- `/astrology`: planets today with emblems, retrogrades, coming sign changes, the 3D sky,
  the Moon month by month.
- `/matrix`: Destiny Matrix with arcana and destiny lines. `/numerology`: personal numbers.
- `/tarot`: reading table with several decks (Rider–Waite–Smith 1909 public domain and house decks).
- `/today`: what to wear today from the real Moon and the card of the day.
- `/date-night`: two Venus signs, two looks. `/readings`: paid personal readings (ordered and answered
  from the dashboard). `/calculator`.

## Tools (Extra)
- `/extra`: 3D fitting room (`/fitting`, paused for now), clothes scanner (`/scanner`, in the
  browser), Venus Lab astral wardrobe (`/wardrobe`), the HOV APP.
- `/hovapp`: the app (separate users and credits, synced with the site): daily card, plans,
  skins, mannequin.

## Magazine and community
- `/journal`: articles with reading tools (progress, listen). `/zine`: magazine issues with glyphs
  and listening.
- `/social`: Instagram/TikTok previews and the house's own posts; on the home an endless ribbon that
  pauses on hover and pops the card you open.
- `/salon`: the community (threads, wall, likes, direct messages, reports, notifications).
  `/u/<handle>`: member pages.
- `/help`: help centre with search, deep links and FAQ data.

## Account
- Sign in / register / reset password (e-mail, Google, Facebook), profile with the astral chart,
  orders with progress and tracking, wishlist, saved charts, settings (language, theme,
  notifications), my data (export and deletion requests).

## E-mail
All automatic e-mails (welcome, orders, readings, holds, Venus alerts, newsletter, notifications)
are sent by the Supabase Edge Function `hov-mail` through Resend, in the language the person uses;
templates editable in Admin › E-mails.
