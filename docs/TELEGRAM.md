# Notices on Telegram for the team

When somebody waits at the live table (or an order arrives, or anything else you chose), a bot writes to you on Telegram. One button opens the right page. It is for the team only: a stranger who writes to the bot gets one polite answer and nothing else.

## Once: make the bot (two minutes, on your phone)
1. In Telegram look for **@BotFather** (the one with the blue tick) and write `/newbot`.
2. Name: `House of Venus · Team`. Address: anything free that ends in `bot`, for example `HouseOfVenusTeamBot`.
3. BotFather answers with a **token**, a long line with a colon in it. It is the password of the bot: never paste it in a chat, in an e-mail or in the dashboard of the site.
4. Open [Supabase › Edge Functions › Secrets](https://supabase.com/dashboard/project/kwtphyuywrnlxulanqsd/functions/secrets). Name: `TELEGRAM_BOT_TOKEN`. Value: the token. Press **Save**.
5. On the site: **Admin › Notifications › Notices on Telegram**, press **Check**, then **Get the bot ready**.

Optional, in BotFather: `/setuserpic` for the picture and `/setjoingroups` › Disable, so nobody can add the bot to a group.

## Each person of the team
Admin › Notifications, or her own panel › Live table: press **Connect Telegram**. Telegram opens; press **START**. The page notices it by itself. «Try it now» sends one message.

In the chat: `/waiting` (who is waiting), `/pause`, `/resume`, `/stop`.

## What arrives
- The live table: everybody who can read, unless she has switched off «Tell me when somebody asks for a reading».
- Orders, questions, requests: what each person has ticked in Admin › Notifications › On your phone. One list for the phone and for Telegram.

## Privacy
Telegram is another company. By default it only learns «Somebody is waiting at the live table» and the address of the page. The switch «Write there also the client's name and question» is off; if you switch it on, first add Telegram to the privacy policy (Admin › Legal & cookies).

## If the token gets out
BotFather › `/revoke` › choose the bot. Put the new token in the same secret in Supabase, then press **Get the bot ready** again. The people already connected stay connected.

## WhatsApp
Not yet. Automatic messages need a WhatsApp Business account verified by Meta, a phone number used only for that, message templates approved one by one, and a price per message. It can be added next to Telegram when that account exists.

## For developers
- Function `supabase/functions/hov-telegram` (verify_jwt off): `GET` state, `setup` (administrators), `test` (the team), `send` (the database, header `x-hov-key`), and the messages of Telegram, known by a header made from the token.
- Tables `staff_telegram`, `telegram_codes` (no access from the browser); functions `tg_me`, `tg_code` (15 minutes, one use), `tg_set`; trigger `telegram_send` on `notifications`, kind `staff`. SQL: `supabase/sql/2026-12-27_n95_telegram.sql`.
- Setting `telegram` {on, detail}. UI: `components/team/TelegramCard.tsx`, `lib/telegram.ts`.
