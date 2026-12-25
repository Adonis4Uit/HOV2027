# HOV APP: aree, letture profonde, promozioni (guida per la proprietaria)

Tutto si imposta in **Admin › HOV APP** (anche dentro l'app: icona dello scudo › Admin). Tre lingue.

## Aree e livelli (scheda «Aree e livelli»)
Ogni sezione dell'app (Scanner, Scan di te, Venere, Oracolo, Tema natale, Diario delle carte, Rituali, Studio delle
card, Camerino, Corso, Bacheche, Audio della settimana, Gemelle di Venere, Ritorno solare) ha un livello:

| Livello | Cosa vede chi usa l'app |
| --- | --- |
| Aperta a tutti | la pagina, anche senza account |
| Con account gratuito | la pagina dopo l'accesso (o l'iscrizione) |
| Venus Point (una volta per sempre) | una scheda con il prezzo sopra un'anteprima sfocata; un tocco la apre per sempre |
| Solo Premium | la scheda con «Scopri Premium» |
| Premium o Venus Point | aperta con Premium, altrimenti per sempre con i Venus Point |
| In arrivo | la scheda «in arrivo», non si apre niente |
| Nascosta | sparisce dai menu e da «Altro»; l'indirizzo mostra «non disponibile» |

«Testi della scheda» cambia titolo e testo della scheda in pl / en / it (vuoto = testo predefinito), spegne
l'anteprima sfocata e aggiunge un'immagine in alto. «Tutto aperto (predefinito)» rimette tutte le aree come prima.
Il pagamento è controllato sul server (`app_gate` / `app_unlock` con il tipo `area.<chiave>`): nessuno apre un'area a
pagamento modificando la pagina. Sulle tessere di «Altro» una piccola etichetta mostra il livello (Premium, Venus
Point, Presto).

Per vedere l'app come una iscritta usa la scheda **Test** (profili di prova): da amministratrice vedi sempre tutto
aperto.

### Collegamenti al sito
Nella stessa scheda: **Tutti / Solo negozio / Nessuno**. «Solo negozio» lascia i collegamenti al negozio e ai drop,
«Nessuno» toglie dall'app ogni collegamento al sito (passaporti, letture del sito, calcolatore, pagine di Venere, le
tessere del sito in «Altro»). I collegamenti al negozio spariscono comunque quando il negozio è spento. Il banner del
sito ha i suoi interruttori (Design › «Collegamento al sito»).

## Letture profonde (scheda «Accesso» › gruppo «Letture profonde»)
Sotto la Matrice (quando è aperta), la compatibilità (dopo lo styling di coppia), la stesa dei tarocchi, il ritorno
solare e lo scan dei colori c'è «Vai più a fondo»: una lettura personale lunga (900–1400 parole) scritta dall'IA con i
dati di quella lettura. Prezzo e regola per tipo in Accesso (predefinito: Venus Point a ogni uso — Matrice 15,
Compatibilità 12, Tarocchi 8, Ritorno solare 12, Scan 10). Tester e amministratrici leggono gratis. Se l'IA non riesce
a scriverla, i Venus Point vengono restituiti. Le letture restano nel profilo («Le mie letture profonde»), si salvano
in PDF e si possono eliminare. Al massimo 6 al giorno per persona. Modelli: la catena «scrittura» delle impostazioni IA.

**Livelli nelle sale dei tarocchi (25/12/2026).** Sotto la lettura gratuita della sala a tutto schermo, sul sito e
nell'app: *Lettura approfondita* (`deep.tarot`, 8), *Lettura ancora più profonda* (`deep.tarotplus`, 20, circa 1900–2600
parole, con il cielo di nascita e sei settimane passo per passo) e *Parla con le tue carte* (`deep.talk`, 2 a domanda, al
massimo 40 al giorno; la conversazione resta nel profilo). Nella sala Couture gli stessi livelli parlano solo di abiti e
stile. Ogni livello si accende per ogni sala in Admin › Tarocchi › Sale e stese; i prezzi sono qui in Accesso. Una riga
sotto «Parla» dice che risponde un sistema automatico: lo chiede il regolamento europeo sull'IA (art. 50).
`deep.matrixplus` (30), `deep.number` (10) e `deep.numberplus` (22) sono pronti per Matrice e numerologia. Codice:
`components/deep/Levels.tsx`, funzione `hov-deep`, SQL `supabase/sql/2026-12-25_n68_reading_levels.sql`.

## Promozioni (scheda «Promozioni»)
* **Giorni Premium all'inizio**: dati una volta a ogni nuova iscritta.
* **Regalo di compleanno**: Venus Point una volta l'anno, nei 7 giorni dal compleanno (alla prima visita).
* **Invita un'amica**: ognuna ha un codice di 10 caratteri e un pulsante per condividerlo nel profilo; l'amica lo
  inserisce (o arriva con il link) nei suoi primi 14 giorni. Venus Point a tutte e due; un massimo di inviti premiati
  per persona.
* 0 = spento. I Venus Point di benvenuto restano in Prezzi e pagamenti.

## Esplora e «Altro» (dal 20/12/2026)
Nella pagina **Oggi** c'è il blocco «Esplora» con le quattro stanze dell'app (Oracolo, Stile, Cielo, Casa) e le
funzioni in evidenza; in **Altro** c'è la ricerca, le funzioni in evidenza e tutte le stanze. Il blocco si sposta o si
spegne in Admin › HOV APP › Pagina Oggi (blocco «Esplora»). Nuovo design «Venere 2026» (palette Seta, schede
couture) e nuova icona d'oro su prugna: la vecchia icona resta nella cartella `legacy`, e l'icona si può sempre
cambiare in Admin › HOV APP › Design.

## Senza internet (dal 22/12/2026)
Il telefono tiene una copia dell'app: 32 pagine nella lingua scelta, il programma e le immagini (circa 45 MB). **Con la rete si vede sempre
il sito vero**; la copia si apre solo quando la rete manca o non risponde entro 6 secondi.
* **Funziona senza rete**: Oggi (cielo, Luna e Venere ricalcolati sul telefono), le dodici Veneri con i tessuti in 3D, tarocchi, sì o no,
  matrice, numeri, rituali, diario, corso, ruota natale, ritorno solare, audio, studio delle card, profilo com'era l'ultima volta.
* **Ha bisogno di internet**: report e letture dell'IA, pagamenti, accesso, scanner dei capi, bacheche, gemelle di Venere, camerino (a meno di
  accenderlo). Lo scanner del viso funziona offline dopo averlo usato una volta con la rete.
* **Diario, corso e carta del giorno** scritti senza rete restano in attesa e partono da soli.
* Chi usa l'app la trova in **Altro › L'app senza internet**: scaricare, aggiornare, eliminare, aggiornamento da solo sì o no.
* **Admin › HOV APP › Senza internet**: chi la riceve da solo (app installata, tutti, nessuno), ogni quante ore controllare, solo Wi-Fi, che
  cosa contiene, «Torna al predefinito». L'interruttore generale è in Funzioni extra › App offline.
* All'uscita dall'account i dati personali vengono cancellati dal telefono.

## Carta SOS e Trenta giorni di Venere (22/12)
* **Carta SOS** (`/hovapp/sos`): «Non so cosa mettermi». Si sceglie che cosa succede (niente sta bene, cinque minuti, un incontro importante, tempo capriccioso, giornata pesante), si gira la carta e si leggono tre mosse. C'è anche in Oggi › Cosa indossare. Funziona senza internet.
* **Trenta giorni di Venere** (`/hovapp/plan`): un piccolo gesto di stile al giorno. Il giorno dopo si apre domani, oppure subito se si vuole. I progressi restano nell'account; senza account restano sul telefono e passano nell'account quando si accede.
* Interruttori: Admin › Extra › Interruttori («Carta SOS», «Trenta giorni di Venere»). Livello (gratis, Premium, Venus Point): Admin › HOV APP › Aree e livelli.

## Un report al mese nel Premium (22/12)
* Admin › HOV APP › Prezzi e pagamenti › «Report inclusi ogni mese nel Premium» (0 = nessuno, all'inizio 1).
* Chi ha il Premium trova «Incluso nel Premium» già scelto nell'ordine di un report, sul sito e nell'app. Il conto riparte il primo del mese (ora di Varsavia). Un ordine annullato o rimborsato restituisce il report.
