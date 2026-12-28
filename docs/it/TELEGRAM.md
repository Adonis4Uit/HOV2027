# Telegram per il team di House of Venus: da zero

La stessa guida è sul sito: Admin › Guide › Telegram.

## Che cos'è e a che cosa serve

Telegram è un'app gratuita per i messaggi, come WhatsApp. Un «bot» è un contatto automatico: dietro non c'è nessuno, risponde il nostro sito. Il bot di House of Venus ti scrive quando succede qualcosa sul sito e risponde ad alcuni comandi. È solo per il team: le clienti non lo vedono.

- Ricevi un messaggio quando qualcuno aspetta al tavolo dal vivo, ordina, chiede o scrive. Il pulsante sotto apre la pagina giusta.
- Chiedi al bot: che cosa aspetta, quanto abbiamo venduto, quante persone sono entrate.
- Da Telegram non puoi cambiare né cancellare niente sul sito. Il bot mostra e apre pagine: puoi provare tutto senza paura.

## 1. Installa Telegram (3 minuti)

1. Sul telefono apri Google Play (Android) o App Store (iPhone), cerca Telegram e installa l'app «Telegram» con l'aeroplanino di carta sul cerchio blu.
2. Aprila, scrivi il tuo numero e il codice che arriva per SMS. Poi il nome. L'account è tutto qui.
   Poi: L'elenco delle chat, all'inizio vuoto.
3. Accetta le notifiche quando il telefono le chiede. Senza, i messaggi arrivano in silenzio.

## 2. Crea il bot (3 minuti, una volta sola, una persona sola)

I bot si creano chattando con un altro bot, che si chiama BotFather. Scrive in inglese, ma basta ripetere questi passi.

1. Tocca la lente in alto e scrivi: `@BotFather` [Apri BotFather](https://t.me/BotFather)
   Poi: Scegli quello con la spunta blu accanto al nome. Gli altri sono finti.
2. Premi AVVIA (START) in basso. Poi mandagli questo messaggio: `/newbot`
   Poi: Chiede il nome: «How are we going to call it?»
3. Manda il nome che si vedrà nella chat: `House of Venus · Team`
   Poi: Chiede lo «username», cioè l'indirizzo del bot.
4. Manda l'indirizzo. Senza spazi e deve finire con «bot»: `HouseOfVenusTeamBot`
   Poi: Se risponde «already taken», ce l'ha già qualcuno. Prova per esempio HouseOfVenusPlBot o HovTeam2027Bot.
5. Fatto: BotFather scrive «Done!» e ti dà il token, una riga lunga con i due punti in mezzo. Toccala: si copia da sola.
   Poi: Il token è la password del bot. Non mandarlo a nessuno, non incollarlo in una chat né nel pannello del sito.

## 3. Dai il token al sito (2 minuti, una volta sola)

Il token va in un posto solo: i segreti di Supabase, dove vive il database del sito. Da lì non lo può leggere nessuno.

1. Apri i segreti con il pulsante qui sotto ed entra come sempre. [Apri i segreti in Supabase](https://supabase.com/dashboard/project/kwtphyuywrnlxulanqsd/functions/secrets)
2. Nel campo del nome (Name o Key) scrivi esattamente così, in maiuscolo: `TELEGRAM_BOT_TOKEN`
3. Nel campo Value incolla il token di BotFather. Senza spazi prima o dopo.
4. Premi Save.
   Poi: TELEGRAM_BOT_TOKEN compare nell'elenco sotto.

## 4. Sveglia il bot (1 minuto, una volta sola)

1. Sul sito vai in Admin › Notifiche e trova il riquadro «Avvisi su Telegram». [Apri Notifiche](https://houseofvenus.pl/it/admin/notifications)
2. Premi «Controlla».
   Poi: Il sito dice che il bot c'è e mostra il suo indirizzo.
3. Premi «Prepara il bot».
   Poi: Una spunta verde: il bot funziona.

## 5. Collega il tuo telefono (1 minuto, ogni persona del team)

1. È più facile dal telefono dove hai Telegram. Entra nel sito e apri Admin › Notifiche oppure il tuo pannello › Tavolo dal vivo.
2. Premi «Collega Telegram». Si apre la chat con il bot. Premi AVVIA (START) in basso.
   Poi: Il bot ti saluta per nome e mostra i comandi. Il sito si accorge da solo del collegamento.
3. Premi «Prova adesso» sul sito.
   Poi: Il messaggio «Funziona!» su Telegram.
4. Spunta quello che vuoi sapere: Admin › Notifiche, elenco «Avvisami per». Lo stesso elenco vale per il telefono e per Telegram.

## Tutti i comandi

Un comando è una parola che comincia con la barra /. Mandala al bot come un messaggio normale, oppure premi il pulsante Menu accanto al campo di scrittura e sceglila dall'elenco.

- `/today` Che cosa aspetta adesso: ordini, letture, domande, recensioni. Ogni riga ha il pulsante che apre la pagina.
- `/waiting` Chi aspetta al tavolo dal vivo, con il pulsante per sederti. (chi legge le carte)
- `/money` Ordini pagati: oggi, 7 giorni, 30 giorni. (solo amministrazione)
- `/visits` Quante persone sono entrate nel sito oggi e in 7 giorni. (solo amministrazione)
- `/panel` Pulsanti per l'amministrazione, i tuoi pannelli e il sito.
- `/test` Un avviso di prova, per vedere com'è.
- `/pause` Pausa: il bot non manda niente. I comandi funzionano lo stesso.
- `/resume` Fine della pausa.
- `/language` Cambia la lingua del bot: polacco, inglese, italiano.
- `/stop` Scollega questa chat. Per tornare, ricollegati dal sito.
- `/help` L'elenco dei comandi.

## Ogni giorno

- La mattina manda /today: in un messaggio vedi che cosa c'è da fare.
- Quando arriva «Qualcuno aspetta al tavolo», premi il pulsante sotto il messaggio: il sito si apre proprio su quel tavolo.
- Vai a dormire o in vacanza: /pause. Quando torni: /resume.
- Telegram funziona anche sul computer: web.telegram.org, stesso numero di telefono.
- Vuoi la foto del bot? Scrivi /setuserpic a BotFather, scegli il bot e mandagli il logo.

## Quando qualcosa non va

**«Telegram non riconosce questo token»**
È stato copiato a metà o con uno spazio. Da BotFather manda /mybots, scegli il bot, API Token, copialo di nuovo e salvalo in Supabase con lo stesso nome.

**Premo AVVIA e non succede niente**
Entra nella chat con il pulsante «Collega Telegram» del sito, non dalla ricerca. Il link dura 15 minuti: se sono passati, premi di nuovo il pulsante.

**Il bot risponde, ma gli avvisi non arrivano**
Manda /resume. Poi controlla in Admin › Notifiche che sia spuntato quello che vuoi sapere e che «Manda gli avvisi del team su Telegram» sia acceso.

**Arrivano, ma il telefono non suona**
Nella chat con il bot tocca il nome in alto e accendi le notifiche. Controlla anche le notifiche dell'app Telegram nelle impostazioni del telefono.

**Il token è finito in giro**
Da BotFather manda /revoke e scegli il bot: il token vecchio smette di funzionare. Salva quello nuovo in Supabase con lo stesso nome e premi di nuovo «Prepara il bot». Chi era collegato resta collegato.

**Uno sconosciuto ha scritto al bot**
Riceve una risposta gentile e nient'altro: del sito non viene a sapere niente.

**Che cosa sa di noi Telegram?**
È un'altra azienda. Di base vede solo «Qualcuno aspetta al tavolo», i numeri che chiedi e l'indirizzo della pagina. Nomi e domande delle clienti ci arrivano solo se lo accendi tu; in quel caso aggiungi Telegram all'informativa sulla privacy (Admin › Legale e cookie).

**E WhatsApp?**
Non ancora. Lì i messaggi automatici chiedono un account aziendale verificato da Meta, un numero dedicato e modelli approvati, e ognuno costa. Telegram è gratis.

## Per chi sviluppa
Vedi [../TELEGRAM.md](../TELEGRAM.md).
