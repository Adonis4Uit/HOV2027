# Legal pages, cookies, test notices and the PDF generator

Everything here is edited in **Admin › Legal & cookies** (`/admin/legal`, admin; shop manager sees withdrawals,
consent log and test notices). Settings key `legal` in `site_settings` (`lib/legal.ts`, `normalizeLegal`).

> The texts follow the EU and Polish rules in force in December 2026. They are not legal advice: have them
> checked by a lawyer before selling. Fill in the real company data in **Settings › Contact** (company, NIP,
> REGON, address, e-mail, phone): the documents fill `{{company}}`, `{{nip}}`… from there, and the admin page warns
> while they are missing.

## Cookie banner (Polish Electronic Communications Law art. 399, GDPR, ePrivacy)
- `components/legal/CookieBanner.tsx`, mounted in the site layout and in the HOV APP layout.
- Accept and Reject look the same (equal prominence), «Let me choose» opens the categories with switches and the
  list of cookies; nothing optional is pre-ticked. Browser «Global Privacy Control» = reject (switchable).
- Categories: necessary (always), preferences, statistics, outside content, marketing (each can be hidden).
- The choice is a first-party cookie `hov_consent` (`<version>.<p><a><e><m>.<id>.<time>`), kept 1–13 months.
  Raising the **version** asks everyone again (do it when a new service is added).
- Proof of consent: table `consent_log` via RPC `consent_record` (anonymous id, version, choice, action, locale;
  no IP). Counts in the «Consent log» tab.
- Round shield button reopens the choices; the footer has «Cookie settings» too (`openCookieSettings()`).
- What waits for consent in the code: `hov_ab` and `hov_cc` (set in `proxy.ts` only with consent), the visit
  statistics (`components/layout/Tracker.tsx`), Instagram/TikTok embeds (`components/legal/ExternalGate.tsx`).
  Rule for new code: `useConsent("analytics"|"external"|…)` or `hasConsent()` before any non-essential storage,
  and add the cookie to `COOKIE_ROWS` (or as an extra row in the dashboard).

## Legal pages
- Seven documents: `/terms`, `/privacy`, `/cookies`, `/withdrawal`, `/shipping`, `/accessibility`, `/legal`, plus
  the list `/documents`. Footer row «Legal» (switchable).
- Built-in texts: `lib/legal-docs-pl.ts`, `-en.ts`, `-it.ts` (Polish binding). Covered: GDPR, consumer law with
  the 14-day withdrawal and the **withdrawal button** (Directive 2023/2673, from 19 June 2026), Omnibus 30-day
  price, DSA notice-and-action and contact point, AI Act art. 50 labels, used-goods conformity, no ODR link
  (platform closed 20 July 2025), EAA accessibility statement.
- Editing: tab «Legal pages». Each language saves separately in `site_pages` with slug `legal-<slug>`; an empty
  language uses the built-in text. Markdown subset of `lib/markdown.tsx`; `{{cookie_table}}` inserts the real table.
  AI buttons: «Translate from Polish», «Have the AI check it» (task `write`, model from Admin › AI).
- The page is `components/legal/LegalPage.tsx` (PDF buttons, print, cookie table, withdrawal form).

## Withdrawal (art. 11a CRD)
- `/withdrawal` has the two-step form (`components/legal/WithdrawalForm.tsx`): «Odstąp od umowy tutaj» →
  details → «Potwierdzam odstąpienie od umowy». RPC `withdrawal_submit` (7 args) → table `withdrawals`;
  trigger `withdrawal_mail` sends the e-mail `withdrawal_received` (hov-mail) and notifies admins/shop managers.
- Account › Orders shows the link; the dashboard tab «Withdrawals» sets status and an internal note.

## Test notices
- `components/legal/TestNotices.tsx`: ribbon or card on shop pages (shop, drops, checkout, auctions…), readings,
  reports and the HOV APP. Each area on/off with its own title and text in three languages.

## PDF and text generator
- Engine `lib/pdf/markdown-pdf.ts` (pdf-lib + fontkit, fonts in `lib/pdf-fonts.ts`): markdown → A4 PDF with the
  house look, Polish characters, page numbers. Works on the server and in the browser.
- `/api/legal-pdf/<slug>?lang=pl|en|it` — the PDF of a legal page, made from the current text (`dl=1` download,
  `gen=1` ignores uploaded files). If the admin uploaded a PDF it redirects to that file.
- Tab «PDF»: download/open each, upload your own per language, «Generate and save all PDFs» (21 files saved in
  storage), «Always use the generated ones».
- Tab «PDF & text generator»: any document (title, kicker, markdown, paper/night), AI writing, download PDF/MD/TXT.
- For other features: `downloadPdf({...})` and `downloadText()` from `lib/pdf/download.ts` (client), or
  `markdownPdf()` on the server. Use it for AI reports, readings, admin exports and personalised downloads.

## Other switches (tab «Other rules»)
AI label on reports (`aiLabel`), Omnibus price line (`omnibus`), age reminder (`ageNote`), footer row, PDF buttons.
