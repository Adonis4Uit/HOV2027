# Spedizioni da Varsavia — quale servizio, come si collega

> Inglese: [../SHIPPING.md](../SHIPPING.md) · Quadro generale: [PAGAMENTI-E-SPEDIZIONI.md](PAGAMENTI-E-SPEDIZIONI.md) ·
> Pagamenti: [STRIPE.md](STRIPE.md)

Prezzi e passaggi controllati sui siti dei servizi il 25 dicembre 2026. **Nel sito nessun corriere è ancora collegato**:
oggi il numero del pacco si scrive a mano.

## La risposta breve

**Furgonetka, ma collegata nel modo semplice.**

I dieci giorni di spirit-candle venivano dal modo completo (REST con OAuth): chiavi che scadono e cambiano a ogni
rinnovo, ordini che si confermano in differita. Furgonetka ha anche un'integrazione che si chiama **«Własne»**
(«propria»), dove il giro è al contrario: **è Furgonetka che viene a leggere gli ordini dal nostro sito**. Noi prepariamo
due indirizzi protetti da una parola segreta, e basta.

| | Własne (consigliata) | REST + OAuth (come spirit-candle) |
| --- | --- | --- |
| Chi chiama chi | Furgonetka legge da noi | noi chiamiamo Furgonetka |
| Chiavi | una parola segreta, non scade | Client ID, Client Secret, token che cambiano |
| Dove fai l'etichetta | pannello di Furgonetka, dati già compilati | dentro il nostro pannello |
| Numero del pacco | torna da solo nell'ordine | torna da solo nell'ordine |
| E-mail «spedito» alla cliente | parte da sola | parte da sola |
| Lavoro mio | 1–2 sessioni | diverse sessioni, più manutenzione |

**Secondo passo, se un giorno vuoi fare l'etichetta senza uscire dal nostro pannello:** Apaczka (sezione 4). Ha una
chiave fissa e risponde subito.

## 1. Il confronto

Pacchetto InPost da locker a locker, taglia A (8 × 38 × 64 cm: un vestito o una camicia).

| Servizio | Prezzo lordo | Collegamento | Per noi |
| --- | --- | --- | --- |
| **Furgonetka** | 15,83 zł | semplice (Własne) o completo (REST) | **prima scelta** |
| **Apaczka** | circa 15,20 zł, da confermare nel pannello | chiave fissa, etichetta subito | **seconda scelta** |
| Sendit | 16,26 zł | accesso da chiedere per e-mail | no |
| InPost, app Szybkie Nadania | 16,49 zł | nessuno, si fa a mano | riserva per i primi pacchi |
| tania-paczka.pl | 17,00 zł | plugin per altri negozi | no |
| InPost con contratto (ShipX) | 20,22 zł | token fisso | no: più caro degli intermediari |

Il prezzo di Apaczka è un calcolo: 10,96 zł netti di listino, più carburante e IVA. Senza contratto gli intermediari
costano meno di InPost stessa, perché comprano all'ingrosso.

### Altri prezzi di Furgonetka

| Servizio | Lordo |
| --- | --- |
| InPost locker → locker, taglia B (19 × 38 × 64 cm: cappotto leggero, borsa) | 16,94 zł |
| InPost locker → locker, taglia C (41 × 38 × 64 cm: cappotto pesante, stivali) | 19,44 zł |
| InPost corriere → casa, fino a 5 kg | 19,31 zł |
| InPost locker → casa, taglia A | 17,70 zł |
| DHL punto → locker, fino a 3 kg | 19,43 zł |
| DHL corriere → casa, fino a 3 kg | 25,55 zł |
| Ritiro a domicilio InPost | 1,83 zł da 1 a 4 pacchi, gratis da 5 |
| Senza stampare l'etichetta (InPost) | +1,88 zł |
| Assicurazione InPost fino a 5.000 zł | 1,85 zł |

Conto gratuito, prepagato, una fattura al mese. Listino più basso da 40 pacchi al mese.

**I nostri prezzi alla cliente** (Admin › Impostazioni › Spedizioni) sono 25 zł in Polonia, 60 zł in Europa, gratis
sopra 1.500 zł. In Polonia 25 zł coprono anche busta e nastro. **Per l'Europa 60 zł possono non bastare**: nel
preventivo d'esempio di Furgonetka i corrieri partivano da 59,40 zł. Prima di aprire fai un preventivo per Italia e
Germania.

### Consegna in giornata a Varsavia

- **Furgonetka «przesyłka ekspresowa»**: entro 120 minuti, anche nel fine settimana, fino a 25 kg, distanze di circa
  8 km. Nessuna etichetta: si scrive un numero sul pacco.
- **Apaczka** ha «Wawa Kurier», corriere solo per Varsavia.

Per noi: una voce «Varsavia, in giornata» alla cassa, da accendere e spegnere nel pannello. Il corriere lo prenoti tu
dal pannello del servizio, senza altro codice. Il ritiro di persona esiste già.

---

## 2. Furgonetka, il modo semplice («Własne»)

### 2.1 L'account

1. `furgonetka.pl` › Załóż konto. Si può entrare anche con Google.
2. Se l'azienda è la stessa di spirit-candle, usa lo stesso account e aggiungi una seconda integrazione. Se è un'altra
   attività, account separato: la fattura va al NIP dell'account.
3. Dati del mittente: nome, indirizzo a Varsavia, telefono, e-mail. Sono quelli stampati sull'etichetta.
4. Ricarica il saldo (prepagato) solo quando sei pronto a spedire davvero.

Funziona anche senza attività registrata, da privato.

### 2.2 Che cosa preparo io

Una funzione `hov-ship` con due indirizzi:

| Chi chiama | Indirizzo | Che cosa fa |
| --- | --- | --- |
| Furgonetka, ogni pochi minuti | `GET …/orders?datetime=…&limit=100` | riceve gli ordini **pagati** cambiati dopo quella data: indirizzo, punto di ritiro, capi, peso, foto |
| Furgonetka, dopo l'etichetta | `POST …/orders/{numero}/tracking_number` | ci dà numero del pacco e corriere |

Al secondo messaggio l'ordine diventa «Spedito» e parte l'e-mail con il link per seguirlo.

### 2.3 Il collegamento, passo per passo

1. Io ti do l'indirizzo della funzione. La parola segreta la crei tu: un gestore di password, 40 caratteri, solo
   lettere e numeri.
2. Supabase › **Edge Functions › Secrets** › nuovo segreto `FURGONETKA_TOKEN` › incolla la parola.
3. Furgonetka: nome dell'account in alto a destra › **Ustawienia** › **Integracje** › **Skonfiguruj integrację** ›
   **Własne** (diretto: `furgonetka.pl/konto/integracje/dodaj/universal`).
4. Compila:
   - *Nazwa wyświetlana*: `House of Venus`
   - *Adres URL*: l'indirizzo che ti ho dato, senza barra finale
   - *Token*: la stessa parola segreta
5. Accendi **«Włącz synchronizację zamówień»** (leggi gli ordini) e **«Wysyłaj informacje o przesyłce»** (rimandaci il
   numero del pacco).
6. Salva. Dopo qualche minuto gli ordini compaiono in **Sprzedaż**.

### 2.4 La giornata tipo

1. Arriva un ordine pagato. Lo trovi in Furgonetka › Sprzedaż, già compilato.
2. Scegli la taglia, conferma, stampi l'etichetta (A4 o A6).
3. Il numero arriva da solo nel nostro ordine, la cliente riceve l'e-mail.
4. Porti il pacco al locker, oppure prenoti il ritiro.

### 2.5 Il punto di ritiro alla cassa

Le clienti possono già salvare un Paczkomat, un ORLEN Paczka, un DPD Pickup o un DHL POP in Account › Indirizzi, e la
cassa lo scrive nell'ordine. Manca la **mappa**: la dà Furgonetka gratis (`furgonetka.pl/api/mapa`).

1. Pagina della mappa › **«Zarządzaj klientami mapy»** › nuovo cliente, dominio `houseofvenus.pl`.
2. Copia la chiave: **si vede una volta sola**. Funziona solo sul nostro dominio, quindi non è segreta come le altre:
   andrà in Admin › Impostazioni › Spedizioni.
3. Io la metto alla cassa dietro il consenso, come tutti i servizi esterni.

### 2.6 Prove

1. **Prova a vuoto:** leggere gli ordini non costa niente. Colleghi, fai un ordine con un account di prova e guardi se
   arriva in Sprzedaż con i dati giusti. Non comprare l'etichetta.
2. **Prova con soldi finti:** Furgonetka ha un pannello di prova separato, `sandbox.furgonetka.pl`, con un suo account.
   Non ho potuto verificare che lì ci sia anche la voce «Własne». Se non c'è si passa al punto 3.
3. **Prova vera:** un pacco taglia A a te stesso, 15,83 zł. Controlla etichetta, numero nell'ordine, e-mail.

### 2.7 Se qualcosa non va

| Problema | Rimedio |
| --- | --- |
| Nessun ordine in Sprzedaż | l'ordine è «Pagato»? Il primo interruttore è acceso? |
| Errore 401 | la parola segreta non è uguale nei due posti: attenzione agli spazi copiati |
| Il numero del pacco non torna | secondo interruttore spento; intanto si scrive a mano nell'ordine |
| Punto di ritiro non riconosciuto | il codice va senza spazi (`WAW01A`); un locker chiuso va cambiato con la cliente |
| Corriere più caro del previsto | misure o peso diversi da quelli dichiarati: arriva un addebito dopo |

## 3. Furgonetka, il modo completo (REST + OAuth)

Solo se vuoi tutto dentro il nostro pannello **e** restare con Furgonetka. Lo conosci da spirit-candle.

- Applicazione: `furgonetka.pl/api/aplikacje-oauth` › dodaj › nome e Redirect URI › **Client ID** e **Client Secret**.
- Vero: `https://api.furgonetka.pl` · prova: `https://api.sandbox.furgonetka.pl`, con account e applicazione a parte.
- Il token dura 30 giorni. Quello per rinnovarlo si usa una volta sola e ogni volta ne arriva uno nuovo: se se ne perde
  uno bisogna autorizzare di nuovo a mano. L'autorizzazione dura al massimo tre mesi.
- La spedizione si crea, si convalida, poi si ordina con un comando di cui bisogna chiedere l'esito.
- Limite: 5.000 chiamate all'ora.

Sono questi due punti (rinnovo e ordine in differita) ad aver preso tanto tempo.

## 4. Apaczka: l'etichetta dentro il nostro pannello

**Quando conviene:** se vuoi premere «Crea etichetta» nell'ordine e stampare subito, senza aprire un altro sito.

**Che cosa serve:** NIP (un account per NIP). Conto gratuito, nessun contratto, prepagato o a fattura. Diciassette
corrieri, compresi InPost, DPD, ORLEN Paczka, Pocztex, DHL, GLS, UPS, FedEx, Packeta e Wawa Kurier.

### 4.1 Le chiavi

1. `apaczka.pl` › registrazione con e-mail e NIP.
2. Pannello › **Ustawienia › API** › crea un'applicazione Web API › **App ID** e **App Secret**.
3. Per le prove la stessa cosa su `panel-sandbox.apaczka.pl`: account e chiavi sono altri.
4. Supabase › Edge Functions › Secrets: `APACZKA_TEST_ID`, `APACZKA_TEST_SECRET`, poi `APACZKA_LIVE_ID`,
   `APACZKA_LIVE_SECRET`.

L'App Secret firma ogni richiesta: chi ce l'ha può creare spedizioni a tuo nome.

### 4.2 Come funzionerebbe

1. Ordine pagato › «Crea etichetta» › corriere e taglia, con il prezzo aggiornato.
2. Risposta immediata: numero del pacco, link per seguirlo, PDF.
3. Apaczka ci avvisa a ogni cambio di stato: «in viaggio», «nel locker», «consegnato» arrivano da soli in account e app.

### 4.3 Da sapere prima di scrivere il codice

- La risposta HTTP è 200 anche quando c'è un errore: conta il campo `status`.
- Un ordine non va mai rimandato alla cieca dopo un tempo scaduto: si rischia il doppio. Prima si guarda l'elenco.
- Le misure si chiamano `dimension1/2/3`. Con un nome sbagliato non dà errore: usa misure sue e il prezzo cambia.
- Prezzi in grosze. Elenco dei corrieri da leggere ogni giorno, mai fisso nel codice.
- Gli avvisi di stato sono firmati: la firma va controllata.
- Nella prova mancano il tracking e qualche corriere: quelli si provano solo con un pacco vero.

Lavoro mio: 2–3 sessioni.

## 5. InPost diretto (ShipX)

Token fisso da **Manager Paczek › Moje konto › API › API ShipX › Generuj**, conto aziendale con i dati completi. Prova:
`sandbox-api-shipx-pl.easypack24.net`. Oggi costa di più (A 20,22 zł). Ha senso solo con un contratto e tanti pacchi al
mese.

## 6. Europa

Per i primi ordini: Furgonetka o Apaczka, corriere o InPost International (Francia, Belgio, Olanda, Lussemburgo, Italia,
Spagna, Portogallo, 3–5 giorni lavorativi). Sendcloud e Packeta si guardano se l'Europa supera qualche decina di pacchi
al mese. Fuori dall'Unione servono i documenti doganali: per ora non lo offrirei.

## 7. Che cosa va costruito nel sito

Da fare dopo il tuo sì.

1. **Database** (te lo chiedo in chat): in `orders` corriere, link per seguire il pacco, data di spedizione. Nei capi
   **peso e taglia del pacco**, che oggi non ci sono, con un valore già pronto per categoria.
2. **Funzione `hov-ship`** con i due indirizzi della sezione 2.2.
3. **Cassa**: «Al punto di ritiro» e «A casa» con prezzi separati, mappa, «Varsavia in giornata» se lo vuoi.
4. **Admin › Impostazioni › Spedizioni**: interruttore Spento / Prova / Vero, prezzi per modo, misure per categoria,
   chiave della mappa, «Prova il collegamento», ultimo passaggio di Furgonetka.
5. **Ordine**: corriere, link, stato. I resi usano le stesse etichette.
6. Privacy: il corriere riceve nome, indirizzo, telefono ed e-mail. Va scritto.

## 8. Lista per aprire

- [ ] Account con i dati del mittente giusti e saldo caricato.
- [ ] Parola segreta uguale nei due posti, due interruttori accesi.
- [ ] Peso e taglia controllati per ogni categoria.
- [ ] Un pacco vero a te stesso, dall'ordine alla consegna.
- [ ] Un reso di prova.
- [ ] Prezzi di spedizione rivisti, soprattutto l'Europa.
- [ ] Buste, nastro, stampante o l'opzione «senza stampare».

---

Fonti: furgonetka.pl (cennik/inpost, cennik, api/universal-integration-example, api/rest, api/oauth, api/mapa,
przesylka-ekspresowa, pomoc 275), api-docs.apaczka.pl, apaczka.pl, inpost.pl. I listini cambiano spesso: il prezzo buono è
quello del pannello nel momento in cui compri l'etichetta.
