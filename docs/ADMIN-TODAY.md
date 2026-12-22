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
