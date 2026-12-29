/** Italian translation of the legal documents (the Polish text is binding). */
export const IT: Record<string, { title: string; body: string }> = {
  privacy: {
    title: "Informativa sulla privacy",
    body: `^ Rispettiamo la tua privacy. Qui spieghiamo con parole semplici quali dati raccogliamo, perché, per quanto tempo li conserviamo e quali diritti hai. L'informativa segue il GDPR (Regolamento UE 2016/679).

## 1. Chi è il titolare del trattamento

Il titolare dei tuoi dati personali è **{{company}}**, {{address}}, partita IVA (NIP) {{nip}}{{regon_line}}, che gestisce {{site}} e la HOV APP ("noi", "House of Venus").

Per qualsiasi domanda sui dati scrivi a {{email}}{{phone_line}}. Non abbiamo nominato un responsabile della protezione dei dati perché non siamo obbligati; rispondiamo noi stessi a ogni domanda.

## 2. Quali dati raccogliamo

- **Account**: indirizzo e-mail, password (salvata cifrata: non la conosciamo), nome o nickname, foto del profilo se la aggiungi, lingua e impostazioni.
- **Ordini**: nome e cognome, indirizzo di consegna, telefono, storico degli ordini, dati per la fattura (se la chiedi), stato del pagamento (i dati della carta non li vediamo: li gestisce l'operatore di pagamento).
- **Letture e report**: i dati che ci dai per preparare una lettura astrologica, dei tarocchi, di numerologia o un report IA, per esempio data, ora e luogo di nascita, un nome, una domanda o un tema.
- **Consulenze di stile**: il questionario, le foto dei vestiti e tue, i punti del tuo cielo e della Matrice, le date dell'incontro e i messaggi con la stilista. Le foto stanno in uno spazio privato: le vedi tu e il team che lavora al tuo ordine.
- **Community (Salotto)**: post, commenti, foto, valutazioni e messaggi che pubblichi.
- **Foto dei tuoi vestiti e scanner** (solo se li usi): i colori si leggono sul tuo dispositivo. Quando chiedi di riconoscere il capo o la stagione dei colori, la foto viene inviata una volta al fornitore del modello che legge le immagini e non la conserviamo; nell'armadio resta solo la piccola anteprima che salvi tu.
- **Contatti**: i messaggi che ci mandi e le nostre risposte.
- **Newsletter**: indirizzo e-mail e la registrazione del consenso.
- **Notifiche sul telefono** (solo se le accendi): l'indirizzo tecnico del browser, il nome del dispositivo e gli orari dei tuoi promemoria.
- **Voce e telecamera al tavolo dal vivo** (solo se le accendi): suono e immagini passano direttamente tra i dispositivi delle due persone, cifrati. Non passano dal nostro server, non li registriamo e non li conserviamo; per il collegamento ogni dispositivo conosce l'indirizzo IP dell'altro.
- **Voce che diventa testo** (sottotitoli del tavolo dal vivo e note dettate, solo se li accendi): la trasformazione la fa il servizio vocale del tuo browser, per esempio di Google o Apple, che può ricevere il suono secondo le proprie regole. A noi arriva solo il testo; i sottotitoli non vengono conservati.
- **Dati tecnici**: indirizzo IP e informazioni sul browser nei log del server (sicurezza) e, se sei d'accordo, statistiche anonime delle visite. Dettagli nell'[Informativa cookie](/cookies).

Fornire i dati è facoltativo, ma senza alcuni non possiamo concludere o eseguire il contratto (senza indirizzo non possiamo spedire un pacco).

## 3. Perché e su quale base

- **Account e servizi del sito** (anche HOV APP, Salotto, preferiti, armadio): esecuzione del contratto, art. 6(1)(b) GDPR.
- **Vendita e consegna dei capi, letture, report, pagamenti**: esecuzione del contratto, art. 6(1)(b) GDPR.
- **Fatture, contabilità, reclami e recessi**: obbligo di legge, art. 6(1)(c) GDPR.
- **Sicurezza, prevenzione degli abusi, tutela in giudizio, moderazione del Salotto**: nostro legittimo interesse, art. 6(1)(f) GDPR.
- **Newsletter, statistiche, contenuti esterni (Instagram, TikTok), marketing**: il tuo consenso, art. 6(1)(a) GDPR. Puoi revocarlo in ogni momento; ciò non cambia quanto fatto prima.
- **Risposte ai messaggi**: legittimo interesse (art. 6(1)(f)) o misure precontrattuali (art. 6(1)(b)).

I dati di nascita non sono categorie particolari di dati. Non chiediamo informazioni su salute, opinioni o religione: non scriverle nelle domande delle letture se non vuoi che vengano trattate.

## 4. Intelligenza artificiale

Alcune funzioni (report IA, generatori di testi) usano modelli di intelligenza artificiale. I dati necessari per la risposta (per esempio la data di nascita e la domanda) vengono allora inviati al fornitore del modello, solo per preparare il testo. Non usiamo i tuoi dati per addestrare modelli. I contenuti creati dall'IA sono segnalati. Non prendiamo decisioni basate solo su trattamenti automatizzati che producono effetti giuridici (art. 22 GDPR).

## 5. A chi trasmettiamo i dati

Solo a chi ci aiuta a gestire il sito, con accordi di trattamento dei dati e solo nella misura necessaria:

- fornitore del database e dell'accesso (Supabase), fornitore dell'hosting (Hostinger), invio delle e-mail (Resend);
- servizio di notifiche del tuo browser (Google, Apple, Mozilla o Microsoft), se accendi le notifiche: consegna un messaggio cifrato che non può leggere;
- operatori di pagamento (come Stripe, Przelewy24) e corrieri, quando acquisti e spediamo;
- fornitori di modelli IA, quando usi le funzioni IA;
- Meta (Instagram) e TikTok, solo se acconsenti ai contenuti esterni;
- commercialista, avvocati e autorità pubbliche, quando la legge lo richiede.

Non vendiamo i tuoi dati.

## 6. Trasferimenti fuori dallo Spazio economico europeo

Alcuni fornitori hanno sede o server fuori dal SEE (per esempio negli USA). I dati sono allora protetti da una decisione di adeguatezza della Commissione europea (come l'EU-US Data Privacy Framework) o da clausole contrattuali tipo (art. 46 GDPR). Puoi chiederci una copia delle garanzie.

## 7. Per quanto tempo conserviamo i dati

- account: finché non lo elimini, poi fino a 30 giorni (copie di sicurezza);
- ordini e fatture: 5 anni dalla fine dell'anno in cui è sorto l'obbligo fiscale;
- reclami e recessi: fino alla prescrizione dei diritti;
- letture e report: finché hai l'account o finché non li elimini;
- consulenze di stile, con foto e messaggi: finché hai l'account; le foto puoi toglierle prima di mandare il questionario, dopo scrivici;
- letture approfondite con domande: una copia della lettura e delle domande resta visibile al nostro team per 60 giorni al massimo, per controllare qualità ed errori, poi si cancella da sola;
- newsletter e altri consensi: fino alla revoca;
- notifiche sul telefono: finché non le spegni, o quando il browser non risponde più;
- prova della tua scelta sui cookie: fino a 3 anni;
- log del server: fino a 90 giorni.

## 8. I tuoi diritti

Hai diritto di accesso e a una copia (art. 15), di rettifica (art. 16), di cancellazione (art. 17), di limitazione (art. 18), alla portabilità (art. 20), di opposizione al trattamento basato sul legittimo interesse (art. 21) e di revocare il consenso in ogni momento (art. 7(3)).

Molto puoi farlo da sola nelle impostazioni dell'account (scaricare i dati, eliminare l'account, newsletter). Per il resto scrivi a {{email}}. Rispondiamo entro un mese.

Puoi anche presentare reclamo al **Presidente dell'Ufficio per la protezione dei dati personali (UODO)**, ul. Stawki 2, 00-193 Varsavia, Polonia, [uodo.gov.pl](https://uodo.gov.pl), o all'autorità del tuo paese (in Italia il Garante per la protezione dei dati personali).

## 9. Minori

Il sito non è rivolto a persone sotto i 16 anni. Account e acquisti sono per maggiorenni o con il consenso di un tutore.

## 10. Sicurezza

La connessione è cifrata (HTTPS), le password sono salvate come hash, ai dati accede solo il team autorizzato e i permessi sono assegnati per ruolo.

## 11. Modifiche

Quando cambiamo l'informativa aggiorniamo la data in cima alla pagina e ti avvisiamo dei cambiamenti importanti sul sito o via e-mail.`,
  },

  cookies: {
    title: "Informativa cookie",
    body: `^ I cookie sono piccoli file salvati nel browser. La memoria del browser (localStorage) funziona in modo simile. Usiamo solo quelli necessari e gli altri solo con il tuo consenso (legge polacca sulle comunicazioni elettroniche, art. 399; GDPR).

## Come dai e cambi il consenso

Alla prima visita vedi una scelta: "Accetto tutti", "Rifiuto tutti" o "Scelgo io". Le due risposte sono ugualmente visibili e nulla è selezionato in anticipo. Puoi cambiare la scelta in ogni momento: il pulsante rotondo nell'angolo dello schermo o il link "Impostazioni cookie" nel piè di pagina.

La tua scelta è salvata nel cookie hov_consent per 12 mesi e una prova anonima del consenso (identificativo casuale, versione, scelta, data) è conservata fino a 3 anni. Quando cambia l'elenco dei file, te lo chiediamo di nuovo. Se il browser invia il segnale Global Privacy Control, lo trattiamo come un rifiuto.

## Tipi di file

- **Necessari**: accesso, borsa, lingua, tema, la registrazione della tua scelta. Senza di loro il sito non funziona, quindi non richiedono consenso.
- **Preferenze**: ricordiamo il paese per mostrarti i prezzi nella valuta giusta.
- **Statistiche**: statistiche proprie di House of Venus, senza Google e senza identificativi personali; il server conserva solo i totali giornalieri e, per ogni pagina, il tempo medio di apertura.
- **Contenuti esterni**: post e video di Instagram e TikTok. Si caricano solo dopo il consenso; quei servizi salvano allora i propri file secondo le loro regole.
- **Marketing**: al momento non usiamo file pubblicitari.

## Elenco dei file

{{cookie_table}}

## Cancellare i file nel browser

Puoi anche cancellare o bloccare i file nelle impostazioni del browser (Chrome, Safari, Firefox, Edge). Bloccare i file necessari può impedire l'accesso o la borsa.

## Contatti

Domande: {{email}}. Di più sui dati personali nell'[Informativa sulla privacy](/privacy).`,
  },

  terms: {
    title: "Termini e condizioni",
    body: `^ Questi termini regolano l'uso di {{site}} e della HOV APP e la vendita di capi, letture e contenuti digitali. Sono il regolamento dei servizi elettronici ai sensi della legge polacca del 18 luglio 2002.

## 1. Chi siamo

Il sito è gestito da **{{company}}**, {{address}}, partita IVA (NIP) {{nip}}{{regon_line}}, e-mail {{email}}{{phone_line}} (il "Venditore"). Puoi contattarci via e-mail, con il modulo di contatto e, se indicato, per telefono.

## 2. Definizioni

- **Consumatore**: persona fisica che acquista fuori dalla propria attività. Una ditta individuale che acquista qualcosa che non riguarda la sua professione ha gli stessi diritti (recesso, difetto di conformità).
- **Capi**: abbigliamento e accessori, per lo più **usati (di seconda mano)**, a volte nuovi. Lo stato di ogni capo è descritto nella sua scheda.
- **Letture**: letture personali di astrologia, tarocchi e numerologia preparate da una persona del nostro team.
- **Consulenze di stile e Matrice completa**: il parere di una stilista sul tuo armadio, online, a casa tua o nei negozi, con un lookbook; e il pacchetto digitale con tutti i contenuti della Matrice.
- **Report IA e contenuti digitali**: testi e file PDF preparati automaticamente da modelli di intelligenza artificiale con i dati che fornisci.
- **Account**, **HOV APP**, **Salotto**: l'account gratuito, l'app e lo spazio della community.

## 3. Requisiti tecnici

Serve un dispositivo con un browser aggiornato (Chrome, Safari, Firefox, Edge), JavaScript e cookie necessari attivi, e un indirizzo e-mail. Internet comporta i rischi abituali (per esempio malware): tieni aggiornato il software e usa una password sicura.

## 4. Account e servizi gratuiti

L'account è gratuito e a tempo indeterminato. Puoi eliminarlo in ogni momento nelle impostazioni o scrivendoci: così termina il contratto di servizi elettronici. Sono gratuiti anche la navigazione, la newsletter (con consenso), i preferiti, la ricerca, i calcolatori e parte degli strumenti astrologici. È vietato pubblicare contenuti illeciti o fingersi un'altra persona.

## 5. Fase di prova

Quando una pagina del negozio, delle letture o dei report mostra l'avviso di **fase di prova**, le offerte non sono ancora vendite reali: gli ordini non vengono evasi né addebitati e gli eventuali pagamenti di prova non vengono incassati. Nessun contratto di vendita viene concluso.

## 6. Ordini e conclusione del contratto

1. I prezzi sono in zloty polacchi (PLN) e comprendono le imposte. I prezzi in euro sono convertiti al cambio NBP, salvo un prezzo in euro indicato a parte. Vedi il costo di consegna prima di ordinare.
2. Per un prezzo ridotto indichiamo anche il prezzo più basso dei 30 giorni precedenti la riduzione.
3. Ordini aggiungendo i capi alla borsa e cliccando "Ordino e pago". Confermiamo l'ordine via e-mail: in quel momento il contratto è concluso.
4. La maggior parte dei capi è un pezzo unico. Se un capo è stato venduto nello stesso momento, ti avvisiamo e ti rimborsiamo subito.
5. Ricevi il contratto (termini, conferma dell'ordine) via e-mail e puoi scaricarlo in PDF.

## 7. Pagamento

Paghi online tramite un operatore di pagamento (carta, BLIK, bonifico), in contrassegno se disponibile o con una carta regalo. Il pagamento va fatto entro 3 giorni dall'ordine, altrimenti l'ordine viene annullato.

## 8. Consegna

Spediamo in Polonia e nell'Unione europea. Tempi, modalità e costi sono in [Spedizioni e resi](/shipping). Il capo diventa tuo quando viene consegnato a te o alla persona indicata.

## 9. Letture e report IA

1. Letture e report hanno carattere **di intrattenimento e di riflessione**. Non sono consigli medici, psicologici, legali o finanziari e non sostituiscono un professionista.
2. I report IA e gli altri contenuti segnalati come creati con l'IA sono prodotti automaticamente e possono contenere imprecisioni. Le letture sono preparate da una persona, a volte con l'aiuto di strumenti.
3. Il tempo di preparazione è indicato nell'offerta. La lettura o il report finito sono nel tuo account e in un'e-mail (anche in PDF).
4. Devi avere almeno 16 anni; se ordini una lettura per un'altra persona, assicurati che sia d'accordo a fornire i suoi dati.
5. Una consulenza di stile comincia quando mandi il questionario. Data e luogo si concordano nell'account. Un parere di stile è un consiglio: decidi tu che cosa tenere, vendere o comprare, e i negozi visitati insieme vendono per conto proprio.
6. La Matrice completa è un contenuto digitale: si apre nell'account subito dopo il pagamento, con il tuo consenso.

## 10. Diritto di recesso (14 giorni)

1. Il consumatore può recedere da un contratto a distanza **senza motivo entro 14 giorni**. Per i capi il termine decorre dal giorno in cui li ricevi; per servizi e contenuti digitali dal giorno della conclusione del contratto.
2. Basta inviare la dichiarazione prima della scadenza: il modo più semplice è il pulsante **"Recedi dal contratto qui"** in [Recesso](/withdrawal) o nell'account, oppure un'e-mail a {{email}}, anche con il modulo tipo di quella pagina. Confermiamo subito la ricezione su un supporto durevole (e-mail).
3. Rispedisci il capo entro 14 giorni dal recesso a: {{address}}. Le spese di restituzione sono a tuo carico, salvo diversa indicazione. Rispondi della diminuzione di valore dovuta a un uso diverso da quello necessario per stabilirne la natura (provarlo sì, indossarlo no).
4. Rimborsiamo il pagamento, compresa la consegna più economica offerta, entro 14 giorni dalla ricezione della dichiarazione, con lo stesso metodo di pagamento. Possiamo trattenere il rimborso fino al ricevimento del capo o della prova della spedizione.
5. **Il diritto di recesso non spetta** (art. 38 della legge polacca sui diritti dei consumatori) quando:

- un servizio (come una lettura) è stato interamente eseguito con il tuo consenso espresso, dopo che prima dell'inizio hai riconosciuto che, una volta eseguito, avresti perso il diritto di recesso;
- un contenuto digitale non fornito su supporto (come un report IA) è stato fornito con il tuo consenso espresso prima della scadenza, dopo averti informata della perdita del diritto e dopo la nostra conferma;
- il capo è stato realizzato secondo le tue specifiche (per esempio una modifica su misura).

6. Se chiedi di iniziare un servizio prima dei 14 giorni e poi recedi, paghi quanto eseguito fino al recesso.

## 11. Difetto di conformità (reclami)

1. Rispondiamo della conformità al contratto di capi, servizi e contenuti digitali per **2 anni** dalla consegna.
2. I capi usati hanno segni d'uso che descriviamo nella scheda e nelle foto: lo stato descritto non è un difetto di conformità.
3. In caso di difetto puoi chiedere riparazione o sostituzione (di solito impossibile per i pezzi unici) e, se ciò è impossibile o non funziona, una riduzione del prezzo o il recesso dal contratto, salvo difetti di lieve entità.
4. Invia il reclamo via e-mail a {{email}} o dall'account: descrivi il problema, aggiungi foto e numero d'ordine. **Rispondiamo entro 14 giorni**; senza risposta entro questo termine il reclamo si considera accolto.
5. Per le imprese (salvo il caso del punto 2 delle definizioni) la garanzia legale è esclusa nei limiti di legge.

## 12. Salotto e contenuti degli utenti

1. Sei responsabile dei contenuti che pubblichi. Sono vietati contenuti illeciti, offensivi, lesivi dei diritti altrui (anche immagine e diritto d'autore), spam e pubblicità senza il nostro consenso.
2. Pubblicando ci concedi una licenza gratuita e non esclusiva per mostrare il contenuto sul sito e nell'app per tutto il tempo in cui è pubblicato.
3. **Segnalazione di contenuti (Digital Services Act, DSA)**: chiunque può segnalare un contenuto ritenuto illegale con il pulsante "Segnala" accanto al contenuto o a {{email}}, indicando l'indirizzo del contenuto, i motivi e i propri contatti. Gestiamo le segnalazioni senza indebito ritardo, informiamo chi segnala e l'autore della decisione e dei motivi; la decisione può essere contestata con lo stesso canale.
4. Punto di contatto unico per autorità e utenti: {{email}} (lingue: polacco, inglese, italiano).
5. Per violazioni gravi o ripetute possiamo nascondere contenuti, sospendere o chiudere un account, indicandone il motivo.

## 13. Diritto d'autore

Testi, foto, grafiche, emblemi, carte e software del sito sono protetti. Puoi usarli per uso personale; ogni altro uso richiede il nostro consenso. Le letture e i report acquistati puoi conservarli e condividerli privatamente.

## 14. Risoluzione extragiudiziale delle controversie

Puoi rivolgerti al difensore civico dei consumatori (rzecznik konsumentów), all'Ispettorato provinciale del commercio (WIIH) o alle associazioni dei consumatori. Informazioni: [uokik.gov.pl](https://uokik.gov.pl). La piattaforma europea ODR è stata chiusa il 20 luglio 2025, quindi non indichiamo il link. Invia prima i reclami a noi: {{email}}.

## 15. Disposizioni finali

1. Si applica la legge polacca; ciò non priva il consumatore della tutela delle norme inderogabili del paese in cui vive.
2. Possiamo modificare i termini per motivi importanti (modifiche di legge, nuove funzioni, sicurezza). Avvisiamo almeno 14 giorni prima; gli ordini già fatti seguono i termini precedenti. Se non sei d'accordo puoi eliminare l'account.
3. La versione polacca è vincolante; quelle inglese e italiana sono traduzioni.`,
  },

  withdrawal: {
    title: "Recesso dal contratto",
    body: `^ Hai comprato qualcosa e hai cambiato idea? Come consumatrice hai 14 giorni per recedere dal contratto senza dare motivi. Il pulsante qui sotto è il modo più semplice.

## Come fare

1. Clicca **"Recedi dal contratto qui"**, inserisci il numero d'ordine e i tuoi dati, poi conferma con **"Confermo il recesso dal contratto"**.
2. Ti inviamo subito un'e-mail di conferma della ricezione.
3. Rispedisci il capo entro 14 giorni a: {{address}}. Ti rimborsiamo entro 14 giorni dalla ricezione della dichiarazione (possiamo attendere il pacco o la prova della spedizione).

Puoi anche semplicemente scrivere a {{email}} o usare il modulo tipo qui sotto. Regole ed eccezioni (letture già eseguite, report IA già consegnati) sono nei [Termini](/terms).

## Modulo tipo di recesso

(compilare e restituire il presente modulo solo se si desidera recedere dal contratto)

- Destinatario: {{company}}, {{address}}, {{email}}
- Con la presente io/noi (*) notifichiamo il recesso dal mio/nostro (*) contratto di vendita dei seguenti beni (*) / di prestazione del seguente servizio (*):
- Ordinato il (*) / ricevuto il (*):
- Nome del/dei consumatore(i):
- Indirizzo del/dei consumatore(i):
- Firma del/dei consumatore(i) (solo se il presente modulo è inviato in versione cartacea):
- Data:

(*) Cancellare la dicitura inutile.`,
  },

  shipping: {
    title: "Spedizioni e resi",
    body: `^ Controlliamo, puliamo e imballiamo ogni capo a mano, senza plastica inutile.

## Consegna

- **Polonia**: corriere o armadietto, di solito 1–3 giorni lavorativi dalla spedizione.
- **Unione europea**: corriere, di solito 3–7 giorni lavorativi.
- Spediamo entro 1–3 giorni lavorativi dal pagamento.
- Vedi il costo di consegna nella borsa prima di ordinare; oltre un certo importo la consegna può essere gratuita.
- Ricevi il numero di tracciamento via e-mail e vedi lo stato nell'account.

## Resi

Hai **14 giorni** per recedere dal contratto senza dare motivi. Usa il pulsante in [Recesso](/withdrawal) o scrivi a {{email}}. Rispedisci il capo non indossato, con l'etichetta se c'era, entro 14 giorni a: {{address}}. La spedizione di reso è a tuo carico. Rimborso entro 14 giorni.

## Reclami

Se un capo non corrisponde alla descrizione, scrivici con il numero d'ordine e le foto. Rispondiamo entro 14 giorni. Dettagli nei [Termini](/terms).

## Sicurezza dei prodotti

L'abbigliamento usato è venduto nello stato descritto nella sua scheda. Indichiamo produttore, composizione e manutenzione quando li conosciamo (per esempio dall'etichetta).`,
  },

  accessibility: {
    title: "Dichiarazione di accessibilità",
    body: `^ Vogliamo che tutti possano usare House of Venus, anche le persone con disabilità e chi usa tecnologie assistive.

## Stato

{{site}} è **parzialmente conforme** alle WCAG 2.1 livello AA. Lavoriamo per la piena conformità.

## Cosa funziona già

- navigazione da tastiera e focus visibile;
- testi alternativi delle immagini ed etichette dei pulsanti;
- zoom al 200% senza perdita di contenuti, modalità chiara e scura;
- meno animazioni quando nel sistema attivi "riduci movimento";
- struttura dei titoli e lingue della pagina indicate nel codice.

## Limiti noti

- alcune foto di seconda mano possono avere descrizioni brevi;
- i contenuti esterni (Instagram, TikTok) e alcune animazioni possono non rispettare ogni requisito;
- i PDF dei report sono creati automaticamente e possono avere una struttura semplificata.

## Segnala un problema

Scrivi a {{email}}: descrivi il problema e indica l'indirizzo della pagina. Rispondiamo entro 14 giorni e, se possibile, prepariamo il contenuto in un'altra forma.

Data della dichiarazione: la data in cima alla pagina. La dichiarazione è stata redatta tramite autovalutazione.`,
  },

  legal: {
    title: "Note legali",
    body: `## Gestore del sito

**{{company}}**
{{address}}
Partita IVA (NIP) {{nip}}{{regon_line}}
E-mail: {{email}}{{phone_line}}

## Diritto d'autore

Contenuti, foto, grafiche, emblemi, carte, logo e software di House of Venus sono protetti dal diritto d'autore. È vietato copiarli o diffonderli senza consenso, salvo gli usi consentiti dalla legge. I nomi dei marchi di moda indicati con i capi di seconda mano appartengono ai loro titolari e servono solo a descrivere il prodotto; non siamo affiliati a loro.

## Contenuti generati dall'IA

Alcuni testi e immagini del sito sono realizzati con l'aiuto dell'intelligenza artificiale; li segnaliamo (art. 50 dell'AI Act).

## Responsabilità

Facciamo il possibile perché le informazioni siano aggiornate e corrette. I contenuti di astrologia, tarocchi e numerologia sono di intrattenimento e riflessione. Dei siti esterni a cui rimandiamo rispondono i loro titolari.

## Documenti

[Termini](/terms) · [Privacy](/privacy) · [Cookie](/cookies) · [Recesso](/withdrawal) · [Spedizioni e resi](/shipping) · [Accessibilità](/accessibility) · [Uso dell'IA](/ai)`,
  },
  ai: {
    title: "Uso dell'intelligenza artificiale",
    body: `^ Alcune parti di House of Venus sono fatte con l'aiuto dell'intelligenza artificiale. Qui diciamo dove, come lo segnaliamo e cosa significa per te (art. 50 del Regolamento UE sull'IA, 2024/1689).

## Dove usiamo l'IA

- **Report di HOV** (astrologia, Matrice di Venere, numerologia, tarocchi e gli altri report che ordini): il testo lo scrive un modello linguistico partendo dai tuoi dati di nascita e dalle regole di scrittura di House of Venus.
- **Venus Mini e l'oracolo**: le risposte della chat le scrive un modello linguistico.
- **Lettura delle foto**: quando chiedi di riconoscere un capo o i tuoi colori, la foto la legge un modello per immagini. Descrive solo colori, tipo e tessuto: non riconosce le persone.
- **Immagini**: alcune immagini editoriali, carte dei tarocchi, emblemi e banner sono fatti con modelli per immagini. Le foto dei capi in vendita sono foto vere del capo.
- **Aiuto nella dashboard**: il team può usare l'IA per preparare descrizioni, traduzioni e testi, che una persona controlla prima di pubblicarli.

Le letture ordinate a un'astrologa le scrive una persona, salvo che la pagina della lettura dica altrimenti.

## Come lo segnaliamo

Ogni testo fatto dall'IA ha accanto una breve nota, e il PDF del report porta la stessa nota. Quando parli con Venus Mini sai che parli con un'IA, non con una persona.

## Cosa significa per te

- I contenuti di astrologia, tarocchi e numerologia sono di intrattenimento e di riflessione: non sono consigli medici, legali, finanziari o psicologici.
- Un testo dell'IA può contenere errori o imprecisioni. Se qualcosa non ti torna, scrivici e lo controlliamo.
- Se un report pagato non si riesce a scrivere, il sistema riprova e, se non ci riesce, ti restituisce i Venus Point o il pagamento (lo vedi nella pagina del report).

## I tuoi dati

Per scrivere un report mandiamo al servizio di IA solo quello che serve al report (per esempio data, ora e luogo di nascita e il nome che hai scelto). Non usiamo i tuoi dati per addestrare modelli. I servizi che usiamo e il loro ruolo sono nell'[Informativa privacy](/privacy).

## Contatti

Domande o un testo da controllare: {{email}}.`,
  },
};
