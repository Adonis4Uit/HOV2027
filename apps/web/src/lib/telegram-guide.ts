/**
 * The Telegram guide for somebody who has never used it (N99). One text for the page Admin › Guides › Telegram and for the documents
 * docs/TELEGRAM.md and docs/it/TELEGRAM.md: after a change run `node scripts/telegram-doc.mjs` in apps/web.
 */
export type L3 = { pl: string; en: string; it: string };
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
export type TgStep = { do: L3; /** Exactly what to write or paste. */ say?: string; /** What appears afterwards. */ see?: L3; href?: string; hrefT?: L3 };
export type TgPart = { id: string; t: L3; lead?: L3; time?: L3; steps?: TgStep[]; list?: L3[]; cmds?: { c: string; d: L3; who?: L3 }[]; qa?: { q: L3; a: L3 }[] };

export const TG_SECRETS = "https://supabase.com/dashboard/project/kwtphyuywrnlxulanqsd/functions/secrets";
const ADMIN = l("tylko administracja", "administration only", "solo amministrazione");

export const TG_GUIDE: TgPart[] = [
  {
    id: "what", t: l("Co to jest i do czego służy", "What it is and what it is for", "Che cos'è e a che cosa serve"),
    lead: l("Telegram to darmowy komunikator, jak WhatsApp. «Bot» to automatyczny kontakt: nikt za nim nie siedzi, odpowiada nasza strona. Bot House of Venus pisze do Ciebie, gdy coś się dzieje na stronie, i odpowiada na kilka poleceń. Jest tylko dla zespołu: klientki go nie widzą.", "Telegram is a free messaging app, like WhatsApp. A «bot» is an automatic contact: nobody sits behind it, our site answers. The House of Venus bot writes to you when something happens on the site and answers a few commands. It is only for the team: clients don't see it.", "Telegram è un'app gratuita per i messaggi, come WhatsApp. Un «bot» è un contatto automatico: dietro non c'è nessuno, risponde il nostro sito. Il bot di House of Venus ti scrive quando succede qualcosa sul sito e risponde ad alcuni comandi. È solo per il team: le clienti non lo vedono."),
    list: [
      l("Dostajesz wiadomość, gdy ktoś czeka przy stole na żywo, zamawia, pyta albo pisze. Przycisk pod wiadomością otwiera właściwą stronę.", "You get a message when somebody waits at the live table, orders, asks or writes. The button under it opens the right page.", "Ricevi un messaggio quando qualcuno aspetta al tavolo dal vivo, ordina, chiede o scrive. Il pulsante sotto apre la pagina giusta."),
      l("Pytasz bota: co czeka, ile sprzedaliśmy, ile osób weszło na stronę.", "You ask the bot: what is waiting, how much we sold, how many people visited.", "Chiedi al bot: che cosa aspetta, quanto abbiamo venduto, quante persone sono entrate."),
      l("Z Telegrama niczego na stronie nie zmienisz ani nie skasujesz. Bot tylko pokazuje i otwiera strony: możesz spokojnie próbować wszystkiego.", "From Telegram you cannot change or delete anything on the site. The bot only shows and opens pages: you can safely try everything.", "Da Telegram non puoi cambiare né cancellare niente sul sito. Il bot mostra e apre pagine: puoi provare tutto senza paura."),
    ],
  },
  {
    id: "install", t: l("1. Zainstaluj Telegram", "1. Install Telegram", "1. Installa Telegram"), time: l("3 minuty", "3 minutes", "3 minuti"),
    steps: [
      { do: l("Na telefonie otwórz Google Play (Android) albo App Store (iPhone), wpisz Telegram i zainstaluj aplikację «Telegram» z papierowym samolocikiem na niebieskim kółku.", "On the phone open Google Play (Android) or the App Store (iPhone), search for Telegram and install the app «Telegram» with the paper plane on a blue circle.", "Sul telefono apri Google Play (Android) o App Store (iPhone), cerca Telegram e installa l'app «Telegram» con l'aeroplanino di carta sul cerchio blu.") },
      { do: l("Otwórz ją, wpisz swój numer telefonu i kod, który przyjdzie SMS-em. Potem imię. To całe konto.", "Open it, type your phone number and the code that arrives by SMS. Then your name. That is the whole account.", "Aprila, scrivi il tuo numero e il codice che arriva per SMS. Poi il nome. L'account è tutto qui."), see: l("Lista czatów, na początku pusta.", "The list of chats, empty at first.", "L'elenco delle chat, all'inizio vuoto.") },
      { do: l("Zgódź się na powiadomienia, gdy telefon o nie zapyta. Bez tego wiadomości przyjdą po cichu.", "Allow notifications when the phone asks. Without them the messages arrive silently.", "Accetta le notifiche quando il telefono le chiede. Senza, i messaggi arrivano in silenzio.") },
    ],
  },
  {
    id: "bot", t: l("2. Stwórz bota", "2. Make the bot", "2. Crea il bot"), time: l("3 minuty, tylko raz, jedna osoba", "3 minutes, only once, one person", "3 minuti, una volta sola, una persona sola"),
    lead: l("Boty tworzy się, rozmawiając z innym botem, który nazywa się BotFather. Pisze po angielsku, ale wystarczy powtórzyć te kroki.", "Bots are made by chatting with another bot, called BotFather. He writes in English, but repeating these steps is enough.", "I bot si creano chattando con un altro bot, che si chiama BotFather. Scrive in inglese, ma basta ripetere questi passi."),
    steps: [
      { do: l("Dotknij lupy u góry i wpisz:", "Touch the magnifying glass at the top and type:", "Tocca la lente in alto e scrivi:"), say: "@BotFather", see: l("Wybierz tego z niebieskim znaczkiem obok nazwy. Inne to podróbki.", "Choose the one with the blue tick next to the name. The others are fakes.", "Scegli quello con la spunta blu accanto al nome. Gli altri sono finti."), href: "https://t.me/BotFather", hrefT: l("Otwórz BotFathera", "Open BotFather", "Apri BotFather") },
      { do: l("Naciśnij START na dole. Potem wyślij mu tę wiadomość:", "Press START at the bottom. Then send him this message:", "Premi AVVIA (START) in basso. Poi mandagli questo messaggio:"), say: "/newbot", see: l("Pyta o nazwę: «How are we going to call it?»", "He asks for a name: «How are we going to call it?»", "Chiede il nome: «How are we going to call it?»") },
      { do: l("Wyślij nazwę, którą będzie widać na czacie:", "Send the name that will be seen in the chat:", "Manda il nome che si vedrà nella chat:"), say: "House of Venus · Team", see: l("Pyta o «username», czyli adres bota.", "He asks for a «username», the address of the bot.", "Chiede lo «username», cioè l'indirizzo del bot.") },
      { do: l("Wyślij adres. Bez spacji i musi kończyć się na «bot»:", "Send the address. No spaces, and it must end in «bot»:", "Manda l'indirizzo. Senza spazi e deve finire con «bot»:"), say: "HouseOfVenusTeamBot", see: l("Jeśli odpisze «already taken», ktoś już go ma. Spróbuj na przykład HouseOfVenusPlBot albo HovTeam2027Bot.", "If he answers «already taken», somebody has it. Try for example HouseOfVenusPlBot or HovTeam2027Bot.", "Se risponde «already taken», ce l'ha già qualcuno. Prova per esempio HouseOfVenusPlBot o HovTeam2027Bot.") },
      { do: l("Gotowe: BotFather pisze «Done!» i podaje token, długą linię z dwukropkiem w środku. Dotknij jej: skopiuje się sama.", "Done: BotFather writes «Done!» and gives you the token, a long line with a colon in the middle. Touch it: it copies itself.", "Fatto: BotFather scrive «Done!» e ti dà il token, una riga lunga con i due punti in mezzo. Toccala: si copia da sola."), see: l("Token to hasło bota. Nie wysyłaj go nikomu, nie wklejaj na czacie ani w panelu strony.", "The token is the password of the bot. Don't send it to anybody, don't paste it in a chat or in the panel of the site.", "Il token è la password del bot. Non mandarlo a nessuno, non incollarlo in una chat né nel pannello del sito.") },
    ],
  },
  {
    id: "secret", t: l("3. Daj token stronie", "3. Give the token to the site", "3. Dai il token al sito"), time: l("2 minuty, tylko raz", "2 minutes, only once", "2 minuti, una volta sola"),
    lead: l("Token trafia do jednego miejsca: sekretów Supabase, gdzie mieszka baza danych strony. Stamtąd nikt go nie odczyta.", "The token goes in one place only: the secrets of Supabase, where the database of the site lives. Nobody can read it from there.", "Il token va in un posto solo: i segreti di Supabase, dove vive il database del sito. Da lì non lo può leggere nessuno."),
    steps: [
      { do: l("Otwórz sekrety przyciskiem poniżej i zaloguj się jak zwykle.", "Open the secrets with the button below and sign in as usual.", "Apri i segreti con il pulsante qui sotto ed entra come sempre."), href: TG_SECRETS, hrefT: l("Otwórz sekrety w Supabase", "Open the secrets in Supabase", "Apri i segreti in Supabase") },
      { do: l("W polu z nazwą (Name albo Key) wpisz dokładnie tak, wielkimi literami:", "In the field of the name (Name or Key) write exactly this, in capitals:", "Nel campo del nome (Name o Key) scrivi esattamente così, in maiuscolo:"), say: "TELEGRAM_BOT_TOKEN" },
      { do: l("W polu Value wklej token od BotFathera. Bez spacji przed i po.", "In the field Value paste the token from BotFather. No spaces before or after.", "Nel campo Value incolla il token di BotFather. Senza spazi prima o dopo.") },
      { do: l("Naciśnij Save.", "Press Save.", "Premi Save."), see: l("TELEGRAM_BOT_TOKEN pojawia się na liście pod spodem.", "TELEGRAM_BOT_TOKEN appears in the list below.", "TELEGRAM_BOT_TOKEN compare nell'elenco sotto.") },
    ],
  },
  {
    id: "ready", t: l("4. Obudź bota", "4. Wake the bot", "4. Sveglia il bot"), time: l("1 minuta, tylko raz", "1 minute, only once", "1 minuto, una volta sola"),
    steps: [
      { do: l("Na stronie wejdź w Admin › Powiadomienia i znajdź ramkę «Powiadomienia na Telegramie».", "On the site go to Admin › Notifications and find the box «Notices on Telegram».", "Sul sito vai in Admin › Notifiche e trova il riquadro «Avvisi su Telegram»."), href: "/admin/notifications", hrefT: l("Otwórz Powiadomienia", "Open Notifications", "Apri Notifiche") },
      { do: l("Naciśnij «Sprawdź».", "Press «Check».", "Premi «Controlla»."), see: l("Strona pisze, że bot istnieje, i pokazuje jego adres.", "The site says that the bot exists and shows its address.", "Il sito dice che il bot c'è e mostra il suo indirizzo.") },
      { do: l("Naciśnij «Przygotuj bota».", "Press «Get the bot ready».", "Premi «Prepara il bot»."), see: l("Zielony znaczek: bot działa.", "A green tick: the bot is working.", "Una spunta verde: il bot funziona.") },
    ],
  },
  {
    id: "link", t: l("5. Połącz swój telefon", "5. Connect your phone", "5. Collega il tuo telefono"), time: l("1 minuta, każda osoba w zespole", "1 minute, every person of the team", "1 minuto, ogni persona del team"),
    steps: [
      { do: l("Najłatwiej z telefonu, na którym masz Telegram. Zaloguj się na stronie i otwórz Admin › Powiadomienia albo swój panel › Stół na żywo.", "It is easiest from the phone that has Telegram. Sign in on the site and open Admin › Notifications or your own panel › Live table.", "È più facile dal telefono dove hai Telegram. Entra nel sito e apri Admin › Notifiche oppure il tuo pannello › Tavolo dal vivo.") },
      { do: l("Naciśnij «Połącz Telegram». Otwiera się czat z botem. Naciśnij START na dole.", "Press «Connect Telegram». The chat with the bot opens. Press START at the bottom.", "Premi «Collega Telegram». Si apre la chat con il bot. Premi AVVIA (START) in basso."), see: l("Bot wita Cię po imieniu i pokazuje polecenia. Strona sama zauważa połączenie.", "The bot greets you by name and shows the commands. The site notices the connection by itself.", "Il bot ti saluta per nome e mostra i comandi. Il sito si accorge da solo del collegamento.") },
      { do: l("Naciśnij «Wypróbuj teraz» na stronie.", "Press «Try it now» on the site.", "Premi «Prova adesso» sul sito."), see: l("Wiadomość «Działa!» w Telegramie.", "The message «It works!» in Telegram.", "Il messaggio «Funziona!» su Telegram.") },
      { do: l("Zaznacz, o czym chcesz wiedzieć: Admin › Powiadomienia, lista «Powiadamiaj mnie o». Ta sama lista działa na telefon i na Telegram.", "Tick what you want to know: Admin › Notifications, the list «Tell me about». The same list is used for the phone and for Telegram.", "Spunta quello che vuoi sapere: Admin › Notifiche, elenco «Avvisami per». Lo stesso elenco vale per il telefono e per Telegram.") },
    ],
  },
  {
    id: "commands", t: l("Wszystkie polecenia", "All the commands", "Tutti i comandi"),
    lead: l("Polecenie to słowo z ukośnikiem na początku. Wyślij je botowi jak zwykłą wiadomość albo naciśnij przycisk Menu obok pola pisania i wybierz z listy.", "A command is a word that begins with a slash. Send it to the bot like a normal message, or press the Menu button next to the writing field and choose from the list.", "Un comando è una parola che comincia con la barra /. Mandala al bot come un messaggio normale, oppure premi il pulsante Menu accanto al campo di scrittura e sceglila dall'elenco."),
    cmds: [
      { c: "/today", d: l("Co czeka teraz: zamówienia, czytania, pytania, opinie. Każda linia ma przycisk, który otwiera stronę.", "What is waiting now: orders, readings, questions, reviews. Every line has a button that opens the page.", "Che cosa aspetta adesso: ordini, letture, domande, recensioni. Ogni riga ha il pulsante che apre la pagina.") },
      { c: "/waiting", d: l("Kto czeka przy stole na żywo, z przyciskiem, żeby usiąść.", "Who is waiting at the live table, with the button to sit down.", "Chi aspetta al tavolo dal vivo, con il pulsante per sederti."), who: l("kto czyta karty", "whoever reads the cards", "chi legge le carte") },
      { c: "/money", d: l("Opłacone zamówienia: dziś, 7 dni, 30 dni.", "Paid orders: today, 7 days, 30 days.", "Ordini pagati: oggi, 7 giorni, 30 giorni."), who: ADMIN },
      { c: "/visits", d: l("Ile osób weszło na stronę dziś i w 7 dni.", "How many people visited the site today and in 7 days.", "Quante persone sono entrate nel sito oggi e in 7 giorni."), who: ADMIN },
      { c: "/panel", d: l("Przyciski do administracji, Twoich paneli i strony.", "Buttons to the administration, your panels and the site.", "Pulsanti per l'amministrazione, i tuoi pannelli e il sito.") },
      { c: "/test", d: l("Próbne powiadomienie, żeby zobaczyć, jak wygląda.", "A trial notice, to see how it looks.", "Un avviso di prova, per vedere com'è.") },
      { c: "/pause", d: l("Przerwa: bot nic nie wysyła. Polecenia działają dalej.", "Pause: the bot sends nothing. The commands still work.", "Pausa: il bot non manda niente. I comandi funzionano lo stesso.") },
      { c: "/resume", d: l("Koniec przerwy.", "End of the pause.", "Fine della pausa.") },
      { c: "/language", d: l("Zmień język bota: polski, angielski, włoski.", "Change the language of the bot: Polish, English, Italian.", "Cambia la lingua del bot: polacco, inglese, italiano.") },
      { c: "/stop", d: l("Odłącz ten czat. Żeby wrócić, połącz się znowu ze strony.", "Disconnect this chat. To come back, connect again from the site.", "Scollega questa chat. Per tornare, ricollegati dal sito.") },
      { c: "/help", d: l("Lista poleceń.", "The list of commands.", "L'elenco dei comandi.") },
    ],
  },
  {
    id: "daily", t: l("Na co dzień", "Day by day", "Ogni giorno"),
    list: [
      l("Rano wyślij /today: w jednej wiadomości widzisz, co jest do zrobienia.", "In the morning send /today: in one message you see what there is to do.", "La mattina manda /today: in un messaggio vedi che cosa c'è da fare."),
      l("Gdy przychodzi «Ktoś czeka przy stole», naciśnij przycisk pod wiadomością: strona otwiera się od razu na tym stole.", "When «Somebody waits at the table» arrives, press the button under the message: the site opens right at that table.", "Quando arriva «Qualcuno aspetta al tavolo», premi il pulsante sotto il messaggio: il sito si apre proprio su quel tavolo."),
      l("Idziesz spać albo na urlop: /pause. Wracasz: /resume.", "Going to sleep or on holiday: /pause. Back again: /resume.", "Vai a dormire o in vacanza: /pause. Quando torni: /resume."),
      l("Telegram działa też na komputerze: web.telegram.org, ten sam numer telefonu.", "Telegram also works on the computer: web.telegram.org, the same phone number.", "Telegram funziona anche sul computer: web.telegram.org, stesso numero di telefono."),
      l("Chcesz zdjęcie bota? Napisz do BotFathera /setuserpic, wybierz bota i wyślij mu logo.", "Do you want a picture for the bot? Write /setuserpic to BotFather, choose the bot and send him the logo.", "Vuoi la foto del bot? Scrivi /setuserpic a BotFather, scegli il bot e mandagli il logo."),
    ],
  },
  {
    id: "trouble", t: l("Gdy coś nie działa", "When something does not work", "Quando qualcosa non va"),
    qa: [
      { q: l("«Telegram nie rozpoznaje tego tokenu»", "«Telegram does not recognise this token»", "«Telegram non riconosce questo token»"), a: l("Został skopiowany nie cały albo ze spacją. U BotFathera wyślij /mybots, wybierz bota, API Token, skopiuj go znowu i zapisz w Supabase pod tą samą nazwą.", "It was copied only in part or with a space. In BotFather send /mybots, choose the bot, API Token, copy it again and save it in Supabase with the same name.", "È stato copiato a metà o con uno spazio. Da BotFather manda /mybots, scegli il bot, API Token, copialo di nuovo e salvalo in Supabase con lo stesso nome.") },
      { q: l("Naciskam START i nic się nie dzieje", "I press START and nothing happens", "Premo AVVIA e non succede niente"), a: l("Wejdź na czat przyciskiem «Połącz Telegram» ze strony, a nie przez wyszukiwarkę. Link działa 15 minut: jeśli minęły, naciśnij przycisk jeszcze raz.", "Enter the chat with the button «Connect Telegram» of the site, not through the search. The link lasts 15 minutes: if they have passed, press the button again.", "Entra nella chat con il pulsante «Collega Telegram» del sito, non dalla ricerca. Il link dura 15 minuti: se sono passati, premi di nuovo il pulsante.") },
      { q: l("Bot odpowiada, ale powiadomienia nie przychodzą", "The bot answers, but the notices don't arrive", "Il bot risponde, ma gli avvisi non arrivano"), a: l("Wyślij /resume. Potem sprawdź w Admin › Powiadomienia, czy zaznaczone jest to, o czym chcesz wiedzieć, i czy «Wysyłaj powiadomienia zespołu na Telegram» jest włączone.", "Send /resume. Then check in Admin › Notifications that what you want to know is ticked and that «Send the team's notices on Telegram» is on.", "Manda /resume. Poi controlla in Admin › Notifiche che sia spuntato quello che vuoi sapere e che «Manda gli avvisi del team su Telegram» sia acceso.") },
      { q: l("Przychodzą, ale telefon milczy", "They arrive, but the phone is silent", "Arrivano, ma il telefono non suona"), a: l("Na czacie z botem dotknij nazwy u góry i włącz powiadomienia. W ustawieniach telefonu sprawdź też powiadomienia aplikacji Telegram.", "In the chat with the bot touch the name at the top and switch the notifications on. In the settings of the phone check the notifications of the Telegram app too.", "Nella chat con il bot tocca il nome in alto e accendi le notifiche. Controlla anche le notifiche dell'app Telegram nelle impostazioni del telefono.") },
      { q: l("Token trafił w niepowołane ręce", "The token has ended up in the wrong hands", "Il token è finito in giro"), a: l("U BotFathera wyślij /revoke i wybierz bota: stary token przestaje działać. Nowy zapisz w Supabase pod tą samą nazwą i naciśnij znowu «Przygotuj bota». Połączone osoby zostają połączone.", "In BotFather send /revoke and choose the bot: the old token stops working. Save the new one in Supabase with the same name and press «Get the bot ready» again. The connected people stay connected.", "Da BotFather manda /revoke e scegli il bot: il token vecchio smette di funzionare. Salva quello nuovo in Supabase con lo stesso nome e premi di nuovo «Prepara il bot». Chi era collegato resta collegato.") },
      { q: l("Ktoś obcy napisał do bota", "A stranger has written to the bot", "Uno sconosciuto ha scritto al bot"), a: l("Dostaje grzeczną odpowiedź i nic więcej: niczego o stronie się nie dowie.", "He gets a polite answer and nothing more: he learns nothing about the site.", "Riceve una risposta gentile e nient'altro: del sito non viene a sapere niente.") },
      { q: l("Co wie o nas Telegram?", "What does Telegram know about us?", "Che cosa sa di noi Telegram?"), a: l("To osobna firma. Domyślnie widzi tylko «Ktoś czeka przy stole», liczby, o które prosisz, i adres strony. Imiona i pytania klientek są tam pisane tylko, jeśli to włączysz; wtedy dopisz Telegram do polityki prywatności (Admin › Dokumenty i cookies).", "It is another company. By default it sees only «Somebody waits at the table», the figures you ask for and the address of the page. Clients' names and questions are written there only if you switch it on; then add Telegram to the privacy policy (Admin › Legal & cookies).", "È un'altra azienda. Di base vede solo «Qualcuno aspetta al tavolo», i numeri che chiedi e l'indirizzo della pagina. Nomi e domande delle clienti ci arrivano solo se lo accendi tu; in quel caso aggiungi Telegram all'informativa sulla privacy (Admin › Legale e cookie).") },
      { q: l("A WhatsApp?", "And WhatsApp?", "E WhatsApp?"), a: l("Jeszcze nie. Automatyczne wiadomości wymagają tam firmowego konta zweryfikowanego przez Meta, osobnego numeru i zatwierdzonych wzorów, a każda kosztuje. Telegram jest za darmo.", "Not yet. Automatic messages there need a business account verified by Meta, a separate number and approved templates, and each one costs money. Telegram is free.", "Non ancora. Lì i messaggi automatici chiedono un account aziendale verificato da Meta, un numero dedicato e modelli approvati, e ognuno costa. Telegram è gratis.") },
    ],
  },
];
