# Report IA e generatori

L'IA della casa scrive report per i clienti, sul sito (`/reports`) e in HOV APP (`/hovapp/reports`).
Si imposta tutto in **Admin › IA › Generatori** (anche in Admin › HOV APP › IA).

## Cosa vede la cliente
* `/reports`: il negozio dei report (scheda, cosa contiene, prezzo con il prezzo di lancio barrato, Venus Point), come
  funziona, recensioni approvate. L'interruttore della sezione è **Admin › Sezioni › Report IA**.
* Il modulo d'ordine: i campi di quel report (data, nome, seconda data…), forma lei / lui, regalo (nome, da, messaggio),
  e-mail, pagamento (bonifico, BLIK, Venus Point), dati per la fattura, casella del consenso, avvertenza, totale.
* Dopo il pagamento il report viene scritto subito (1–2 minuti circa), poi è in **Account › Report** (`/account/reports`)
  e in HOV APP › Altro › Report, con stampa / salva in PDF, copia, condividi e il modulo per la recensione. Quando è
  pronto arriva un'e-mail.
* I report gratuiti (es. «La prima lettera») chiedono solo un account.

## I 10 report già pronti
Matrice Pro, Matrice di coppia, Ritratto numerologico, L'anno che viene, Amore, Nome dell'attività, Nome del bambino,
Numero di casa, Segno cinese, La prima lettera (gratis). Prezzi in PLN ed EUR, ognuno con un prezzo vecchio per il lancio.

## Cosa puoi cambiare per ogni report (Admin › IA › Generatori › Prodotti)
* Attivo, dove (sito, app, entrambi), ordine, accesso (a pagamento, gratis con account, gratis per tutti), limite al giorno.
* Prezzi PLN / EUR, prezzi vecchi, Venus Point (0 = non pagabile con i punti), immagine della scheda.
* Titolo, testo breve, cosa contiene, etichetta, avvertenza: in polacco, inglese e italiano.
* I campi del modulo (chiave, tipo, obbligatorio, etichetta in 3 lingue) e quali numeri calcola prima il browser
  (matrice, coppia, numerologia, anno, cinese, nome, nessuno): l'IA riceve i numeri esatti e scrive soltanto.
* Istruzioni per l'IA: cosa scrivere, le sezioni, parole da–a, temperatura, token massimi, lunghezza minima, un prompt
  di sistema proprio.
* **I modelli di questo report**: una catena provata in ordine (modelli gratis, API a consumo, le tue chiavi, come in
  Admin › IA). Vuota = la catena «write» di Admin › IA › Modelli di testo. Ogni modello ha il pulsante «Prova».
* Interruttori: opzione regalo, scelta lei / lui, PDF, e-mail quando è pronto.
* Duplica un report, creane uno nuovo, torna al predefinito.

## Ordini, recensioni, statistiche, prova
* **Ordini**: filtra per stato. Segna un bonifico come pagato (il report viene scritto subito), riscrivi, annulla,
  rimborsa (i Venus Point tornano alla cliente).
* **Recensioni**: compaiono sul sito solo dopo la tua approvazione.
* **Statistiche**: ordini, pronti, errori, incasso e Venus Point per report (ultimi 12 mesi, prove escluse).
* **Prova**: mostra il prompt che riceve l'IA, oppure scrivi un report di prova con dati di prova e, se vuoi, un solo
  modello. Gli ordini dell'admin e dei tester sono segnati «test» e non costano nulla.

## Altre pagine nuove (19/12/2026)
* `/matrix/energy` e `/matrix/energy/1…22`: le 22 energie (luce, ombra, amore, soldi, corpo, cristallo, chakra,
  affermazione) e il quiz «Che arcano sei?». Testi in **Admin › Oracolo › Energie 1–22**.
* `/numbers`: il significato di qualsiasi numero (data, ora, numero di casa, prezzo).
* `/calculators`: tutti i calcolatori della casa in una pagina.
* Ogni pagina ha il suo interruttore in **Admin › Sezioni**; i testi sono in **Admin › Testi del sito**
  (gruppi Energy, NumberSearch, Calculators, ArcanaQuiz, Reports).
* Le strisce che scorrono di lato mostrano i bordi sfumati, un piccolo movimento e, sul telefono, l'etichetta
  «Scorri»: si accendono e spengono in **Admin › Funzioni** (gruppo Sito).

## Regole dell'IA (dal 20/12/2026)
In **Admin › Generatori › Regole dell'IA**: quali modelli (scaletta, uno solo, N modelli, a caso, esclusi, solo
gratis, misto), per tipo di report, lingua, stile, lunghezza e cosa l'IA può sapere di chi compra. La lingua del report
è quella del sito e chi compra la può cambiare. Il testo viene ripulito (niente «#» sparsi) e controllato nella
lingua giusta. Con l'interruttore generale dell'IA spento spariscono generatori, report e tutte le funzioni IA.
Ogni report e lettura profonda si scarica in PDF.

## Quando un report si blocca (dal 20/12/2026)
* Uno scrittore lavora al massimo 130 secondi; se il tempo finisce, il successivo riparte un minuto dopo dal modello seguente.
* Se tutti i modelli falliscono, l’app aspetta e riprova tutta la catena (dopo 2, 10, 30 e 60 minuti, 4 passaggi).
* Il cliente vede «Stiamo riprovando» e riceve un’e-mail; gli admin ricevono una notifica e un’e-mail con il terminale.
* Alla fine: i Venus Point tornano da soli; un bonifico / BLIK viene segnato «rimborso da fare» per la casa.
* **Admin › Report AI › Problemi** (anche Generatori › Problemi e AI Venus Studio): terminale in diretta di ogni passaggio,
  i modelli provati con le impostazioni e cosa cambiare, rielabora (anche con un solo modello), avvisa il cliente,
  rimborsa, segna come gestito, e le regole di recupero (passaggi, attese, tempo, chi avvisare, rimborso automatico, e-mail).
* Elenchi dei modelli: consigliati con la % di successo, «Predefinito» e «Ottimizzato», impostazioni ⚙ per ogni modello.
