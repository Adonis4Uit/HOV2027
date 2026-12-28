# Telegram for the House of Venus team: from zero

The same guide is on the site: Admin › Guides › Telegram.

## What it is and what it is for

Telegram is a free messaging app, like WhatsApp. A «bot» is an automatic contact: nobody sits behind it, our site answers. The House of Venus bot writes to you when something happens on the site and answers a few commands. It is only for the team: clients don't see it.

- You get a message when somebody waits at the live table, orders, asks or writes. The button under it opens the right page.
- You ask the bot: what is waiting, how much we sold, how many people visited.
- From Telegram you cannot change or delete anything on the site. The bot only shows and opens pages: you can safely try everything.

## 1. Install Telegram (3 minutes)

1. On the phone open Google Play (Android) or the App Store (iPhone), search for Telegram and install the app «Telegram» with the paper plane on a blue circle.
2. Open it, type your phone number and the code that arrives by SMS. Then your name. That is the whole account.
   Then: The list of chats, empty at first.
3. Allow notifications when the phone asks. Without them the messages arrive silently.

## 2. Make the bot (3 minutes, only once, one person)

Bots are made by chatting with another bot, called BotFather. He writes in English, but repeating these steps is enough.

1. Touch the magnifying glass at the top and type: `@BotFather` [Open BotFather](https://t.me/BotFather)
   Then: Choose the one with the blue tick next to the name. The others are fakes.
2. Press START at the bottom. Then send him this message: `/newbot`
   Then: He asks for a name: «How are we going to call it?»
3. Send the name that will be seen in the chat: `House of Venus · Team`
   Then: He asks for a «username», the address of the bot.
4. Send the address. No spaces, and it must end in «bot»: `HouseOfVenusTeamBot`
   Then: If he answers «already taken», somebody has it. Try for example HouseOfVenusPlBot or HovTeam2027Bot.
5. Done: BotFather writes «Done!» and gives you the token, a long line with a colon in the middle. Touch it: it copies itself.
   Then: The token is the password of the bot. Don't send it to anybody, don't paste it in a chat or in the panel of the site.

## 3. Give the token to the site (2 minutes, only once)

The token goes in one place only: the secrets of Supabase, where the database of the site lives. Nobody can read it from there.

1. Open the secrets with the button below and sign in as usual. [Open the secrets in Supabase](https://supabase.com/dashboard/project/kwtphyuywrnlxulanqsd/functions/secrets)
2. In the field of the name (Name or Key) write exactly this, in capitals: `TELEGRAM_BOT_TOKEN`
3. In the field Value paste the token from BotFather. No spaces before or after.
4. Press Save.
   Then: TELEGRAM_BOT_TOKEN appears in the list below.

## 4. Wake the bot (1 minute, only once)

1. On the site go to Admin › Notifications and find the box «Notices on Telegram». [Open Notifications](https://houseofvenus.pl/en/admin/notifications)
2. Press «Check».
   Then: The site says that the bot exists and shows its address.
3. Press «Get the bot ready».
   Then: A green tick: the bot is working.

## 5. Connect your phone (1 minute, every person of the team)

1. It is easiest from the phone that has Telegram. Sign in on the site and open Admin › Notifications or your own panel › Live table.
2. Press «Connect Telegram». The chat with the bot opens. Press START at the bottom.
   Then: The bot greets you by name and shows the commands. The site notices the connection by itself.
3. Press «Try it now» on the site.
   Then: The message «It works!» in Telegram.
4. Tick what you want to know: Admin › Notifications, the list «Tell me about». The same list is used for the phone and for Telegram.

## All the commands

A command is a word that begins with a slash. Send it to the bot like a normal message, or press the Menu button next to the writing field and choose from the list.

- `/today` What is waiting now: orders, readings, questions, reviews. Every line has a button that opens the page.
- `/waiting` Who is waiting at the live table, with the button to sit down. (whoever reads the cards)
- `/money` Paid orders: today, 7 days, 30 days. (administration only)
- `/visits` How many people visited the site today and in 7 days. (administration only)
- `/panel` Buttons to the administration, your panels and the site.
- `/test` A trial notice, to see how it looks.
- `/pause` Pause: the bot sends nothing. The commands still work.
- `/resume` End of the pause.
- `/language` Change the language of the bot: Polish, English, Italian.
- `/stop` Disconnect this chat. To come back, connect again from the site.
- `/help` The list of commands.

## Day by day

- In the morning send /today: in one message you see what there is to do.
- When «Somebody waits at the table» arrives, press the button under the message: the site opens right at that table.
- Going to sleep or on holiday: /pause. Back again: /resume.
- Telegram also works on the computer: web.telegram.org, the same phone number.
- Do you want a picture for the bot? Write /setuserpic to BotFather, choose the bot and send him the logo.

## When something does not work

**«Telegram does not recognise this token»**
It was copied only in part or with a space. In BotFather send /mybots, choose the bot, API Token, copy it again and save it in Supabase with the same name.

**I press START and nothing happens**
Enter the chat with the button «Connect Telegram» of the site, not through the search. The link lasts 15 minutes: if they have passed, press the button again.

**The bot answers, but the notices don't arrive**
Send /resume. Then check in Admin › Notifications that what you want to know is ticked and that «Send the team's notices on Telegram» is on.

**They arrive, but the phone is silent**
In the chat with the bot touch the name at the top and switch the notifications on. In the settings of the phone check the notifications of the Telegram app too.

**The token has ended up in the wrong hands**
In BotFather send /revoke and choose the bot: the old token stops working. Save the new one in Supabase with the same name and press «Get the bot ready» again. The connected people stay connected.

**A stranger has written to the bot**
He gets a polite answer and nothing more: he learns nothing about the site.

**What does Telegram know about us?**
It is another company. By default it sees only «Somebody waits at the table», the figures you ask for and the address of the page. Clients' names and questions are written there only if you switch it on; then add Telegram to the privacy policy (Admin › Legal & cookies).

**And WhatsApp?**
Not yet. Automatic messages there need a business account verified by Meta, a separate number and approved templates, and each one costs money. Telegram is free.

## For developers
Function `supabase/functions/hov-telegram` (verify_jwt off, it checks its callers), token only in the secret `TELEGRAM_BOT_TOKEN`, tables `staff_telegram` and `telegram_codes`, setting `telegram`, trigger `telegram_send`. SQL in `supabase/sql/` (n95). The commands live in `CMDS` of the function; this text lives in `apps/web/src/lib/telegram-guide.ts` and is written here by `node scripts/telegram-doc.mjs`.
