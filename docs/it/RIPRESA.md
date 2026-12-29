# Messaggio per riprendere (da incollare in un nuovo account Claude)

> Aggiornato alla fine di ogni sessione. Ultimo: sessione 41, 29/12/2026, notte.
> Il sito online è l'ultimo commit di `main`: tutto pubblicato, niente lasciato a metà.

```
Ciao. Sono Adonis (Antonio Gagliardi, adonis.gagliardi@gmail.com). Lavoriamo a House of Venus (HOV), il sito della mia
ragazza Kajka: negozio di abiti second-hand («vintage» = capi usati di oggi, non stile d'epoca) + astrologia, numerologia,
matrice, tarocchi, report e la HOV APP. Il centro del sito è VENERE: colori, stile e moda del segno di Venere davanti,
l'astrologia dopo. Continui il lavoro di un altro account Claude: devi partire sapendo già tutto.

LINGUA: rispondimi SEMPRE in italiano, anche nei messaggi tra un passo e l'altro, breve e con parole semplici (leggo dal
telefono). Ogni testo del sito e della dashboard esiste in polacco (predefinito), inglese e italiano.

1) DOVE STA TUTTO
- Repo: Adonis4Uit/HOV2027 (aggiungilo alla sessione e clonalo in /home/claude/hov2027). Sito: https://houseofvenus.pl
  (Hostinger, utente u866475500; un push su `main` pubblica da solo in 8–11 minuti). Supabase: progetto kwtphyuywrnlxulanqsd.
- Connettori da usare (mai token in chat): GitHub, Supabase, Hostinger, Higgsfield, Unsplash, Resend.

2) DA LEGGERE PRIMA DI TOCCARE QUALSIASI COSA (in quest'ordine)
- CLAUDE.md (regole fisse, 22: la 22 dice che nessuna immagine fatta si elimina mai).
- docs/PROJECT.md (anche la parte «The world of Venus and the portrait»), poi docs/HANDOFF.md: leggi bene «Session 41»
  (in fondo), scorri la 40.
- docs/it/LISTA-LAVORI.md (la parte «ADESSO» in cima e l'elenco numerato), docs/it/IDEE.md, questo docs/it/RIPRESA.md.
- Guide (inglese in docs/, italiano in docs/it/), indice docs/README.md. Le più utili ora: GUIDA-VENERE / VENUS-GUIDE,
  CARATTERISTICHE-VENERI, HOV-APP, REPORT, NEGOZIO-E-CLUB / SHOP-CLUB, NOTIFICHE / NOTIFICATIONS, CERVELLO / BRAIN (base di conoscenza delle letture), VENDERE / SELLING, STILISTA / STYLIST (consulenze e pacchetto Matrice), TEAM (pannelli e tavolo dal vivo), TELEGRAM (avvisi al team), EFFETTI, IA, FILE, LEGALE, APP-NATIVE,
  PROGRAMMA-E-LETTERE / PLAN-AND-LETTERS, PAGAMENTI-E-SPEDIZIONI, STRIPE, SPEDIZIONI / SHIPPING, DEPLOY.

3) COME SI LAVORA
- Prima di pubblicare: `pnpm build` in apps/web deve passare. In un clone nuovo, prima `pnpm build` in packages/astro
  (la cartella dist non è nel repo) e `node scripts/text-index.mjs` in apps/web se lanci tsc a mano. Poi push su main e
  controlla sul sito il contenuto vero: per qualche minuto può rispondere ancora la versione vecchia. Se `next dev` cade,
  la cartella .next/dev è rovinata: lancialo con HOV_NO_DEV_CACHE=1.
- Guarda ogni pagina a 390 e 1280 px, tema chiaro e scuro, nelle tre lingue, sul sito e nella HOV APP. «Graficamente
  perfetto e layout perfetto, sempre.»
- Database Supabase (regola 19): dimmi in parole semplici cosa cambia e manda la richiesta QUI in chat con il connettore
  (`apply_migration`), così io la accetto. Mandala SUBITO, come prima cosa del turno: la finestra dura 2 minuti. Se scade non rilanciarla finché non rispondo. SQL salvato in supabase/sql/. SEMPRE
  tutte e due le cose: il file con SendUserFile e i passi a mano (link diretto, Run, che cosa deve apparire), e subito la finestra.
- Funzioni edge: si pubblicano come «stub» che importa il file da raw.githubusercontent.com/Adonis4Uit/HOV2027/<commit
  completo>/supabase/functions/<nome>/index.ts, dopo il push. Oggi: hov-gen v25, hov-ask v9,
  hov-ai v26, hov-vision v18, hov-deep v19, hov-mail v26, hov-clean v4, hov-social v11, hov-links v1, hov-telegram v2 (commit 6d5d683c, senza token); i commit esatti sono in HANDOFF.
- Immagini: mai l'indirizzo di Supabase nel codice, sempre /gen/… (piano gratuito: 5 GB di traffico al mese).
- Prezzi: sempre <Price pln eur />, che segue la moneta scelta da chi visita.
- Pagina nuova: la lista dei file da toccare è in PROJECT.md e HANDOFF (places, features, option-topics, app-catalog,
  PAGES in api/hovapp/pack/route.ts, sitemap, venus-world, astro-hub, interactive, whats-new).
- App native: versione in native/VERSION (oggi 1.0.5), sempre +0.0.1.
- Mai nominare l'IA nelle funzioni per le clienti (si dice «Report di HOV»).
- Tutto modificabile dalla dashboard, con «torna al predefinito», e con un interruttore. Rispetta gli interruttori che ho
  spento io.
- Dove si carica un'immagine: sempre due pulsanti, «Scatta una foto» e «Scegli una foto»; sul computer solo il secondo.
- Higgsfield (regola del 27/12): PRIMA di ogni generazione controlla dal connettore che cosa è gratis adesso (balance e
  models_explore con unlim: true). Immagini solo con i modelli illimitati (use_unlim: true: Seedream 5 Pro, Nano Banana Pro,
  GPT Image 2.6…) o con le Soul gratis (use_free_gens: true). I crediti si usano solo per i video (kling3_0 std 5 s senza
  audio, 7,5 crediti) e solo dopo avermelo detto. I 56 arcani minori puoi farli anche tu (28/12). Massimo 2 generazioni insieme.
- Dagli altri siti si prendono solo idee, mai testi o immagini.
- Ogni novità va in apps/web/src/lib/whats-new.ts (Admin › Novità).
- Quello che non hai potuto provare dal vivo, dillo.

4) A CHE PUNTO SIAMO (29/12, notte, sessione 41). Tutto pubblicato, niente codice lasciato a metà.
- Finite le idee F (37) e G (49, tutte tranne G39): dettagli in HANDOFF, N90–N97. Le ultime: tavolo dal vivo a pagamento e in
  evidenza, pagina di Kaja (/readers/kaja, è lei l'astrologa), film della lettura, 13 pagine nuove tra astrologia, Venere, numeri e
  tarocchi, cartellini con QR, pacco, entrata dei capi, aiuti per il Journal, «Guarda con i loro occhi», Sentinella, biglietti.
- N100 (28/12, dalle 19:10): tavolo dal vivo (scheda grande di chi si siede con foto e nome, avvisi che portano nel punto giusto,
  «sta scrivendo», telecamera accanto alla voce, provati con due persone simulate), app 1.0.5, foto accanto al titolo di ogni pagina
  dell'account, icone disegnate al posto delle emoji, schede interne dell'amministrazione controllate.
  Database accettato il 29/12.
- N101 (29/12): etichette leggibili in tutto il sito e nella HOV APP (opzione «Etichette leggibili»), freccia indietro in tutte le pagine interne dell'app,
  stanze vuote con la foto, intestazioni sistemate; link controllati, zero rotti. 60 idee nuove H1–H60 proposte.
- N102 (29/12, 10:41): 47 idee H approvate, elenco con le caselle in LISTA-LAVORI.md (N102). H8 creata ma spenta, H35 accesa con un esempio. «Bello fatto bene, fai tutto.» Tutti i blocchi A–H scritti e inviati il 29/12 (A–C 3fe9eaca, D–F bfd779c1, G–H d5bba7ec). Database applicato, tutto online.
- N103 (29/12, 18:50): richieste di Kaja, tutte online. Stile dei 22 arcani con 572 foto (/matrix/style), codice dell'anno, programmi, consulenze
  di stile (/consultations), pannello /admin/style, guida STILISTA.md. Database applicato.
- N104 (29/12, 23:30): pagina «La Matrice completa» (/matrix/complete), dopo ogni pagamento si apre da sola la cosa comprata, offerta più visibile.
  Attenzione: chi è del team vede tutto aperto anche senza pagare; per provare serve un account di prova che non sia del team.
- N99 (28/12, dalle 13:40): 29 copertine nuove dei pannelli da scegliere («Cambia foto» sulla copertina o Admin › Immagini › Copertine dei
  pannelli; amministrazione con il logo in ottone, le altre come prima), niente immagini eliminate, Telegram da zero in Admin › Guide e nei
  documenti, comandi nuovi del bot, mazzi Schizzo d'atelier e Barocco rosa attivi, amministrazione guardata dal vivo in Chrome.
- N98 (28/12): tutti i mazzi hanno 78 carte (classici con le originali di pubblico dominio), mazzi nuovi, pagina «I mazzi»
  (/tarot/decks); 120 foto per i riquadri degli strumenti, 11 copertine nuove, foto dietro i titoli nella HOV APP; controllo
  automatico di 308 pagine. Tutto con i modelli illimitati, zero crediti (110,13). L'interruttore minorsVenus è spento.
- SPENTI, li accendo io: «Com'è andata?» (afterCare), tavolo per due (liveDuo), tutta la sezione «Sartoria» (non facciamo sartoria).
- Regola: ogni cosa a pagamento ha la scelta «punti e soldi» o «solo soldi» (Admin › Impostazioni, Pagamenti). Niente giochi, quiz
  o cose futili. Il marchio è solo «House of Venus», mai «la casa».
NON provato (serve il mio accesso o il mio telefono): le righe «Da provare» in docs/it/LISTA-LAVORI.md, prima di tutte N96.

5) COSA FARE (in ordine) — sempre sito e HOV APP insieme
a. Correggi quello che non va nelle mie prove (punto 4).
b. Migliorie «di testa tua» senza stravolgere (N93): transizioni professionali, immagini mancanti, pannelli al buio.
c. hov-monday e hov-links: partiti bene lunedì 28/12, niente da fare.
d. Da decidere insieme: accesso con impronta o viso, musica di sottofondo, giorno di riposo nella serie.
e. Stripe in prova e Furgonetka (N54): IN PAUSA finché non creo i due account.
f. Dopo il 15 gennaio controlla l'uso di Supabase (tolleranza fino al 22 gennaio 2027).
Le idee con ❔ in docs/it/IDEE.md non si iniziano e non si ripropongono. ADOStudio AI, manichino e camerino 3D sono in pausa.

6) COSE CHE DEVO FARE IO (ricordamele)
- Bot Telegram: crearlo seguendo Admin › Guide › Telegram da zero (uguale a docs/it/TELEGRAM.md) (il token va solo nei segreti di Supabase).
- Prima dell'apertura vera: conto (IBAN) e telefono per BLIK in Impostazioni › Pagamento.
- Partita IVA (NIP / REGON) e telefono nelle Impostazioni, poi Stripe e Furgonetka per il vero (per le prove non servono).
- Togliere i 15 capi di prova e spegnere l'avviso «negozio in prova» PRIMA di collegare Google Merchant Center e Pinterest.
- Copiare il vault sul server; scegliere il tipo di Gemini in Costi; provare le app native (1.0.4); rileggere i testi
  polacchi e italiani dei capi; nuovo abbonamento Higgsfield quando i crediti stanno per finire (110 il 28/12).
- Decidere se rendere privato il repository (ATTENZIONE: le funzioni edge leggono il codice da raw.githubusercontent.com, con
  il repo privato smetterebbero di funzionare: prima vanno ripubblicate intere).

7) DURANTE E A FINE SESSIONE (regole 1, 15, 16, 17)
Apri subito la tua sezione in docs/HANDOFF.md («Session 42»), scrivi ogni mia richiesta appena arriva (anche dagli
screenshot) in HANDOFF e in LISTA-LAVORI, e dopo ogni blocco finito aggiorna cosa è fatto / in corso / dopo. Se dico che la
sessione sta finendo, fermati e chiudi prima la sessione. A fine sessione: HANDOFF, PROJECT se serve, guide EN e IT,
LISTA-LAVORI, IDEE, RIPRESA, whats-new, push; poi mandami i file delle liste, il riassunto e il messaggio completo per il
prossimo account.

Per cominciare: leggi i file del punto 2, dimmi in poche righe che hai capito a che punto siamo, e chiedimi com'è andata con
le prove.
```
