# Pagamenti e spedizioni — come attivarli

Versione inglese: [../PAYMENTS-AND-SHIPPING.md](../PAYMENTS-AND-SHIPPING.md).

Scritta il 16 dicembre 2026. Questa guida spiega come si muovono soldi e pacchi quando lo shop va online davvero:
cosa funziona già oggi, quali servizi collegare, dove va ogni chiave e come un ordine pagato o spedito arriva al
database, alle e-mail del cliente, alla pagina dell'account, alla HOV APP e al pannello admin.

Regola per tutte le chiavi di questa guida: **le chiavi segrete non vanno mai nel codice né nella repository**.
Vanno in Hostinger (hPanel › Siti web › houseofvenus.pl › Node.js › Variabili d'ambiente) oppure in Supabase
(Edge Functions › Secrets). Nel codice c'è solo la chiave pubblica di Supabase.

---

## 1. Cosa funziona già (senza nessun servizio esterno)

| Passo | Dove sta |
| --- | --- |
| Ordine fatto → `orders.status = pending`, capi riservati | RPC `place_order` (shop), `order_reading_v2` (letture), `app_order` (crediti/premium della HOV APP) |
| Il cliente paga con **bonifico** o **BLIK al telefono** | Dati in Admin › Settings › Payment (`settings.payment`: IBAN, intestatario, telefono BLIK, nota) |
| L'admin segna l'ordine pagato / spedito / consegnato / annullato / rimborsato, aggiunge il tracking e note private | Admin › Orders › ordine › `OrderControls` (`setOrderStatus`, `saveOrderNotes`) |
| Una e-mail per ogni stato (`order_reserved`, `order_paid`, `order_shipped`, `order_delivered`, `order_cancelled`) | Edge function `hov-mail`, trigger sulla tabella `orders`; «Invia di nuovo l'e-mail» nella pagina dell'ordine |
| Una notifica nella campanella per ogni stato | trigger `notify_order` → `notifications` |
| Il cliente vede l'ordine, la linea del tempo (fatto → pagato → spedito → consegnato), il link per seguire il pacco e una **legenda degli stati** | `/account/orders` (`OrderTimeline`, legenda aggiunta il 16/12/2026) |
| Gli account di prova pagano con soldi finti, passo dopo passo | `testers`, `test_wallets`, RPC `test_pay`, `test_pay_app`; vedi HANDOFF «Test purchases» |

Quindi lo shop può vendere **già oggi** con la conferma a mano: il cliente fa il bonifico, tu vedi i soldi in banca e
metti «Pagato». Tutto quello che segue rende automatiche la conferma e le etichette.

---

## 2. Pagamenti online

### 2.1 Consigliato: Stripe (carte, BLIK, Przelewy24, Apple Pay, Google Pay)

Un solo collegamento copre quasi tutti i clienti polacchi ed europei.

* **Carta, Apple Pay, Google Pay**: PLN ed EUR.
* **BLIK**: solo PLN, Checkout in modalità `payment` (non abbonamenti). Il cliente scrive il codice di 6 cifre.
* **Przelewy24 (P24)**: PLN ed EUR, solo modalità `payment`. Copre i bonifici veloci delle banche polacche
  («pay-by-link»).
* Ogni metodo si accende nel pannello di Stripe › Settings › Payment methods. Nel codice non si sceglie niente:
  Checkout mostra i metodi accesi e ammessi per quella valuta.

**Come si prepara**

1. Crea l'account Stripe dell'attività (verifica con i dati dell'azienda e il conto per gli accrediti).
2. Developers › API keys: copia la **chiave segreta** (`sk_live_…`) e poi quella di prova (`sk_test_…`).
3. Developers › Webhooks › Add endpoint: `https://<PROGETTO-SUPABASE>.supabase.co/functions/v1/hov-pay` con gli
   eventi `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`.
   Copia il **signing secret** (`whsec_…`).
4. Supabase › Edge Functions › Secrets: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.

**Cosa va costruito (una edge function + un pulsante)**

* Edge function `hov-pay`:
  * `POST /checkout {order_id}` (chiamata dal sito con la sessione dell'utente): legge l'ordine, crea una Checkout
    Session con la `currency` dell'ordine, il `total` (in grosze/centesimi), `metadata.order_id`, `success_url =
    /account/orders?paid=<numero>`, `cancel_url = /checkout?retry=<numero>`, `customer_email`. Restituisce l'indirizzo.
  * `POST /webhook`: controlla l'intestazione `Stripe-Signature` con `STRIPE_WEBHOOK_SECRET` (mai fidarsi di una
    chiamata non firmata), poi:
    * `completed` con `payment_status = paid` oppure `async_payment_succeeded` → `orders.status = 'paid'`, e salva
      l'id del PaymentIntent (nuova colonna `payment_ref`, migrazione che aggiunge soltanto).
    * `async_payment_failed` / `expired` → resta `pending` (la prenotazione tiene il suo timer) oppure `cancelled`.
    * `charge.refunded` → `refunded`.
  * La stessa funzione serve anche `app_orders` (crediti/premium della HOV APP) e `readings`: `metadata.kind` dice
    quale tabella.
* Pagina di checkout: accanto a «Bonifico / BLIK al telefono» aggiungere **«Paga online»** → chiama `/checkout` →
  porta alla pagina di Stripe.
* Il webhook cambia solo lo stato: e-mail, notifiche nella campanella e pagina dell'account seguono già
  `orders.status` (sezione 1).

**Prova prima di andare online**: chiavi di prova + carte di prova di Stripe (`4242 4242 4242 4242`), codice BLIK di
prova `000000`, banche di prova di P24. La Stripe CLI (`stripe listen --forward-to …`) rimanda i webhook.

### 2.2 Alternative (se non si vuole Stripe)

| Servizio | Note |
| --- | --- |
| **Przelewy24 diretto** | API REST: `POST /api/v1/transaction/register` (sessionId = numero dell'ordine, importo in grosze, `urlReturn`, `urlStatus`) → token → si porta il cliente al gateway. P24 chiama `urlStatus` con il risultato: controlla la firma, poi `PUT /api/v1/transaction/verify` — **il pagamento conta solo dopo la verify**. Sandbox: `sandbox.przelewy24.pl`. Chiavi: merchant id, chiave CRC, chiave API (report). |
| **PayU** | REST + OAuth (client id/secret), notifiche a un `notifyUrl` con firma nell'intestazione; BLIK, carte, pay-by-link. |
| **Tpay** | Simile a P24, molto usato dai piccoli negozi, BLIK compreso. |

Ognuno si attacca nello stesso punto: una edge function che riceve la notifica del servizio, la verifica e cambia
`orders.status`.

### 2.3 Cosa resta a mano

* Bonifico senza servizio esterno: confermi tu dall'Admin.
* Rimborsi: i rimborsi fatti dal pannello di Stripe mandano `charge.refunded` → `refunded`. Con il bonifico rimborsi
  dalla banca e metti «Rimborsato» nell'Admin.

---

## 3. Spedizioni

Oggi lo shop ha tre metodi (`shipping_method`): `pl` (corriere in Polonia), `eu` (UE), `pickup` (ritiro). I prezzi
sono in Admin › Settings › Shipping (`settings.shipping`: pl, eu, gratis sopra). Il numero di tracking si scrive a
mano. L'obiettivo: creare l'etichetta dall'ordine, avere il tracking in automatico, seguire il pacco.

### 3.1 Consigliato: Furgonetka.pl (una API, tanti corrieri)

* Un account e una API per **InPost (Paczkomaty e corriere), DPD, DHL, UPS, GLS, FedEx, Poczta Polska, Orlen
  Paczka**. Confronti i prezzi, crei le etichette, prenoti il ritiro, vedi il tracking.
* API REST, **OAuth2** (password grant, client credentials o authorization code). Sandbox:
  `https://api.sandbox.furgonetka.pl` (account di prova separato). Documentazione e accesso: furgonetka.pl ›
  Integrazioni, assistenza tecnica `tech@furgonetka.pl`.
* Ha anche plugin pronti per varie piattaforme, ma noi usiamo l'API.

**Come si prepara**

1. Crea l'account business di Furgonetka, aggiungi l'indirizzo del mittente e il pagamento (prepagato o fattura).
2. Chiedi l'accesso all'API (client id / secret), prima nella sandbox.
3. Variabili di Hostinger (o segreti di Supabase): `FURGONETKA_CLIENT_ID`, `FURGONETKA_CLIENT_SECRET`,
   `FURGONETKA_USER`, `FURGONETKA_PASSWORD`, `FURGONETKA_API=https://api.sandbox.furgonetka.pl` (poi l'indirizzo vero).

**Cosa va costruito**

* Admin › Orders › ordine: pulsante **«Crea etichetta»** (azione del server, solo admin):
  1. token (tenuto finché non scade),
  2. prezzo/controllo del pacco (peso e misure dal prodotto; misura predefinita per categoria),
  3. creazione del pacco con il destinatario da `shipping_address` (per un Paczkomat: il codice del locker scelto al
     checkout, vedi 3.2), servizio scelto nell'Admin (predefinito per metodo),
  4. salva il **numero di tracking** in `orders.tracking` e il link del PDF dell'etichetta (nuova colonna
     `label_url`, che aggiunge soltanto), mette `shipped` → l'e-mail `order_shipped` con il link per seguire il pacco
     parte da sola.
* Tracking: un lavoro ogni giorno (cron di Supabase o la funzione `hov-admin` che esiste già) chiede lo stato delle
  spedizioni aperte e mette `delivered` quando il corriere lo dice → e-mail `order_delivered`.

### 3.2 InPost diretto (ShipX)

Se quasi tutti i pacchi vanno con InPost, l'API diretta costa meno e ha la scelta del locker migliore.

* Token: **Manager Paczek › Moje konto › API** (id dell'organizzazione + token). Sandbox:
  `https://sandbox-api-shipx-pl.easypack24.net` (nella sandbox il tracking è spento), vera:
  `https://api-shipx-pl.easypack24.net`.
* Creazione: `POST /v1/organizations/{ID}/shipments` (usa la modalità semplificata). È **asincrona**: la prima
  risposta ha stato `created` e ancora nessun numero di tracking; leggi `GET /v1/shipments/{id}` (o aspetta il
  webhook) finché non c'è.
* Etichetta: `GET /v1/shipments/{id}/label?format=pdf`.
* Tracking: `GET /v1/tracking/{numero}` (non serve autorizzazione). I webhook per i cambi di stato si impostano nel
  Manager.
* Locker: API dei punti `https://api.inpost.pl/v1/points` e il **Geowidget** (la mappa di InPost) al checkout: il
  cliente sceglie il Paczkomat e noi salviamo il suo codice in `shipping_address.locker`.
* Le spedizioni create a mano su manager.paczkomaty.pl **non** si vedono dall'API.

### 3.3 Altre possibilità

| Servizio | Perché |
| --- | --- |
| **Apaczka** (apaczka.pl) | Intermediario come Furgonetka. API v2: `app_id` + `app_secret` (pannello › Ustawienia › API), ogni richiesta firmata e valida 15 minuti. Sandbox `panel-sandbox.apaczka.pl`. |
| **Bliskapaczka / Sendit** | Intermediario con circa 33.000 punti e 9 corrieri; API REST, accesso scrivendo a wsparcie@sendit.pl. |
| **Sendcloud** | Forte per le spedizioni in UE (tanti paesi, portale dei resi), InPost PL con il tuo contratto nei piani a pagamento, webhook «stato del pacco cambiato». |
| **Packeta (Zásilkovna)** | Punti di ritiro economici in CZ/SK/HU/RO e UE. |
| **API dirette dei corrieri** (DPD, DHL, GLS, Poczta Polska) | Solo con un contratto e abbastanza volume; più lavoro, una API per ciascuno. |

Strada consigliata: **iniziare con Furgonetka** (un collegamento, tutti i corrieri, sandbox), aggiungere il Geowidget
di InPost al checkout per i locker. Passare a InPost diretto più avanti solo se i volumi lo rendono conveniente.

---

## 4. Vita di un ordine (come è fatto + cosa aggiungono i servizi)

```
fatto ──► pending ──(webhook del pagamento o Admin)──► paid ──(etichetta creata)──► shipped ──(tracking)──► delivered
             │                                           │
             └──(timer / cliente / Admin)──► cancelled        └──(rimborso)──► refunded
```

A ogni freccia il database cambia `orders.status`; da lì, senza codice in più:

* **E-mail** al cliente (hov-mail; testi modificabili in Admin › E-mails).
* **Notifica nella campanella** (notify_order).
* **Account › Ordini**: linea del tempo, link per seguire il pacco, legenda degli stati.
* **HOV APP**: ordini e acquisti leggono le stesse tabelle (app_orders per crediti/premium).
* **Admin**: l'elenco degli ordini si filtra per stato; la pagina dell'ordine mostra storia, note, tracking, invio di
  nuovo dell'e-mail.

Possibili aggiunte (tutte che aggiungono soltanto):

* Stato `preparing` (in preparazione) tra pagato e spedito (serve un tipo di e-mail, una riga di legenda e il passo
  nella linea del tempo).
* Colonne `payment_ref`, `label_url`, `carrier`, `shipment_id` su `orders`.
* Resi: pulsante «Chiedi un reso» nell'account (14 giorni) → tabella `returns` → Admin.
* Avviso al proprietario per ogni ordine pagato (Telegram o e-mail a HOV@HOUSEOFVENUS.PL).

---

## 5. Lista di controllo per andare online

1. Dati dell'azienda, regolamento (Regulamin), informativa privacy e politica dei resi pubblicati e collegati al
   checkout.
2. Chiavi vere di Stripe (o P24) nei segreti, webhook attivo, un pagamento vero da 1 PLN provato e rimborsato.
3. Chiavi vere di Furgonetka (o InPost), indirizzo del mittente, una etichetta vera creata e annullata.
4. Prezzi: base in PLN, EUR dal cambio NBP (Admin), prezzi di spedizione e soglia della spedizione gratis controllati.
5. E-mail inviate dal dominio verificato (Resend); controllale in Admin › E-mails › Log.
6. Gli account di prova continuano a funzionare con i soldi finti (non toccano mai Stripe né il corriere).
7. Spegni eventuali avvisi di «modalità prova», fai un ordine vero dall'inizio alla fine da un telefono.
