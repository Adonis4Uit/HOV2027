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

## Chapter 2, numerology

| File | What it knows |
| --- | --- |
| `number-lore.json` | 12 numbers (1–9, 11, 22, 33) × 21 fields for life and for style, 45 pairs of numbers, 18 lessons of the letters missing from or crowding a name. |
| `number-read.ts` | The composer: six numbers (three without a name), what they say together, the letters, the four great periods, the twelve months, the whole, the steps; classic and Couture. |
| `lib/number-facts.ts` | The arithmetic, done in the browser: the date and the name never leave it, only the numbers travel. |

## Chapter 3, Destiny Matrix

| File | What it knows |
| --- | --- |
| `matrix-lore.json` | 22 arcana × 9 fields (who, gift, lesson, family, purpose, year, cut, detail, what to let go). Light, shadow, love, money and body stay in the energies of the house (`lib/energies.ts`). |
| `matrix-read.ts` | The composer: eight places, arcana among themselves (the 231 pairs of `tarot-cross.json`), the four family corners, the eight decades, the twelve months, the code; classic and Couture. |
| `wall.ts` | The whole wardrobe: the 12 numbers and the 22 arcana as cut, colours and detail. |
| `lore.ts` | Puts the texts changed in the dashboard over the house ones. |

A number or an arcanum met twice never repeats itself: the composer answers with a field not said yet.

## Chapter 4, the birth chart

| File | What it knows |
| --- | --- |
| `sky-lore.json` | 7 planets × 12 houses, Jupiter and Saturn in the signs (life and style), Sun and Mercury in the signs for style, 5 retrograde planets, elements and modes, 21 fixed stars, the generations of Uranus, Neptune and Pluto. |
| `sky-read.ts` | The composer: planets, Ascendant and Midheaven, aspects, balance, stars, generation, the whole, the steps; classic and Couture. It reuses the texts already written for Moon, Mercury, Mars, Ascendant, Midheaven, aspects and the 144 portraits of Sun and Ascendant. |
| `lib/sky-facts.ts` | The sums, done in the browser: date, hour and city never leave it, only signs, degrees, houses and angles travel. |

## Changing it without code

* **Admin › Astro, Num, Matrix & Tarot › Tarot › Classic texts**: every text of the 78 cards, three languages. An empty
  field uses the house text; «House texts» puts everything back.
* **… › Rooms and spreads**: names, moments and questions of the 23 spreads, and spreads of your own.
* **… › Major / Minor Arcana**: the texts about style.

* **Numerology › Texts of the readings**: every field of the 12 numbers and of the 22 arcana. **… › Readings**: parts, steps,
  bridge and paid levels of the four readings.

Saved in the table `site_content` with keys `numlore.<n>`, `arclore.<1–22>`, `classic.<1–78>`, `tarot.<1–22>`, `minor.<suit>-<n>`, and in `site_settings`
with keys `tarot_rooms` and `reading_rooms`.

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
* 25/12/2026: chapter 2, numerology, and chapter 3, Destiny Matrix (texts, composers, wardrobes).
* 25/12/2026: tarot crossings completed: all the 231 pairs of the 22 Major Arcana (166 new).
* 25/12/2026: chapter 4, the birth chart (houses, signs, retrogrades, elements, fixed stars, generations; classic and Couture).

## Next chapters

Astrology, second part (Sun × Moon × Ascendant, planetary hours) ·
style (jewels, perfume, make-up, forbidden colour, occasions).
