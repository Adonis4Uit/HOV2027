# AI reports and generators

The AI of the house writes reports for clients, on the site (`/reports`) and in HOV APP (`/hovapp/reports`).
Everything is set in **Admin › AI › Generators** (also in Admin › HOV APP › AI).

## What the client sees
* `/reports`: the shop of reports (card, what's inside, price with the crossed launch price, Venus Point), how it
  works, approved reviews. The section switch is **Admin › Sections › AI reports**.
* The order sheet: the fields of that report (date, name, second date…), her / him form, gift (name, from, message),
  e-mail, payment (bank transfer, BLIK, Venus Point), invoice data, consent checkbox, disclaimer, total.
* After payment the report is written at once (about 1–2 minutes), then it is in **Account › Reports**
  (`/account/reports`) and in HOV APP › More › Reports, with print / save as PDF, copy, share and a review form. An
  e-mail arrives when it is ready.
* Free reports (e.g. «The first letter») need only an account.

## The 10 built-in reports
Matrix Pro, Couple matrix, Numerology portrait, The year ahead, Love, Business name, Baby name, House number,
Chinese sign, The first letter (free). Prices are in PLN and EUR, each with an old price for the launch.

## What you can change for each report (Admin › AI › Generators › Products)
* Active, where (site, app, both), order, access (paid, free with an account, free for everyone), daily limit.
* Prices PLN / EUR, old prices, Venus Point (0 = not payable with points), card picture.
* Title, short text, what's inside, badge, disclaimer: in Polish, English and Italian.
* The form fields (key, type, required, label in 3 languages) and which numbers the browser computes first
  (matrix, couple, numerology, year, chinese, name, none): the AI receives the exact numbers and only writes.
* Instructions for the AI: what to write, the sections, words from–to, temperature, max tokens, minimum length, an
  own system prompt.
* **The models of this report**: a chain tried in order (free models, pay-per-use APIs, your own keys, as in
  Admin › AI). Empty = the «write» chain of Admin › AI › Text models. Each model has a «Test» button.
* Switches: gift option, her / him choice, PDF, e-mail when ready.
* Duplicate a report, create a new one, back to default.

## Orders, reviews, stats, test
* **Orders**: filter by status. Mark a bank transfer as paid (the report is written at once), write again, cancel,
  refund (Venus Point go back to the client).
* **Reviews**: they appear on the site only after you approve them.
* **Stats**: orders, ready, failures, revenue and Venus Point per report (last 12 months, tests excluded).
* **Test**: show the prompt the AI receives, or write a test report with test data and, if you want, one model only.
  Orders made by the admin and testers are marked «test» and cost nothing.

## Technical notes
* Tables `gen_orders`, `gen_reviews`; RPC `gen_order`, `gen_set_status`, `gen_review` (migration `gen_engine`).
* Settings key `ai_gen` (only what you changed; defaults in `apps/web/src/lib/gen-defaults.json`).
* Edge function `hov-gen` (op `generate`, `test`), deployed as a stub that imports the code from GitHub at a fixed commit.
  After changing `supabase/functions/hov-gen/` or `gen-defaults.json`, deploy the stub again with the new commit.
* The site AI switch (Admin › AI) and the «Generators on» switch both stop the writing.

## Other new pages (2026-12-19)
* `/matrix/energy` and `/matrix/energy/1…22`: the 22 energies (light, shadow, love, money, body, crystal, chakra,
  affirmation) and the quiz «Which arcanum are you?». Texts in **Admin › Oracle › Energies 1–22**.
* `/numbers`: the meaning of any number (a date, a time, a house number, a price).
* `/calculators`: all the house's calculators on one page.
* Each page has its switch in **Admin › Sections**; texts are in **Admin › Site texts** (groups Energy, NumberSearch,
  Calculators, ArcanaQuiz, Reports).
* Sideways strips show fading edges, a little peek and, on phones, a «Swipe» label: switch them in
  **Admin › Features** (group Site).

## AI rules (from 20/12/2026)
In **Admin › Generators › AI rules**: which models (ladder, single, N models, random, excluded, free only, mix), per
report type, language, style, length and what the AI may know about the buyer. The report language is the site
language and the buyer can change it. The text is cleaned (no stray «#») and checked in the right language. With the
AI total switch off, generators, reports and every AI feature disappear. Every report and deep reading downloads as PDF.

## When a report gets stuck (from 20/12/2026)
* A writer works at most 130 seconds; if time runs out, the next one starts a minute later from the next model.
* If every model fails, the app waits and tries the whole chain again (after 2, 10, 30 and 60 minutes, 4 passes).
* The buyer sees «Trying again» and gets an e-mail; the admins get a notification and an e-mail with the terminal.
* At the end: Venus Point go back by themselves; a bank transfer / BLIK is marked «refund to do» for the house.
* **Admin › AI reports › Problems** (also Generators › Problems and AI Venus Studio): live terminal of every step, the
  models tried with their settings and what to change, write again (also with one model), tell the buyer, refund,
  mark handled, and the recovery rules (passes, waits, time, who is told, automatic refund, alert e-mails).
* Model lists: suggested models with their success %, «Default» and «Optimized», ⚙ settings for each model.

## Look, detailed info, what's being written (from 21/12/2026)
* **Admin › HOV reports › Look**: the header (plain, or the colour fading into the report's own picture on the right),
  the big chart in the middle, small pictures in the text chosen by the kind of report (Venus and the sun sign for love,
  the number medallions for numerology, arcana for the matrix, Jupiter and Saturn for business), how many, the
  «Explain it simply» button (on/off and its own model; empty = the report's models) and the PDF layout (banner height,
  card width, title size, picture height). Each report can change the PDF layout and the small pictures in
  **Orders › Preview and edit › Edit**.
* The title shows the report name on one line and the person's name below, in another face (page and PDF).
* Chart, facts and captions follow the **report's language**, not the page's.
* PDF: pictures are really cut to their frame (nothing covers the text), the closing banner sits at the bottom of the
  last page above «n / n», the first page is more compact.
* **Detailed info** (in every order's Info and in Problems): the exact system prompt and prompt sent, the raw answer
  before the layout, the reasoning when the model sends it, tokens, cost, and every «Explain it simply» call.
* At the top of HOV reports: the reports **being written now**, live, with a link to their terminal.
* Problems also lists every failed model call of the last 24 h (also when another model then wrote the report).
* Under every model list of a report: «Copy to every other report / Copy to…».
