# Generated editorial media (Higgsfield, 2026-12-15)

All live in Supabase Storage, bucket `media`, folder `gen/` (public URL
`https://kwtphyuywrnlxulanqsd.supabase.co/storage/v1/object/public/media/gen/<folder>/<name>.png`), copied there by the
Edge Function `hov-import` (pg_net call with header `x-hov-key`). Every one is a slot in Admin › Images and can be replaced.

| Folder | Files | Used by |
|---|---|---|
| hero | astrology, matrix, numerology, tarot, readings, gifts, scanner, drops, shop, journal, auth, mirror, social, calculator, account, checkout, newsletter, venus, warsaw | `PageHero` on inner pages, 404 (mirror), login (auth), footer newsletter, about chapter IV (warsaw), calculator + Venus guide heroes |
| planets | venus, mars, mercury, sun, moon, jupiter, saturn, earth, ascendant, venus-pendant | astrology live sky, Style dossier, sign deep dive (ruler) |
| numbers | 1–9, 11, 22, 33 | numerology cards |
| moon | 0 (new) … 4 (full) … 7 (waning crescent) | astrology moon phase |
| elements | fire, earth, air, water | sign deep dive |
| readings | sky, earth, personal, male, female, social, spiritual (destiny lines); kind-complete/matrix/astral/numerology | matrix "seven lines", reading view, reading order cards |
| journal | glossary, sizes, care | journal guides |
| drops | 9 signs without a bundled capsule | drops page |
| empty | bag, wishlist, orders | empty states |
| gifts | voucher | (spare) |

Higgsfield credits: plan renewed 2026-12-15 (1000 credits). Owner asked: use cheap models and few credits from now on, propose before big batches.

## 2026-12-15 (evening) — decor set, Nano Banana (1 credit each, 12 credits)
`gen/decor/`: moon-window (Moon calendar), orrery (retrogrades), elements (element quiz), search (search empty state),
sizes (size guide), salon-room (Salon members), year (Matrix year card), pendulum (Yes/No tarot), trunk (About timeline),
night-window (home "two weeks"), coupes (Venus compatibility), letters (About FAQ). All are slots `decor.*` in Admin › Images.

## 2026-12-15 (night) — fitting-room test samples (22 Nano Banana + 7 Z-Image, about 23 credits)
`gen/tryon/`: `mannequin-f.png`, `mannequin-m.png`; packshots `<slug>-pack.png` for the 12 sample pieces
(silk-slip-dress, ivory-blazer, emerald-trousers, herringbone-coat, plum-velvet-jacket, burgundy-wide-hat,
charcoal-fedora, black-patent-pumps, cognac-oxfords, gold-medallion, pearl-strand, garnet-drops); worn photos
`<slug>-front|side|back.png` for the 5 clothes. AI-made samples to test the fitting room, not shop products.

## 2026-12-15 (late) — scanned mannequins (Hyper3D Rodin Gen-2.5 image-to-3D, 2 × 12.5 = 25 credits)
`gen/tryon/mannequin-f.glb`, `gen/tryon/mannequin-m.glb`: geometry only, made from `mannequin-f.png` / `mannequin-m.png`.

## 2026-12-16 (morning) — HOV APP and Venus Lab pictures (12 pictures, 12 credits; balance 940.38 → 928.38)
`gen/app/`: self (self scan), wardrobe (wardrobe scan), fitting (fitting room) = slots `app.*`.
`gen/lab/`: wardrobe, tension, scent, datenight, today, certificate, club, hunt, tradein = slots `lab.*`.
All replaceable in Admin › Images. No video and no 3D model was generated in this session (3D is on pause).


## 2026-12-16 — charm set for the fan menu (GPT Image 2.6 low, transparent, 10 × 0.75 = 7.5 credits)
`gen/charms/`: medallion, seal, emerald, pearl, cameo, velvet, moon, star, onyx, crystal. Used as sphere styles and
trigger models `charm-<name>` in `lib/dock-styles.ts` (Admin › Menus › Fan menu). Imported with `hov-import`.

## 2026-12-16 — five new hero video loops (GPT Image 2.6 start frame + Grok Video 1.5 lite 6 s 720p, 6 credits each)
`gen/hero-video/{moon,atelier,garnet,salon,garden}.mp4` (seamless 5 s loops, no audio, 832×1104) + posters `.webp`.
Start frames: moon d8edeac9…, atelier 6111ebf1…, garnet bb772929…, salon 60e08dd9…, garden ccffdf46…; videos 62474cec…,
046128f3…, aa511ec4…, 4625b4da…, 22625ef7…. Loops made with ffmpeg xfade in the Higgsfield sandbox, uploaded as media
and copied with `hov-import` (now also allows the `d2ol7oe51mr4n9.cloudfront.net` upload CDN). The `media` bucket now
accepts `video/mp4` and `video/webm`. Chosen in Admin › Site › Hero (`lib/hero-videos.ts`, key `hero_video`).

## 2026-12-20 — modern «Default 1» set (nano_banana_2, 24 × 1.5 credits)
`gen/v1/hero/{astrology,matrix,numerology,tarot,readings,venus,calculator,gifts,scanner,journal,social,account}.png`
(page heroes) and `gen/v1/portraits/<sign>.png` (12 Venus portraits): contemporary second-hand fashion, no
historical eras. Mapped in `lib/media-defaults.ts`; the old images stay as «Default 2». Imported with `hov-import`.
HOV APP icon (job 33672ff2-96eb-47d1-983f-0a3bebe28679; the unused option bda0ca74-19da-4a6b-af87-c73f47dd18a1).

## Picture sets 1 and 3 (2026-12-20)
77 `nano_banana_2` sheets. Job ids: `sets-2026-12-20-jobs.json`; CDN: `sets-2026-12-20-urls.json`; prompts and slot
keys: `sets-2026-12-20-sheets.json`; crops: `sets-2026-12-20-crops.json`. Cut and stored by the edge function
`hov-import` into `media/gen/v1/…` (set 1) and `media/gen/v3/…` (set 3). Style: modern over vintage
(second-hand fashion worn today), see HANDOFF session 29.

## 25/12/2026, 23:15 — nine openings (nano_banana_2, 3:4, 1.5 credits each) → `gen/openings/<k>.jpg` (916×1140), slots `open.<k>`
| key | page | job |
|---|---|---|
| images | Spread by images | 1e3df987-3582-4c93-b784-249492687131 |
| buy | Do I buy it or not | 76e001cf-61a6-45a5-bc4b-c7693c9f9d51 |
| season | Spread of the season | 74c3e3bc-0370-4049-b3fd-2dc1bce3a54a |
| travel | Suitcase by Venus | 29fb8772-a541-4bc3-98c6-736bcd177d23 |
| day | Which day | 265b6324-54ce-485b-a5bd-daa2fb898cb3 |
| year | Cards of the year | 200f1e02-faab-4baa-aa65-4698cf58b91a |
| change | Change of season | 50b141a5-e808-4c65-b1fa-0ff542d9a076 |
| family | Family matrix | 37ce9b06-f54d-4e5b-bda3-ec0a9ab48e45 |
| home | Number of the home | f0878ac9-0e11-4e63-b559-a2ba4cc4f12d |

## Panels of the team and live table (N93, 27/12/2026)
Covers `gen/desk/<name>.jpg` (replaceable: Admin › Images › Covers of the panels and of the live table): reader 388d7768-b1f5-46d6-8c2d-977ffa2a42e2, moderator e5fd8f11-76f3-4526-a7a8-96018ec41642, shop a898c27b-8ec6-4c09-a798-0d9e471768f2, content 37b902ce-5a0f-4950-b209-b6ec6a2245fb, admin f7d32c5c-0b1d-44b2-b155-de1b1b24a9f6, table 8d7b521b-c2fc-4d89-98b1-333e4fef1bac, room e63d7d5d-4c4f-4ade-8f94-bb0337d735fa (Nano Banana Pro, unlimited).
Backgrounds of the live table `gen/live/{candles,incense,moon}.{jpg,mp4}` (stills 72b67c1b, d8e85962, 7e73346e; loops kling3_0 58c9b7ef, 685749bc, ad656cf5).
