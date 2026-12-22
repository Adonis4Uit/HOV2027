# Venus features: palettes, fabrics and silhouette of the twelve signs

Dashboard › **Venus features** (`/admin/venustraits`, administrators only). One source for the whole site: Venus pages, passport,
shop, HOV APP, scanner, reports and AI readings.

## How to use it
1. **Where to start from.** Choose what changes (palettes, fabrics, both), then the version:
   - **Default**: the 12 «Wardrobe edition» sheets of 22 December 2026 (6 colours and patterns, 6 living fabrics per sign).
   - **Origin**: the site as it was until that day (3 colours and 3 fabrics per sign, no photos).
   - **Your presets**: write a name and save the current state. A preset holds palettes, fabrics or both.
2. **Choose a sign** and edit it: name in three languages (PL / EN / IT buttons), colour, type (plain, photo pattern, dots, tiny dots,
   sheen, pearl), order, the three main colours (dark, middle, light, used in backgrounds), ready-made mixes, texts.
3. **Fabrics**: name, effect (how it shines and moves), colour, photo (upright 3:4, only the fabric, full frame).
   - **3D detail**: none, string of pearls, belt with buckle, half fur and half leather, mohair.
   - **Flat photo, for the 3D**: shown when you use a photo of your own. The same fabric from above, without folds or shadows; without it
     the 3D cleans the photo of the card. The **3D** button on every card hangs that fabric on the gold rail.
4. **Preview**, then **Save to the site**. Nothing changes for visitors before saving; saving a preset does not publish the rest.
5. **Reset this sign** brings one sign back to the version in use.

## For developers
- `lib/venus-traits.ts` (types, `PALETTES`, `COLOURS`, `swatchStyle`), `lib/venus-traits-data.ts` (Default and Origin),
  `lib/venus-traits-server.ts` (checks, merge, `localTraits`, `traitLines`, `traitBrief`). Setting `venus_traits`.
- `PALETTES` and `COLOURS` are filled in place by `getSettings()` on the server and by `SiteUiProvider` in the browser: on the server
  read them after `await getSettings()`. `Style.<sign>.fabrics` and `GuideSigns.<sign>.silhouettes` are laid over the text files in
  `i18n/request.ts`, so editing those two in Texts has no effect: use this page.
- Block: `components/venus/VenusTraits.tsx`; living fabrics: `FabricCard.tsx` + `lib/cloth-gl.ts` (one WebGL canvas for all cards, handed over with
  `ImageBitmap`; it lowers its size and lets the cards take turns on slow phones).
- 3D cloth: `components/shop/FabricStage.tsx`, fed by `clothOf(fab)` / `CARE_CLOTH` in `lib/fabrics.ts`; how each kind hangs is in `DRAPE`.
  Flat textures: `public/media/fabrics/flat/<sign>-<n>.webp`. The older four fabrics that turn: `components/venus/FabricAtelier.tsx`.
- AI: `/api/venus-guide` (plain English), read by `supabase/functions/_shared/guide.ts` in hov-gen, hov-deep and hov-vision.
