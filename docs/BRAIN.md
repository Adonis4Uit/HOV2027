# The brain of House of Venus (knowledge base)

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

The meaning for style and clothes (Tarot Couture) stays with the cards of House of Venus: `lib/tarot.ts` and the minor base.

## Chapter 2, numerology

| File | What it knows |
| --- | --- |
| `number-lore.json` | 12 numbers (1–9, 11, 22, 33) × 21 fields for life and for style, 45 pairs of numbers, 18 lessons of the letters missing from or crowding a name. |
| `number-read.ts` | The composer: six numbers (three without a name), what they say together, the letters, the four great periods, the twelve months, the whole, the steps; classic and Couture. |
| `lib/number-facts.ts` | The arithmetic, done in the browser: the date and the name never leave it, only the numbers travel. |

## Chapter 3, Destiny Matrix

| File | What it knows |
| --- | --- |
| `matrix-lore.json` | 22 arcana × 9 fields (who, gift, lesson, family, purpose, year, cut, detail, what to let go). Light, shadow, love, money and body stay in the energies of House of Venus (`lib/energies.ts`). |
| `matrix-read.ts` | The composer: eight places, arcana among themselves (the 231 pairs of `tarot-cross.json`), the four family corners, the eight decades, the twelve months, the code; classic and Couture. |
| `wall.ts` | The whole wardrobe: the 12 numbers and the 22 arcana as cut, colours and detail. |
| `lore.ts` | Puts the texts changed in the dashboard over the ones of House of Venus. |

A number or an arcanum met twice never repeats itself: the composer answers with a field not said yet.

## Chapter 4, the birth chart

| File | What it knows |
| --- | --- |
| `sky-lore.json` | 7 planets × 12 houses, Jupiter and Saturn in the signs (life and style), Sun and Mercury in the signs for style, 5 retrograde planets, elements and modes, 21 fixed stars, the generations of Uranus, Neptune and Pluto. |
| `sky-read.ts` | The composer: planets, Ascendant and Midheaven, aspects, balance, stars, generation, the whole, the steps; classic and Couture. It reuses the texts already written for Moon, Mercury, Mars, Ascendant, Midheaven, aspects and the 144 portraits of Sun and Ascendant. |
| `lib/sky-facts.ts` | The sums, done in the browser: date, hour and city never leave it, only signs, degrees, houses and angles travel. |

## Chapter 5, style: the secrets of Venus

| File | What it knows |
| --- | --- |
| `style-lore.json` | For each Venus sign: scent (notes, how to wear it, evening, season, what to avoid, how to choose), jewels and metals, forbidden colour, make-up and hair, after fifty, wedding. For each element: six kinds of weather (hot, mild, rain, wind, cold, snow) and the Moon of the day. 364 texts in each language. |
| `style-read.ts` | Gives each page only the texts of one subject in one language, with the corrections of the dashboard on top; `secretOf()` gives one sign only, also for the AI. |
| `lib/secrets.ts` | The six pages `/venus/secrets/<subject>`, the forbidden colours and the rule that turns a forecast into one of the six kinds of weather. |

## Changing it without code

* **Admin › Astro, Num, Matrix & Tarot › Tarot › Classic texts**: every text of the 78 cards, three languages. An empty
  field uses the House of Venus text; «House of Venus texts» puts everything back.
* **… › Rooms and spreads**: names, moments and questions of the 23 spreads, and spreads of your own.
* **… › Major / Minor Arcana**: the texts about style.

* **Numerology › Texts of the readings**: every field of the 12 numbers and of the 22 arcana. **… › Readings**: parts, steps,
  bridge and paid levels of the four readings.
* **Astrology › Secrets of Venus: texts** and **Birth chart: texts**: the text is already in the field, correct it and save.

Saved in the table `site_content` with keys `numlore.<n>`, `arclore.<1–22>`, `skylore.<chapter>`, `stylelore.<subject>-<sign>`, `classic.<1–78>`, `tarot.<1–22>`, `minor.<suit>-<n>`, and in `site_settings`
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
* 25/12/2026: chapter 5, style: scent, jewels, weather and Moon, forbidden colour, make-up and hair, after fifty, wedding (D10–D16).
* 25/12/2026: the three voices together (Sun × Moon × Ascendant: 1728 crossings put together by `three.ts` and `three-read.ts`, texts in `sky-lore.json`) and the planetary hours (D19, D23).
* 25/12/2026: what every ascendant wears first (D18), the numbers of the home (D29), the energies of the family in the Matrix (D31), the spread of pictures (D28), the cards that come back (D25).
* 25/12/2026: the excerpts for the AI. `excerpt.ts` finds signs, houses, numbers and arcana in the data of a report or of a deep reading and takes only their lines (about 4000 characters at most); hov-gen and hov-deep ask `/api/brain` for them. Switch: `brainNotes`.
* 25/12/2026: the **Library of the readings** in Admin › Astro, Num, Matrix & Tarot (D47): 325 sheets to search and correct, sheets added by hand (setting `brain_more`, they reach readings, reports and AI texts) and a trial that shows what the AI receives.
* 26/12/2026: tarot at the table (E33–E49): two more texts for every reversed card (`tarot-rev.json`: energy held back, lower voice), elemental dignities, the card that jumps out, the clarifier, the bottom of the deck, the significator, the two paths compared (`tarot-ties.ts`).
* 26/12/2026: the **Studio of the readings** (Admin › Astro, Num, Matrix & Tarot › Studio of the readings; E1–E5, E17, E18, E27): test cabin with the real page, source of every sentence, check of gaps, doubles and repetitions, forbidden words (`brain_rules`), texts in Excel, CSV, Word, Markdown, TXT, JSON and PDF with backups, shelf of documents, sentences proposed by the AI to approve (`brain_five`). Corrections live in `site_content` with keys `brain.*` and `lib/brain/fix.ts` applies them.
* 26/12/2026: the sentence about the neighbouring cards (dignities) is never repeated within a reading.
* 26/12/2026: two new chapters. `brain/tarot-you.ts` (card of life and of the soul, cards at home in the birth sky, the card that keeps coming back) and `brain/tarot-fool.ts` (the 21 stops of the Fool: scene, question, push), in three languages, read only on the server.
* 26/12/2026: Tarot Library, three more chapters. `brain/tarot-schools.ts` (the 22 Major Arcana in the Marseilles deck and in the English deck of 1909), `brain/tarot-situations.ts` (25 situations, three cards each and one thing to do), history in `tarot-lore.ts` from 9 to 16 stops. All editable in the Studio of the readings (new sheets: schools, situations, fool, you).
* 26/12/2026: small signs on the cards (E50). `tarot-signs.ts` (186 signs, name and meaning in pl/en/it) + the 24 great symbols of `tarot-lore.ts`, joined in `sign-texts.ts`. Where each sign is on each picture: `lib/card-spots.ts` (seven decks, 1,099 places, in percent of the picture). Corrected in Studio of the readings › «Small signs on the cards»; places and own signs in Admin › Tarot › Decks › «Signs on the cards» (setting `card_spots`).
* 26/12/2026: the Destiny Matrix in depth. `matrix-deep.json`: for every arcanum money (in, out, step), love (looked for, closed by, gesture), purpose, work (role, pace, boss), what it wants and fears, the knot, the month and the day, five signs of light and five of shadow, one question; plus the sentences that hold the story together and the twenty-two days.
* 26/12/2026: the numbers in depth. `number-deep.json`: maturity, the tasks 13, 14, 16, 19, master numbers, 26 first letters and the first vowel, a name for a baby, the numbers a family has and lacks, numbers in dreams, work and money, the Chaldean sums 10–52, the twelve themes shared by numbers, Matrix and Arcana.
* 26/12/2026: the whole spread read as one (N91). `tarot-whole.ts` (mood and element by subject, direction, what helps, what holds back, what to do, by kind of question; the core of all 78 cards upright and reversed; a sentence to keep for the 22 Majors) and `tarot-story.ts`, which puts them together in short chapters without AI. Corrected in the Studio of the readings, sheets «The whole spread».

* 26/12/2026: the questions and the first sentence (N90). `ask-help.ts`: 18 themes with the words that recognise them in three languages and three open questions each, with the fitting spread; `SHORT` in `tarot-ties.ts`: the reading in one sentence. Both can be corrected in the Library of the readings.

* 26/12/2026: the Matrix, 330 more texts (N90). `matrix-more.json`: for each arcanum what a month favours and what can wait, how a project earns, what wears it out, one move. `lib/matrix-two.ts`: what every arcanum loves and cannot bear.

* 26/12/2026: the numbers, 318 more texts (N90). In `number-deep.json`: the personal day (what to do, what to leave), the number that repeats (strength, excess, remedy), how a name sounds, the four elements of numbers and sky, the years behind, the month for two.

* 27/12/2026: people (N96). In `matrix-deep.json`, for each of the 22 arcana: how somebody like that behaves (`pb`), what hurts them (`ph`), how to talk to them (`ps`). 66 texts in three languages; used by /matrix/people and by the texts of the points.

* 29/12/2026: sky and numbers (N102, block A). The 360 degrees of the zodiac (`sun-degree.ts`), Mercury, Venus and Mars retrograde sign by sign (`retro.ts`), the Moons of the people around you, the questions that find the hour of birth, the ribbon of nine years, the Matrix told aloud and a first-person letter from each of the 22 arcana.

* 29/12/2026: the tarot in three ages (N102, block B). `tarot-ages.ts`: what was said of each of the 22 arcana in the 1700s and in 1909, beside today's meaning. Each of the 231 pairs has its own page.

* 29/12/2026: Venus at home and out (N102, block C). `venus-five.ts`: seven looks from five pieces by element, what each Venus notices in someone she loves, how two elements meet, the bedroom of every sign. `face-lines.ts`: six faces and ten necklines. `venus-occasions.ts`: ten difficult occasions by element and by sign.

## Next chapters

To be chosen together.

- **29/12/2026 (N102):** gestures after a reading, five families by the suit that speaks most (`lib/live-keep.ts`); story of a camel coat, from the fibre to the care (`lib/piece-month.ts`).
- **29/12/2026 (N103):** the style of the 22 arcana (`arc-style.json`: palette, patterns, fabrics, clothes, jewellery, bags, shoes, watch, yes/no, ten occasions, make-up, hair, ten pieces), the codes of the year, 28 programs in light and shadow; the story of a person from nine points (`lib/arc-person.ts`); quality of six fabrics and which Venuses mind it most.
