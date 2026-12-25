# HOV APP: areas, deep readings, promotions (owner guide)

Everything here is set in **Admin › HOV APP** (also inside the app: shield icon › Admin). Three languages.

## Areas & levels (tab «Areas & levels»)
Each section of the app (Scanner, Self scan, Venus, Oracle, Birth chart, Card diary, Rituals, Card studio, Fitting
room, Course, Boards, Weekly audio, Venus twins, Solar return) has one level:

| Level | What the member sees |
| --- | --- |
| Open to everyone | the page, also without an account |
| With a free account | the page after signing in (or joining) |
| Venus Point (once for good) | a card with the price over a blurred preview; one tap opens it for ever |
| Premium only | the card with «Discover Premium» |
| Premium or Venus Point | open with Premium, otherwise for good with Venus Point |
| Coming soon | the card «coming soon», nothing opens |
| Hidden | gone from the menus and from «More»; the address shows «not available» |

«Card texts» changes the title and text of the card in pl / en / it (empty = the default text), switches the blurred
preview off and adds a picture on top. «Everything open (default)» puts every area back. The payment is checked on the
server (`app_gate` / `app_unlock` with the kind `area.<key>`): nobody opens a paid area by changing the page.
On the tiles of «More» a small label shows the level (Premium, Venus Point, Soon).

To see the app as a member, use the **Tests** tab (test profiles): as administrator you always see everything open.

### Links to the site
In the same tab: **All / Shop only / None**. «Shop only» keeps the links to the shop and the drops, «None» removes every
link from the app to the site (passports, readings of the site, calculator, Venus pages, the site tiles of «More»).
Shop links still disappear when the shop is off. The site banner keeps its own switches (Design › «Link to the site»).

## Deep readings (tab «Access» › group «Deep readings»)
Under the Matrix (once it is open), the compatibility (after the couple styling), the tarot spread, the solar return and
the colour scan the member finds «Go deeper»: a long personal reading (900–1400 words) written by the AI from the data
of that reading. Price and rule per kind in Access (default: Venus Point at every use — Matrix 15, Compatibility 12,
Tarot 8, Solar return 12, Scan 10). Testers and administrators read for free. If the AI cannot write it, the Venus Point
are given back. Readings are saved in the profile («My deep readings»), can be saved as PDF and deleted. At most 6 a
day per member. Models: the «write» chain of AI settings.

**Levels in the tarot reading rooms (25/12/2026).** Under the free reading of the full-screen room, on the site and in the
app: *Deeper reading* (`deep.tarot`, 8), *Deepest reading* (`deep.tarotplus`, 20, about 1900–2600 words, with the birth
sky and six weeks step by step) and *Talk with your cards* (`deep.talk`, 2 per question, at most 40 a day; the
conversation is kept in the profile). In the Couture room the same levels speak only of clothes and style. Each level has
its switch per room in Admin › Tarot › Rooms and spreads; prices are here in Access. A line under «Talk» says that an
automatic system answers: the EU AI Act (art. 50) asks for it. `deep.matrixplus` (30), `deep.number` (10) and
`deep.numberplus` (22) are ready for Matrix and numerology. Code: `components/deep/Levels.tsx`, edge function `hov-deep`,
SQL `supabase/sql/2026-12-25_n68_reading_levels.sql`.

## Promotions (tab «Promotions»)
* **Premium days at the start**: given once to every new member.
* **Birthday gift**: Venus Point once a year, in the 7 days from the birthday (on the first visit).
* **Invite a friend**: each member has a 10-character code and a share button in the profile; the friend enters it (or
  arrives with the link) in her first 14 days. Venus Point to both; a maximum of rewarded invites per member.
* 0 = off. The welcome Venus Point stay in Prices & payments.

## Explore and «More» (from 20/12/2026)
**Today** has an «Explore» block with the app's four rooms (Oracle, Style, Sky, House) and the highlighted features;
**More** has a search, the highlighted features and every room. The block is moved or switched off in Admin › HOV APP ›
Today page (block «Explore»). New design «Venere 2026» (Silk palette, couture cards) and a new gold-on-plum icon: the
old icon stays in the `legacy` folder, and the icon can always be changed in Admin › HOV APP › Design.

## Without internet (from 22/12/2026)
The phone keeps a copy of the app: 32 pages in the chosen language, the program and the pictures (about 45 MB). **With a network people
always see the live site**; the copy opens only when the network is missing or does not answer within 6 seconds.
* **Works offline**: Today (sky, Moon and Venus calculated on the phone), the twelve Venus signs with the 3D fabrics, tarot, yes or no, matrix,
  numbers, rituals, diary, course, birth wheel, solar return, audio, card studio, the profile as last seen.
* **Needs the internet**: AI reports and readings, payments, sign-in, the wardrobe scanner, boards, Venus twins, the fitting room (unless
  switched on). The face scanner works offline after one use with a network.
* **Diary, course and card of the day** written offline wait and leave by themselves.
* Members find it in **More › The app without internet**; the owner in **Admin › HOV APP › Without internet** (who, how often, Wi-Fi only,
  contents, back to the default). Main switch: Extra features › App offline.

### For developers
* `apps/web/scripts/app-pack.mjs` (part of `pnpm build`) → `public/app-pack.json`: program files of every /hovapp page and the pictures they
  carry. `/api/hovapp/pack?l=it`: pages + files + pictures + `rev` (changes with a new publication or an edit in the dashboard).
* `lib/offline/pack.ts` downloads: caches `hov-pack` (files by address, pictures at `/__img?u=<address>` = `/_next/image` w=640) and
  `hov-docs-<locale>-<rev>` (pages; the new set is used only when complete). `public/sw.js` serves them (`appPage`, `fromPack`).
* A new page of the app: add it to `PAGES` in `api/hovapp/pack/route.ts`. If it shows the sky from the server, wrap it in `useLiveSky`
  (`lib/offline/live.ts`). Charts: `natalChart()` (`lib/offline/chart.ts`), not `fetch("/api/chart")`.
* Account data: `supabaseBrowser()` uses `appFetch` (`lib/offline/net.ts`): on app pages the last answers are kept in `hov-mine`; writes to
  the tables in `WAITS` wait in localStorage `hov.outbox`. A new database function that only reads goes in `READS`.
* Client navigation offline: Next's data request fails and the browser opens the page, which the service worker answers from the copy.

## SOS card and thirty days of Venus (22/12)
* **SOS card** (`/hovapp/sos`): «I don't know what to wear». One picks what is going on (nothing looks right, five minutes, an important meeting, mad weather, a heavy day), turns the card and gets three moves. Also from Today › What to wear. Works without internet.
* **Thirty days of Venus** (`/hovapp/plan`): one small style gesture a day. The next day opens tomorrow, or at once if one wants. Progress is kept in the account; guests keep it on their phone, and it joins the account when they sign in.
* Switches: Admin › Extra › Switches («SOS card», «Thirty days of Venus»). Level (free, Premium, Venus Point): Admin › HOV APP › Areas & levels.

## One report a month in Premium (22/12)
* Admin › HOV APP › Prices and payments › «Reports included every month in Premium» (0 = none, 1 at the start).
* A Premium member finds «Included in Premium» already chosen in the order of a report, on the site and in the app. The count starts again on the first of the month (Warsaw time). A cancelled or refunded order gives the report back.
