# House of Venus — handoff

Last update: 2026-12-15, end of session 2 (Claude, owner adonis.gagliardi@gmail.com).
Read `CLAUDE.md` (rules) and `docs/PROJECT.md` (architecture) first.

## State of the site
Live at houseofvenus.pl (DNS propagating, up to 24 h) and at the Hostinger test URL. Auto-deploy
from `main`. Supabase Auth: Site URL `https://houseofvenus.pl`; redirect allow-list set by the owner
(`https://houseofvenus.pl/**`, `https://www.houseofvenus.pl/**`, the hostingersite test domain, callbacks).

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

## Done (session 2, 2026-12-15)
- **Build check**: this sandbox cannot install npm packages; the Hostinger build (TypeScript included) is the
  check. A failed build does not publish (the live site stays on the previous version). Read it with the
  Hostinger connector `hosting_get-deployment` (user `u866475500`, domain `houseofvenus.pl`).
- **Bugs**: `site_media_url_check` now accepts `/media/...` (library picks work); italic/descender clipping in
  `.hov-mask` and `[data-reveal="mask"]` (globals.css); Oracle deck strip padding; categories, decks and pages
  shown in the dashboard language.
- **Dashboard**: `components/admin/Lightbox.tsx` (zoom, pinch, arrows: `useLightbox`, `ZoomButton`) on every image
  field, media tiles (contain + blurred backdrop), library and decks; `Toaster.tsx` notifications;
  new sections `/admin/sections` (SectionsManager: site sections on/off, home blocks order, zodiac style
  line/emblem, mobile nav bar/menu/choice, **maintenance mode**), `/admin/discounts` (codes, referral settings,
  CSV), `/admin/emails` (preview per language/device, copy HTML/subject, SMTP guide), `/admin/guides`
  (`lib/admin-guides.ts`). Settings › contact has company, NIP, REGON, "show in footer".
- **Settings keys** (`site_settings`): `sections`, `home_blocks`, `zodiac_style`, `mobile_nav`, `maintenance`,
  `referral` ({enabled, friend_percent, owner_percent}); `contact` gained company/nip/regon/legal_visible
  (NIP is a placeholder `PL0000000000`). Types and defaults: `lib/sections.ts`, `lib/settings.ts`.
- **Sections**: `sectionOn(key)` makes section pages 404 when off; menus/footer filter with `linkAllowed`.
  Atelier is OFF; scanner and gifts are OFF (pages not built yet).
- **Shop**: sale price per piece (`products.sale_price`, `sale_price_eur`, `sale_ends_at`; editor card "Sale");
  `withSale()` in `lib/catalog.ts`; shop "Sale" chip and `?sale=1`, card tag −NN% with shine, product page
  countdown; product page gallery with lens zoom + swipe (`components/shop/ProductGallery.tsx`).
- **Discounts/referrals (DB)**: tables `discount_codes`, `discount_redemptions`; `orders.discount`,
  `orders.discount_code`; `profiles.referred_by`; functions `piece_price`, `discount_for` (internal),
  `check_discount`, `place_order(…, p_code)`, `my_referral_code`, trigger `orders_discount_status`
  (reward code THANKS-xxxx to the referrer when a referred order becomes paid; cancel/refund frees the use).
  Checkout code field (`CheckoutForm.tsx`), `?ref=CODE` remembered (`RefCapture.tsx`), account ReferralCard.
- **Birth data**: `useBirth()` / `rememberBirth()` (`components/auth/useBirth.ts`) pre-fill hero, calculator,
  Matrix, numerology, readings; account profile: delete birth data, **saved charts** (`saved_charts` table,
  `components/account/SavedCharts.tsx`, actions `saveChart`/`deleteChart`), Venus emblem in the profile.
- **Pages**: `/astrology` hub (live sky `lib/sky.ts`, moon phase, tools, emblem wheel), `/about` (parallax,
  chapters, count-up, flip cards, process, company details); Venus guide hero with night sky + sign rail;
  calculator with `CosmicBackdrop` + `Orbits`; Matrix `ArcanaRibbon`; home Manifesto with aurora, word reveal
  and `VenusCycler`; Arrivals band. Shared: `components/ui/{CosmicBackdrop,Orbits,SignGlyph,SiteUi,CountUp,ParallaxStack}.tsx`.
- **Web app**: manifest with shortcuts, `public/sw.js`, install button + iOS hint in the phone menu,
  `BottomBar.tsx` (phone tab bar; owner/visitor choice saved in `profiles.mobile_nav`).
- **E-mails**: `docs/emails/build.py` → `docs/emails/*.html` + `public/email-templates/` (index.json, previews).
  Supabase templates not pasted yet (owner does it from Admin › E-mails). Recommended SMTP: Brevo (or Resend).
- **Copy**: the house is in **Warsaw** (all texts, settings, e-mails).
- Higgsfield is connected in chat but the sandbox cannot download from its CDN (cloudfront is blocked):
  to bring new AI images into the site use a Supabase Edge Function that fetches the URL into Storage,
  or ask the owner to upload them. The only zodiac set found in Higgsfield is the 12 emblems (already in repo).

## Next (owner's requests, in order)
1. Owner: paste the Supabase e-mail templates (Admin › E-mails) and set SMTP (Brevo); real NIP/REGON in Settings.
2. **Users management upgrade** (filters, detail page with orders/readings/charts/referrals, notes, block,
   newsletter flag, CSV) and **shop management** upgrade (bulk status/sale, stock views, low-photo warnings).
3. **Clothes scanner** (`/scanner`, section `scanner`): photo → Venus sign, fabrics, colours, scan animation
   (needs an AI vision call server-side; key in Hostinger env vars).
4. **Gift finder** (`/gifts`, section `gifts`): pick the recipient's birth date or saved chart → pieces.
5. **Venus personal across the site**: "for you" badges/sorting in shop from `profiles.venus_sign`.
6. More home interactions (e.g. DropFeature/Journal motion), mobile polish pass on every page, Atelier content
   when the owner wants it back on.
7. Optional: zodiac icon set from Higgsfield (cheap model) if the owner wants a third style besides line/emblem.

## Session-end rule
At the end of every session update this file + push, and send the owner an Italian summary.
