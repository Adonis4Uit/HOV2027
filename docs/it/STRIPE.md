# Stripe — pagamenti online, passo per passo

> Inglese: [../STRIPE.md](../STRIPE.md) · Quadro generale: [PAGAMENTI-E-SPEDIZIONI.md](PAGAMENTI-E-SPEDIZIONI.md) ·
> Pacchi: [SPEDIZIONI.md](SPEDIZIONI.md)

Prezzi e passaggi controllati sulle pagine di Stripe il 25 dicembre 2026. **Nel sito Stripe non è ancora collegato**:
questa guida serve a preparare account e chiavi (sezioni 1–4) e dice che cosa va costruito (sezione 5).

## In breve

- La cliente preme «Paga online» e finisce sulla pagina di pagamento di Stripe: carta, Apple Pay, Google Pay, BLIK,
  Przelewy24. Noi non vediamo mai il numero della carta.
- Nessun canone. Si paga solo quando si incassa.
- Si prova tutto con soldi finti, **anche senza partita IVA**. Per incassare davvero serve l'attività registrata.
- Le chiavi vanno nei segreti di Supabase. Mai in chat, mai nella repository, mai in una e-mail.

## Quanto costa

| Metodo | Commissione | Su un capo da 149 zł |
| --- | --- | --- |
| Carta europea normale, Apple Pay, Google Pay | 1,5% + 1 zł | 3,24 zł |
| Carta europea «premium» | 1,9% + 1 zł | 3,83 zł |
| BLIK | 1,6% + 1 zł | 3,38 zł |
| Przelewy24 (bonifico veloce) | 1,9% + 1 zł | 3,83 zł |
| Carta inglese | 2,5% + 1 zł | 4,73 zł |
| Carta del resto del mondo | 3,25% + 1 zł | 5,84 zł |
| Bonifico normale (quello di oggi) | niente | 0 zł |

Altri costi:
- **Cambio di valuta: +2%.** Succede se incassi euro e il conto è in złoty. Si evita aggiungendo a Stripe anche un conto in euro.
- **Rimborso:** gratuito, ma la commissione del pagamento non torna indietro.
- **Contestazione** (la cliente chiede i soldi alla sua banca): 90 zł.

---

## 1. L'account

**Che cosa serve per incassare davvero:** attività registrata (basta la ditta individuale), NIP, indirizzo, documento
di chi la rappresenta, conto bancario intestato all'attività. Il contratto di Stripe per la Polonia ammette solo
attività, ditte individuali e organizzazioni non profit. Alcuni siti scrivono che basta essere un privato: prima di
contarci, chiedi all'assistenza di Stripe.

**Hai già Stripe per un altro sito?** Con lo stesso accesso si possono avere più account. Per House of Venus
conviene crearne uno suo: nome sull'estratto conto, logo e soldi restano separati.

1. Vai su `dashboard.stripe.com` e registrati, oppure entra e dal menu degli account in alto a sinistra creane uno nuovo.
2. Paese: **Polonia**. Non si cambia più dopo.
3. Accendi la verifica in due passaggi: **Dati personali › Aggiungi metodo di autenticazione**. Meglio una passkey o
   un'app di autenticazione che gli SMS.
4. Puoi fermarti qui e passare alle prove. La verifica dell'attività si fa quando sei pronto ad aprire.

**Quando arriva il momento della verifica**, Stripe guarda anche il sito. Prepara: regolamento, privacy, resi, contatti
con NIP e telefono, prezzi veri. Togli i capi di prova e l'avviso «negozio in prova».

## 2. L'ambiente di prova (sandbox)

Una sandbox è una copia vuota di Stripe: stessi pulsanti, soldi finti.

1. In alto a sinistra, menu degli account › **Sandbox** › crea, nome «HOV prova».
2. Entraci. Da qui in poi tutto quello che fai resta lì dentro.
3. **Impostazioni › Metodi di pagamento**: accendi Carte, Apple Pay, Google Pay, **BLIK** e **Przelewy24**.

BLIK funziona solo in złoty. Se la cliente paga in euro vede carte, Apple Pay, Google Pay e Przelewy24.

## 3. Le chiavi: dove si prendono e dove si mettono

Sono due per la prova e due per il vero.

| Chiave | Inizia con | A che cosa serve | Nome da usare in Supabase |
| --- | --- | --- | --- |
| Chiave privata di prova | `sk_test_` o `rk_test_` | creare i pagamenti finti | `STRIPE_TEST_KEY` |
| Segreto del webhook di prova | `whsec_` | essere sicuri che l'avviso arrivi da Stripe | `STRIPE_TEST_WEBHOOK` |
| Chiave privata vera | `rk_live_` (consigliata) o `sk_live_` | creare i pagamenti veri | `STRIPE_LIVE_KEY` |
| Segreto del webhook vero | `whsec_` (diverso dal primo) | come sopra | `STRIPE_LIVE_WEBHOOK` |

La chiave pubblicabile (`pk_…`) a noi non serve: la pagina di pagamento è quella di Stripe.

### 3.1 La chiave privata

1. Pagina **Chiavi API** (`dashboard.stripe.com/apikeys`). Controlla in alto di essere nella sandbox.
2. Nella sandbox `sk_test_…` c'è già e si può rivedere quando vuoi. Copiala.
3. Per quella vera: esci dalla sandbox › **Crea chiave privata** › «creare la tua integrazione» › autorizzazioni
   personalizzate: **Checkout Sessions: scrittura**, **PaymentIntents: lettura**, **Charges: lettura**,
   **Refunds: scrittura** (serve solo per rimborsare dal nostro pannello). Tutto il resto «Nessuna».
4. **La chiave vera si vede una volta sola.** Copiala subito in Supabase. Se la perdi se ne crea un'altra.

### 3.2 Il webhook (l'avviso «ha pagato»)

Da fare quando la funzione `hov-pay` è pubblicata. L'indirizzo sarà
`https://kwtphyuywrnlxulanqsd.supabase.co/functions/v1/hov-pay/webhook`.

1. **Workbench › Webhook › Crea una destinazione di eventi**.
2. «Il tuo account».
3. Formato **Saliente** (in inglese *snapshot*), non «leggero»: a noi serve il numero dell'ordine dentro l'avviso.
4. Eventi, solo questi cinque:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.async_payment_failed`
   - `checkout.session.expired`
   - `charge.refunded`
5. Tipo: **Endpoint webhook** › incolla l'indirizzo › salva.
6. **Rivela segreto** › copia `whsec_…`.

Va fatto due volte: nella sandbox e nell'account vero. I due segreti sono diversi.

### 3.3 Metterle in Supabase

1. `supabase.com/dashboard` › progetto di House of Venus › **Edge Functions › Secrets**.
2. «Add new secret»: nome della tabella qui sopra, valore incollato, salva.
3. Chiudi la pagina di Stripe. Non serve tenere copie in giro.

Se una chiave finisce per sbaglio in una chat o in uno screenshot: Chiavi API › menu della chiave › **Ruota chiave** ›
«Ora», poi metti quella nuova in Supabase.

## 4. Le prove

| Che cosa provi | Come | Che cosa deve succedere |
| --- | --- | --- |
| Carta che va | `4242 4242 4242 4242`, data futura, CVC a caso | ordine «Pagato», e-mail, notifica |
| Carta rifiutata | `4000 0000 0000 0002` | resta sulla pagina di pagamento, ordine «In attesa» |
| Carta con conferma della banca | `4000 0025 2000 3155` | appare la conferma, poi «Pagato» |
| BLIK | sei cifre qualsiasi, per esempio `123456` | «Pagato» |
| Przelewy24 | premi Paga, si apre una pagina di prova: autorizza o rifiuta | «Pagato» oppure «In attesa» |
| Rimborso | Dashboard › pagamento › Rimborsa | ordine «Rimborsato» |
| Pagina chiusa a metà | chiudi la scheda | il capo si libera quando scade il tempo |

Le carte vere non si usano per provare, né qui né nell'account vero: il contratto di Stripe lo vieta. Per questo le prove
si fanno tutte nella sandbox.

## 5. Che cosa va costruito nel sito

Da fare dopo il tuo sì.

1. **Database** (te lo chiedo in chat): tre colonne in `orders` (`payment_ref`, `payment_method`, `paid_at`) e un elenco
   degli avvisi già ricevuti, perché Stripe può mandare lo stesso avviso due volte.
2. **Funzione `hov-pay`**:
   - `/checkout`: legge l'ordine **dal database** (mai il prezzo dal telefono della cliente), crea la pagina di
     pagamento nella moneta dell'ordine e le dà il tempo della prenotazione del capo;
   - `/webhook`: controlla la firma, poi cambia lo stato. E-mail, campanella, account e HOV APP seguono da soli.
3. **Cassa**: «Paga online» accanto a «Bonifico», nelle tre lingue. Vale anche per letture, report e crediti della HOV APP.
4. **Admin › Impostazioni › Pagamenti**: interruttore **Spento / Prova / Vero**. In prova si vede una riga «pagamento di
   prova» e pagano solo gli account di prova. Pulsante «Prova il collegamento».
5. **Ordine nel pannello**: come ha pagato, collegamento al pagamento su Stripe, «Rimborsa».
6. Pagine legali e tabella dei cookie: Stripe va aggiunto alla privacy.

Lavoro mio: circa una sessione, prove comprese.

## 6. Andare in vero

1. Attività verificata in Stripe, conto bancario aggiunto (anche uno in euro se vendi in euro).
2. **Nome sull'estratto conto**: `HOUSE OF VENUS` (da 5 a 22 caratteri). Se la cliente non lo riconosce, contesta.
3. BLIK e Przelewy24 accesi anche nell'account vero: le impostazioni della sandbox non passano da sole.
4. Chiave vera e webhook vero creati, i due segreti in Supabase.
5. Notifiche via e-mail di Stripe accese almeno per pagamenti riusciti e contestazioni.
6. Interruttore su **Vero**. Il primo ordine deve essere un acquisto reale, per esempio un'amica che compra davvero un
   capo: seguilo passo per passo in ordine, e-mail e Stripe.
7. Accrediti: di solito ogni giorno, quando i soldi sono disponibili. Il primo può metterci qualche giorno in più.

## 7. Se qualcosa non va

| Problema | Perché | Rimedio |
| --- | --- | --- |
| Ha pagato ma l'ordine è «In attesa» | l'avviso non è arrivato | Workbench › Webhook › Eventi: guarda l'errore e premi «Invia di nuovo» (fino a 15 giorni) |
| Avviso con errore 400 | segreto sbagliato, spesso quello di prova nel vero | ricopia `whsec_…` del punto giusto |
| Avviso con errore 401 | la funzione chiede l'accesso di Supabase | la funzione va pubblicata con `verify_jwt` spento |
| BLIK non compare | ordine in euro, oppure metodo spento | BLIK è solo in złoty; controlla Metodi di pagamento |
| «Invalid API key» | chiave di prova e vera scambiate | `sk_test_`/`rk_test_` nella prova, `rk_live_` nel vero |
| Contestazione | la cliente ha chiesto i soldi alla banca | rispondi in Stripe con tracking, foto e messaggi. Per BLIK non c'è ricorso: meglio rimborsare prima |

## 8. Alternative polacche

**Przelewy24, PayU, Tpay** direttamente: chiedono anche loro l'attività registrata, hanno contratto e verifica propri e
coprono peggio le carte straniere. Hanno senso solo se le vendite sono quasi tutte in Polonia e ti offrono una
commissione più bassa. Si attaccherebbero nello stesso punto del sito.

---

Fonti: stripe.com/en-pl/pricing e /pricing/local-payment-methods, docs.stripe.com (keys, sandboxes, webhooks,
payments/blik, payments/p24, testing, get-started/account/checklist). Fatture, scontrini e regime IVA dei capi usati:
da chiedere alla commercialista prima di aprire.
