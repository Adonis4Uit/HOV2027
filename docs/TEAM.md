# The team: panels, titles and the live table

## Separate panels
The administration (`/admin`) is only for administrators. Everybody else has a panel of her own, with its own address, menu and colour:

| Panel | Address | What it is for |
|---|---|---|
| Astrologer | `/desk/reader` | Readings to write with deadlines, live table, clients with their sky, ready phrases, her card, her figures |
| Moderator | `/desk/moderator` | Reviews and wall, messages, questions |
| Shop | `/desk/shop` | Orders, pieces, categories, discounts, messages |
| Contents and social | `/desk/content` | Journal, texts, newsletter, social, programme |

- **Give a panel to a person:** Admin › Panels of the team › «Edit» next to the name (or Admin › Clients › the person › «In the team»). Tick the panels: she can have more than one. She must already have an account.
- **Who is not an administrator** and types `/admin` is taken to her panel. The database refuses too: it is not just a hidden page.
- **You** can open every panel from Admin › Panels of the team; «Administration» brings you back.
- **What each panel shows**, its name, colour and a message on the first page: same page, with «Back to default».

## Titles and card on the site
In the card of the person you choose the titles (astrologer, tarot reader, numerologist, Matrix, stylist, host), the name people see, the photo and a few words in three languages. A visible card appears next to the readings she wrote and on the page of the live table. An administrator can be an astrologer too: the card is enough.

## Readings to write
Every paid reading has a deadline: seven days, unless you choose another. Late ones come first. «I take it» tells the others. The same queue is in Admin › Readings (switch «Queue of the readings to write»).

## Live table
1. The astrologer opens her panel › Live table and presses «I sit at the table» (two hours). Her card needs «can read live».
2. The client enters from **Tarot › The live table** (site or HOV APP), writes the question and sits down. The astrologer gets a notice.
3. The client shuffles, cuts and chooses; the astrologer sees it at the same moment. The cards are drawn by the database: nobody can choose which one comes out.
4. The astrologer has: conversation, meanings, the person (numbers, Matrix, sky), an AI draft only she sees, ready phrases. What she writes appears at once.
5. Voice opens only if both agree, nothing is recorded. On some mobile networks it may not connect: writing always works.
6. «End and hand over the reading»: text and cards stay in the client's account.

**During the reading (tab «Table»):** one more card about one place or about the whole (up to five); a new question at the same table, with what was already said kept and put in the final text (up to six questions); who holds the deck (the client, or the reader if she prefers); the planned time with a clock only the reader sees. Tab «Notes»: private notes, kept 60 days. On screens from 1536 px the talk stays open beside the reading.
**For who asks:** «Clear» and «Tell me more» under every message, a question about the card touched, a card seen up close, the atmosphere (background) on her own screen.
**Appointments:** on the page of the table the client chooses a day and an hour (Warsaw time); in the panel you confirm, suggest another hour or say no, with a few words. Both are told half an hour before; the client can save it in her calendar or cancel.
**Settings:** Admin › Astro, Num, Matrix & Tarot › The live table: default background (velvet, candles, incense, moon, star dust, mist, moonlight), which ones can be chosen, how much is seen, moving or still, planned minutes, days and hours that can be asked for, a line under the invitation, back to default.

**Spread for four hands:** two people, two phones, a link or a code; the second person needs no account.

Switches (Admin › Features): «Live table», «Live table: asking for a time», «Spread for four hands», «AI draft at the table».

## For developers
`lib/team.ts` (roles), `lib/desks.ts` + `lib/desk-server.ts` (panels, setting `desks`), `app/[locale]/desk/**`, `components/desk/**`, `components/admin/{StaffEditor,DesksManager}.tsx`, `lib/staff.ts`, table `staff_cards`. Live table: `lib/live.ts` (Realtime broadcast `live-<room>`, polling 9 s / 3 s without the channel), `lib/live-voice.ts` (WebRTC, STUN only), `components/live/**`, `lib/live-cfg.ts` (setting `live`), `components/admin/LiveAdmin.tsx`, SQL functions `live_*` in `supabase/sql/2026-12-26_n90_panel_live.sql`.
