# Dashboard › Today

One page (`/admin/today`) with three tabs. The first is for the whole team, the other two for administrators only.

## To do
- **Waiting for you**: orders, readings, HOV APP orders, client requests, data requests, reviews, reports. Tap a line to go there.
- **To take care of**: pieces without a photo or measurements, articles in draft, auctions about to end.
- **To fill in once**: company data still missing (NIP, REGON, phone, bank account) and the shop switch. Lines disappear when done.
- **The sky for seven days**: good moments for a post or a newsletter.

## Change log
Who changed what and when: settings, contents, site pictures, texts, pages, articles, categories, decks and pieces. Open a line to see
before and after, then «Take back this change».
- If the same thing was changed again later, the page asks first, because the newer change would be lost.
- An addition is not undone from here: delete the item on its own page.
- For a piece, the state (available, reserved, sold) never goes back: orders decide it. Orders and accounts are not in the log.
- The log started on 22 December 2026 and keeps 120 days.

## Health of the site
Green is fine, yellow is worth a look, red needs fixing: errors seen by visitors, e-mails, reports, automatic jobs, file space, database, euro rate, server.
Errors right after an update are normal. If the same one keeps coming back, pass it on to whoever works on the code.

Technical: table `admin_changes`, functions `admin_undo_change` and `admin_health`, SQL in `supabase/sql/2026-12-22_admin_changes_and_health.sql`.

## Ready answers and the accounting file (22/12)
* **Ready answers**: on an order (Admin › Orders › an order) and on a person (Admin › Users › a person). Pick one of the eight letters: it opens in the client's language with name, order number, total and tracking filled in. A missing number shows as `____`. «Copy» or «Open in e-mail»: nothing is sent by itself. «Change the templates» edits the three languages, adds new ones, goes back to default (setting `reply_templates`).
* **File for the accountant**: Admin › Orders, at the top. Choose a month or a year and download the CSV: orders, readings, reports and HOV APP payments, with currency, rate and amount in PLN. Test orders are left out; refunded ones are listed with 0 PLN. Orders and readings count on the day of the order, reports and app on the day of the payment. Check it with the accountant before the first use.

## Reminders of the team (22/12 evening)
At the top of **Admin › Today**: write what to remember, choose the day, **Add**. Today's and late ones are red. From a person's page (Admin › Users › name) the reminder stays tied to them.
**Done** closes it; **Open again** appears just below. Seen by admin, shop manager and moderator, never by customers. Table `team_reminders`.

## Contents: what is missing
**Admin › Today › Contents** lists the pieces on sale without photos, measurements, fabric, description or Venus signs, and the articles and pages without one of the three languages. «Fix» leads to the right place.

## Safety copy
At the bottom of **Contents**: one file (`/api/admin/backup`) with texts, settings, pages, articles, pieces, decks and categories; no passwords, keys or customers' data. It is a reserve: it is not loaded back by itself.

## AI at work
In the **Overview**, before the visitors, a thin strip shows up only while the AI is doing something. «Open» leads to **AI at work** (`/admin/ailive`): everything running with model, service, seconds, tokens, for whom; the reports in progress with their technical details; the last 12 finished calls.
The **technical details of a report** (HOV reports › Orders › Info › Technical) have «Tokens, step by step»: limit, sent, spent thinking, written, not used, cut, thrown away, cost. Reports written before the evening of 22/12 have only part of these numbers.

## Offers on the pieces (on as a trial since 22/12)
Switch «Make an offer» in Admin › Extras › Switches. Offers arrive in **Admin › Venus Lab › Requests › Offers**: choose the state, write the answer, save; the client reads it on the page of the piece.
Accepting **does not change the price by itself**: put the piece on sale or send a discount code.
