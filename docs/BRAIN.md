# The brain of the house (knowledge base)

What it is: the knowledge the site reads with when it answers without any AI. Texts, crossings and rules, in Polish,
English and Italian, kept on the server in `apps/web/src/lib/brain/`. A visitor's browser never downloads it: it only
receives the reading that was composed for her. That is why it can grow a lot without making the site slower.

When Adonis says **«aggiorna il cervello»**, new knowledge is added here (rule 20 of `CLAUDE.md`).

## What is inside today: chapter 1, tarot

| File | What it knows |
| --- | --- |
| `tarot-classic.json` | The 22 Major Arcana in the classic tarot: upright, reversed, love, work, money, about myself, advice. |
| `tarot-lore.ts` | Suits, numbers, courts, elements, timing: what the 56 minor cards are made of, and the rules of the synthesis. |
| `tarot-cross.json` | Pairs: what two cards say when they fall in the same spread. |
| `tarot-place.ts` | Places: how the same card changes in the past, now, obstacle, advice, future, me, the other person. |
| `tarot-read.ts` | The composer: takes the drawn cards and writes the reading (cards, pairs, ally and obstacle, synthesis, when, three steps, bridge to the other tarot). |
| `minor-kit.ts` | Link with the 56 minor cards of the site. |

The meaning for style and clothes (Tarot Couture) stays with the cards of the house: `lib/tarot.ts` and the minor base.

## Changing it without code

* **Admin › Astro, Num, Matrix & Tarot › Tarot › Classic texts**: every text of the 78 cards, three languages. An empty
  field uses the house text; «House texts» puts everything back.
* **… › Rooms and spreads**: names, moments and questions of the 23 spreads, and spreads of your own.
* **… › Major / Minor Arcana**: the texts about style.

Saved in the table `site_content` with keys `classic.<1–78>`, `tarot.<1–22>`, `minor.<suit>-<n>`, and in `site_settings`
with key `tarot_rooms`.

## Rules for adding knowledge

1. Always the three languages, written, not translated word by word.
2. Our own words. Other sites and books only as study.
3. Never fear: no illness, death, legal or money certainties. A hard card says what to look at and what to do.
4. Long lists go in `.json`, rules in `.ts` with `import "server-only"`; nothing here is imported by a client component.
5. For the AI (deep readings, reports) only the excerpts of the cards or numbers in play are sent, never a whole chapter:
   it costs less and the answer stays on the point.
6. Every addition gets a line in the list below.

## Additions

* 25/12/2026: chapter 1, tarot (majors, minors by suit/number/court, pairs, places, composer).

## Next chapters

Numerology (classic and Couture) · Destiny Matrix · astrology (Sun × Moon × Ascendant, retrogrades, fixed stars, hours) ·
style (jewels, perfume, make-up, forbidden colour, occasions).
