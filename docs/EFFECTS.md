# Page effects, tarot decks, planetarium (23/12/2026)

Italian: [it/EFFETTI.md](it/EFFETTI.md)

## Page effects
**Where:** Admin › Site theme › Effects (site) · Admin › HOV APP › Design › Effects (app). Tap a choice: it plays at once. Then save.

| Group | What it does | Choices |
|---|---|---|
| Page change | what covers the screen between one page and the next | 10 |
| Page opening | how the new page arrives | 11 |
| Scrolling | how pictures and texts come in while you scroll | 6 |
| Touch | the mark left by the finger | 6 |
| Sparkles | the light on the cards | 8 |
| Pointer | the mouse arrow (computers only) | 10 |
| Sky | the moving sky behind the pages | 10 |

- «Back to the default» is in every group and, at the bottom, for all groups together.
- Who asks the phone or computer for less motion sees none of them.
- If a page is slow or a link leads elsewhere, the cover opens again by itself: it never stays closed.

## Tarot decks
**Rule of the house:** the whole site shows the House of Venus cards. The deck picked on the Tarot page or at the start of a reading counts only
on that page, and never for the list with all the cards.
**Since 28/12/2026 every deck has 78 cards**, so the 56 minor arcana too are those of the chosen deck. The old rule is an option, off: Admin › Options › Tarot. All the decks: `/tarot/decks`.

- **For a member:** Account › Settings › Tarot (app: Me). The deck tapped opens like a fan with three cards. It is kept in the account.
- **Old way:** Admin › Oracle › Decks › «Old system method». The deck chosen anywhere then changes the whole site, as before 23/12.

## Planetarium
**Where:** Astrology › The sky today › The planetarium; app › Sky › Clock. Switch: Admin › Extra › Switches › «Planetarium».

- Drag to look around, two fingers or + and − to come closer, tap a star, a planet or a constellation to read about it.
- Layers: constellation lines, names, Milky Way, road of the Sun, height grid, ground and town, daylight. Time: move the hour or let it run. «Sky of my birth» uses the birth data of the visitor.
- «Point at the sky» uses the phone's own sensors, only after the visitor allows it.

## Venus page
Two switches in Admin › Extra › Switches: «Venus page: richer» (book, morning and evening star, pigments, scent) and «Venus page: small banners».

## For developers
- Effects: `lib/page-fx.ts` (lists, names, defaults), `lib/site-themes.ts` (`SiteFx`), `components/layout/{NavMotion,PageFx,SiteSky,TouchFx,SiteFxExtra}.tsx`, `components/motion/MotionRoot.tsx`,
  `components/admin/FxEditor.tsx`, block «Page effects» of `app/globals.css`. App: `settings.app_brand.fx`. A link that opens something on the same page (a drawer, a menu) needs `data-nopage`.
- 3D scenes: `lib/stage3d.ts` starts them one at a time, nearest first; `lib/gl-budget.ts` keeps few alive and rebuilds the lost ones.
- Decks: `components/matrix/OracleProvider.tsx` (`SiteDeck` = house deck or the member's own), `components/account/TarotDeckChoice.tsx`, `components/admin/DeckMode.tsx`,
  account deck in `auth.users.user_metadata.tarot_deck`, feature `deckOldSystem`.
- Planetarium: `lib/planetarium-scene.ts`, `lib/bright-stars.ts`, `components/sky/Planetarium.tsx`.
- Pop-up book: `lib/popup-art.ts` (drawings), `components/venus/PopUpBook.tsx` (three.js).
