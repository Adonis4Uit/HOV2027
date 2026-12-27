# Avvisi su Telegram per il team

Quando qualcuno aspetta al tavolo dal vivo (o arriva un ordine, o qualsiasi altra cosa che hai scelto), un bot ti scrive su Telegram. Un pulsante apre la pagina giusta. È solo per il team: a un estraneo che scrive al bot arriva una risposta gentile e nient'altro.

## Una volta sola: creare il bot (due minuti, dal telefono)
1. In Telegram cerca **@BotFather** (quello con la spunta blu) e scrivi `/newbot`.
2. Nome: `House of Venus · Team`. Indirizzo: uno libero che finisce con `bot`, per esempio `HouseOfVenusTeamBot`.
3. BotFather risponde con un **token**, una riga lunga con i due punti in mezzo. È la password del bot: non incollarlo mai in una chat, in una e-mail o nel pannello del sito.
4. Apri [Supabase › Edge Functions › Secrets](https://supabase.com/dashboard/project/kwtphyuywrnlxulanqsd/functions/secrets). Nome: `TELEGRAM_BOT_TOKEN`. Valore: il token. Premi **Save**.
5. Sul sito: **Admin › Notifiche › Avvisi su Telegram**, premi **Controlla** e poi **Prepara il bot**.

Facoltativo, in BotFather: `/setuserpic` per l'immagine e `/setjoingroups` › Disable, così nessuno può aggiungere il bot a un gruppo.

## Ogni persona del team
Admin › Notifiche, oppure il proprio pannello › Tavolo dal vivo: premi **Collega Telegram**. Si apre Telegram; premi **AVVIA** (Start). La pagina se ne accorge da sola. «Prova adesso» manda un messaggio.

Nella chat: `/waiting` (chi aspetta), `/pause` (pausa), `/resume` (riattiva), `/stop` (scollega).

## Che cosa arriva
- Il tavolo dal vivo: a tutti quelli che possono leggere, tranne chi ha spento «Avvisami quando qualcuno chiede una lettura».
- Ordini, domande, richieste: quello che ogni persona ha spuntato in Admin › Notifiche › Sul tuo telefono. Un elenco solo per il telefono e per Telegram.

## Privacy
Telegram è un'altra azienda. Di base sa solo «Qualcuno aspetta al tavolo dal vivo» e l'indirizzo della pagina. L'interruttore «Scrivi lì anche il nome e la domanda della cliente» è spento; se lo accendi, prima aggiungi Telegram all'informativa sulla privacy (Admin › Legale e cookie).

## Se il token finisce in giro
BotFather › `/revoke` › scegli il bot. Metti il token nuovo nello stesso segreto di Supabase e premi di nuovo **Prepara il bot**. Chi era collegato resta collegato.

## WhatsApp
Non ancora. I messaggi automatici chiedono un account WhatsApp Business verificato da Meta, un numero di telefono usato solo per quello, modelli di messaggio approvati uno per uno e un prezzo per messaggio. Si può aggiungere accanto a Telegram quando quell'account ci sarà.

## Per chi sviluppa
Vedi [../TELEGRAM.md](../TELEGRAM.md).
