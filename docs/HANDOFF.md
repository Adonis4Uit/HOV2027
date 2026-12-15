# House of Venus — handoff

Last update: 2026-12-15, end of session 1 (Claude, owner adonis.gagliardi@gmail.com).
Read `CLAUDE.md` (rules) and `docs/PROJECT.md` (architecture) first.

## State of the site
Live at houseofvenus.pl (DNS propagating, up to 24 h) and at the Hostinger test URL. Auto-deploy
from `main`. Supabase Auth: Site URL `https://houseofvenus.pl`. **To check:** the redirect
allow-list currently has `houseofvenus.pl/api/auth/callback`; it should be
`https://houseofvenus.pl/**` (the app sends `/api/auth/callback?next=…`, and the locale paths),
plus `https://www.houseofvenus.pl/**` and, until DNS is done,
`https://august-olivedrab-shark-11.hostingersite.com/**`.

## Done (session 1)
- Full backend (auth, roles, shop, orders, paid readings, journal, newsletter) and the Studio
  dashboard; everything editable: texts (`/admin/content`), images (`/admin/media`), pages,
  categories, oracle (decks, tarot, numbers), site editor (`/admin/site`: menus, footer, payment
  marks with images and order, hero video), settings (FX NBP, shipping, contacts…).
- Image library in every image field (uploads + bundled site images).
- pl/en/it everywhere; language and light/dark theme saved per account (`profiles.locale`,
  `profiles.theme`); admin opens in the profile language.
- Shop: dual prices, super-filters, DB categories; product editor rebuilt.
- Tarot reading table with decks; home "readings" band card fan now opens on scroll (`CardFan`).
- Hero video loops (still = default, halo) selectable in the site editor.
- Zodiac emblems ready in `public/media/emblems/*.webp` (not used in pages yet).

## Tarot decks (done at the end of session 1)
7 decks in `tarot_decks` and `public/media/decks/<slug>/NN.webp` + `back.webp`:
`venus` (house, default), `rws` (1909, active), `angels` (active), `noir-deco`, `atelier-sketch`,
`celeste`, `rose-baroque` (inactive: the owner chooses up to 3 active in Admin › Oracle › Decks).
Higgsfield job ids in `docs/decks/higgsfield-jobs.txt` (5 cards regenerated after a safety flag:
the Devil of decks 1–2, Wheel and Sun of deck 4, Sun of deck 5).

## Next (owner's requests, in order)
1. Check the decks on the site; card titles printed in the images are English (classic style).
2. **Astrology hub page** (`/astrology`): Matrix, tarot, numerology, planets in transit, Venus;
   richer, animated **Matrix** page; **calculator** with animated planets/orbits; use emblems in
   the astral profile and Venus pages; fuller astral profile page.
3. **Web app (PWA)**: installable, bottom tab bar (Today, Shop, Oracle, Readings, Profile); user
   option on mobile: hamburger menu or bottom icon bar (saved in profile).
4. **Clothes scanner** in the app: photo → analysis (Venus sign, fabrics, colours) with scan
   animation.
5. **Product page**: zoom gallery desktop, swipe/pinch on mobile, fuller details and colours;
   shop page and home: more effects, transitions, sections.
6. **Branded e-mails**: Resend (domain houseofvenus.pl) or Hostinger SMTP noreply@, templates in
   pl/en/it (registration e-mail in English per owner), set in Supabase Auth SMTP.
7. Venus profile driving the whole site (suggestions "for you", compatibility badges).
8. Gift finder; check missing pages; general polish of layouts on mobile.

## Session-end rule
At the end of every session update this file + push, and send the owner an Italian summary.
