# Plan, From the sky, Groups and Letters

> Italian: [it/PROGRAMMA-E-LETTERE.md](it/PROGRAMMA-E-LETTERE.md)

Three tools of the dashboard, made together on 25 December 2026. Each has its switch in Admin › Options.

## 1. Plan (Admin › Plan)

Things start and end by themselves, also with the dashboard closed. The check runs every two minutes; on the site the
change shows within a minute or two.

| What | At the start | At the end |
| --- | --- | --- |
| Sale | prices go down by the percentage you choose | the earlier prices come back |
| Pieces to the shop | the chosen drafts become visible | they go back to drafts, if you set an end |
| Pieces to drafts | the chosen pieces leave the shop | they come back |
| Strip at the top | the sentence appears, in three languages | the earlier sentence comes back |
| Feature of the site | it goes on or off | it goes back to what it was |
| Campaign | the page opens | the page closes |
| Letter | the draft leaves for its group | it has no end |

- The end is optional: left empty, the change stays.
- A sale does not touch the Velvet Room pieces nor those already reduced.
- «End it now» puts everything back at once. «Remove» deletes something that has not started yet.
- A shop manager may plan sales, pieces and Letters. The rest belongs to an administrator.

## 2. From the sky (Admin › Plan › From the sky)

For every new moon, full moon, eclipse and change of sign of the next months there are three texts ready in Polish,
English and Italian: a post, a Letter and the sentence of the strip. Nothing leaves by itself.

- **To the editorial calendar**: the post goes on the day of the event, as a draft.
- **Draft for the Journal**: an article in draft, to be completed with a picture.
- **Make a draft of the Letter**: you find it in Groups and Letters.
- **Show it that day**: the strip shows from midnight to midnight, Warsaw time.

## 3. Groups and Letters (Admin › Groups and Letters)

The groups make and update themselves.

| Group | Who is in it |
| --- | --- |
| Everyone on the list | whoever asked for the Letters from Venus, also without an account |
| New | account opened in the last 30 days |
| First piece | they have taken one piece |
| Loyal | three pieces or more |
| Looking | an account for more than two weeks, no order |
| Not seen for a while | no visit and no order for 90 days |
| With favourites | their list has a piece that is still free |
| With a reading | they ordered at least one reading |
| Venus in … | the sign of Venus on the day of birth |

### Writing a Letter

1. Open a group and press **Write to this group**: there is a text to begin with in the three languages. Change it freely.
2. Title and text in Polish are required. If English or Italian is missing, those readers get the Polish one.
   **Translate into the other two** uses the AI of the dashboard: always read it again.
3. Optional: a picture at the top and up to six pieces. A piece sold before the Letter leaves drops out of it.
4. **Send me a test** sends it to your own address, with `[TEST]` in the subject.
5. **Send now** or **Plan it**.

### How it leaves

- Only those who asked for the Letters get it. The others in the group get nothing: the law asks for it.
- Twenty at a time, every ten minutes, up to the limit of the day (80 to begin with). The limit is at the foot of the page.
  The free plan of Resend gives 100 e-mails a day for the whole site, and the orders need some of them.
- Every Letter ends with a link to unsubscribe. Whoever uses it gets no more Letters, not even those already in the queue.
- **Stop it** blocks the ones that have not left yet. Those that have left cannot be called back.
- The design of the e-mail (noir, atelier, celeste) is chosen in Admin › E-mails, entry «Letter to a group of clients».

Technical: tables `house_letters`, `house_letter_queue`, `planned_changes`; crons `hov-plan` (2 min) and `hov-letters`
(10 min); setting `site_settings.house_letters.day`; e-mail kind `house_letter` in `lib/emails/house-emails.ts` and the edge
function `hov-mail`.

## The Journal: ideas, reading check and everything else (27/12/2026)
- **Ideas** (Admin › Journal › Ideas): titles, photos and hints for later. «Make an article of it» prepares the draft; if you like, the AI writes a first version in three languages.
- **Does it read well?** (under every article): long sentences, repeated words, paragraphs like walls, wrong spaces and titles that break badly, in the three languages. «Show it in the text» takes you there.
- **From the article to everything else** (under every article): a Letter, a post, a story and a notice in three languages. Read, correct, approve. Then the Letter becomes a draft in Letters, the notice opens in Notifications, and for post and story you download the picture. Nothing leaves from there by itself.
