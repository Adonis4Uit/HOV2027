# House of Venus — handoff (2026-12-15)

Repo `Adonis4Uit/hov2027` (moved to HOV2027), auto-deploy to Hostinger test site
https://august-olivedrab-shark-11.hostingersite.com in ~1.5 min after push to main.
Supabase project `kwtphyuywrnlxulanqsd`. Never commit secrets.

## Done in this session
- Languages pl (default) / en / it everywhere; profile language reopens site and dashboard (admin
  opens in profile language, English default). Mobile header "PL · zł" dropdown; compact
  language/currency/theme row at top of the mobile menu. Light theme default; theme saved in
  `profiles.theme`.
- PLN base prices; EUR from NBP rate (cron every 6 h, `eur_rate()`), per-piece manual EUR override
  (`products.price_eur`), stored `fx_rate` on orders.
- Dashboard: Categories (`product_categories`), Texts (`site_messages`, overlay in
  `i18n/request.ts`), Oracle (tarot/number patches in `site_content`, Decks in `tarot_decks`, max 3
  active + default), Images (`site_media`), Pages (`site_pages`, public `/shipping` `/privacy`
  `/terms` `/p/[slug]`), Site editor (`/admin/site`: nav, mobile extras, footer columns, payment
  methods with images/order, hero video choice, live preview), rich Journal editor (toolbar,
  images, galleries).
- Product editor rebuilt (photos drag/reorder/cover, statuses, sizes, two prices, sticky mobile
  save). Shop super-filters (search, price bands, new only, era sort), DB categories.
- Tarot: reading table (deck choice, 1/3/5 spreads, shuffle, fan pick, flip reveal, "reading as a
  look" + shop link via Golden Dawn sign). RWS 1909 deck in `public/media/decks/rws`.
- Hero video loops: `public/media/hero/hero-loop.mp4` (still, default) and `hero-loop-halo.mp4`.
- Zodiac emblems (transparent): `public/media/emblems/<sign>.webp` (not yet used in pages).

## Next (in order)
1. 4 house tarot decks: sample Empress cards generated on Higgsfield (jobs c4e9cc6a, c500cd7c,
   c7e1cf57, 19f6c565: Noir Déco, Atelier Sketch, Celeste, Rose Baroque) — show user, then 22
   cards each (~88 credits) + covers/backs, insert into `tarot_decks.cards`.
2. Astrology hub page (Matrix, tarot, numerology, transits, Venus) + deeper animated Matrix page,
   calculator with animated planets; use emblems in profile and Venus pages.
3. Installable web app (PWA) with bottom tab bar; user option: hamburger vs bottom bar.
4. Clothes scanner (photo → Venus sign, fabrics) with scan animation.
5. Product page fuller (zoom gallery, swipe on mobile), shop/home more effects.
6. Branded emails (Resend or Hostinger SMTP) + domain move houseofvenus.pl (needs hPanel).
