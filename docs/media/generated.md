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

## Page openings, second round (N93, 27/12/2026) — all free (unlimited Seedream 5 Pro and free Soul Cinematic) → `gen/openings/<k>.jpg`, slots `open.<k>`, import queue rows 172–191
Dark boxes (about 1000×1245): two de77791b-4930-4b76-b677-36b1b78a87ad, past e9973541-1dea-4aee-a199-8cf987f8bfea, project 96947aec-721d-4ce7-bc19-a2150ca55915, book db709865-363a-4774-b579-39360e736d97, gift 2f882a3d-e279-4b83-8f08-5579a81f46bb, week 35a0b8aa-a5a2-40c9-b79e-cbb1f13c261a, five 61fd8b10-41d3-40c8-9299-93a64a417d5f, diary 4dc1e68e-84ab-4c3c-8d49-51fbf66f20c6, rising 13be5ed1-3d88-4141-b7d0-121b849a808d.
Bands of the inner pages (1700 wide, subject on the right): glossary d33d62ee-b123-4256-acb6-448af9a07af2, calendar 12e9ea0e-5d44-4c15-b245-9bb4bcd26e96, aspects 7c07aa00-80a9-4fe1-80d1-a9c37d749eef, library 24005c6f-d640-4386-8b35-d4a4331136f3, colours fff032c6-0158-4c59-aba6-5f8d25f83dc4, sold 675e2eb8-05fa-44a1-86d0-d76157d32442, podcast fa0f086c-f6ed-491f-acfa-38dc9d33e68b, famous be8d97b4-62a5-4dae-a16e-a996db3f27a2, together 410c81c0-6120-45e8-9d33-7462e8d72f07, news (first picture, now /start) e38668be-0436-48fc-8591-b36f63bbc81f, icons 7b7c86db-81f3-4869-af1c-eb3bcd9becaa.
Later the same night (queue rows 192–195): school 82c07e59-8cd0-4b09-bd83-2602afb1e0a8, looks 8f0045ca-1e17-4f67-9570-a061ea372b4b, mother 0f14de50-0676-43cb-873d-da86530a100a, care d95b38f4-5777-47f9-8419-e380ec86a404 (band). Rows 196–199: start = the door e38668be, news 7eaf33a8-1ba7-4243-b6e3-93430c64bc41, extra eaedd325-2a02-4dc5-aed3-cc204f02889a, portrait 46cb5b02-c3e9-4dc4-87bd-710c3d39b0c0.
Live table (N96, 27/12/2026, unlimited Nano Banana Pro, queue rows 200–201): `gen/desk/reader-emblem.jpg` e87837cb-7b2e-4ae1-9358-2f5fe0e6fc20 (provisional picture of the reader), `gen/desk/door.jpg` 0047d02f-5d9a-4a38-be16-84fe2c503b72 (slot `desk.door`).

## Page openings, third round (N96, 27/12/2026) — unlimited Seedream 5 Pro, 0 credits → `gen/openings/<k>.jpg`, slots `open.<k>`, import queue rows 202–205
world `d6990b0e-4814-45f4-ac21-05fe93813320` · moonreturn `2e9a1608-588d-474b-801b-65e229e5bd58` · yearhouse `9cc86aac-c239-4135-a9cf-2817cad54c87` · homeaway `f3c945d0-216f-42d7-8b1f-2899753bb7d1` · generations `8fa884a1-111a-4299-a6ff-7d6beb464155` · agenda `2bb1db02-45a1-468b-9722-3351e0b22f44` · hour `fadbc105-9681-4e9f-8874-4d293335319b` · missing `b18afa1c-76cb-4f3e-adc4-0d1285756dc1` · photos `f7bbb87e-4324-4647-8d0d-c6b5d0cb023d`
