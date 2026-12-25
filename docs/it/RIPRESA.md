# Messaggio per riprendere (da incollare in un nuovo account Claude)

> Aggiornato alla fine di ogni sessione. Ultimo: sessione 41, 25/12/2026, notte.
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
  (Hostinger, utente u866475500; un push su `main` pubblica da solo in 2–6 minuti). Supabase: progetto kwtphyuywrnlxulanqsd.
- Connettori da usare (mai token in chat): GitHub, Supabase, Hostinger, Higgsfield, Unsplash, Resend.

2) DA LEGGERE PRIMA DI TOCCARE QUALSIASI COSA (in quest'ordine)
- CLAUDE.md (regole fisse, 19).
- docs/PROJECT.md (anche la parte «The world of Venus and the portrait»), poi docs/HANDOFF.md: leggi bene «Session 41»
  (in fondo), scorri la 40.
- docs/it/LISTA-LAVORI.md (la parte «ADESSO» in cima e l'elenco numerato), docs/it/IDEE.md, questo docs/it/RIPRESA.md.
- Guide (inglese in docs/, italiano in docs/it/), indice docs/README.md. Le più utili ora: GUIDA-VENERE / VENUS-GUIDE,
  CARATTERISTICHE-VENERI, HOV-APP, REPORT, NEGOZIO-E-CLUB / SHOP-CLUB, NOTIFICHE / NOTIFICATIONS, VENDERE / SELLING, EFFETTI, IA, FILE, LEGALE, APP-NATIVE,
  PROGRAMMA-E-LETTERE / PLAN-AND-LETTERS, PAGAMENTI-E-SPEDIZIONI, STRIPE, SPEDIZIONI / SHIPPING, DEPLOY.

3) COME SI LAVORA
- Prima di pubblicare: `pnpm build` in apps/web deve passare. In un clone nuovo, prima `pnpm build` in packages/astro
  (la cartella dist non è nel repo) e `node scripts/text-index.mjs` in apps/web se lanci tsc a mano. Poi push su main e
  controlla sul sito il contenuto vero: per qualche minuto può rispondere ancora la versione vecchia.
- Guarda ogni pagina a 390 e 1280 px, tema chiaro e scuro, nelle tre lingue, sul sito e nella HOV APP. «Graficamente
  perfetto e layout perfetto, sempre.»
- Database Supabase (regola 19): dimmi in parole semplici cosa cambia e manda la richiesta QUI in chat con il connettore
  (`apply_migration`), così io la accetto. Se scade non rilanciarla finché non rispondo. SQL salvato in supabase/sql/. Il file da
  incollare a mano è solo l'ultima possibilità.
- Funzioni edge: si pubblicano come «stub» che importa il file da raw.githubusercontent.com/Adonis4Uit/HOV2027/<commit
  completo>/supabase/functions/<nome>/index.ts, dopo il push. Oggi: hov-gen v20, hov-ask v2 (commit 904c128),
  hov-ai v23, hov-vision v15, hov-deep v11, hov-import v13, hov-mail v20 (commit aa969e4),
  hov-push v2 (commit cd6758c; hov-mail e hov-push senza verify_jwt).
- Immagini: mai l'indirizzo di Supabase nel codice, sempre /gen/… (piano gratuito: 5 GB di traffico al mese).
- Prezzi: sempre <Price pln eur />, che segue la moneta scelta da chi visita.
- Pagina nuova: la lista dei file da toccare è in PROJECT.md e HANDOFF (places, features, option-topics, app-catalog,
  PAGES in api/hovapp/pack/route.ts, sitemap, venus-world, astro-hub, interactive, whats-new).
- App native: versione in native/VERSION (oggi 1.0.3), sempre +0.0.1.
- Mai nominare l'IA nelle funzioni per le clienti (si dice «Report di HOV»).
- Tutto modificabile dalla dashboard, con «torna al predefinito», e con un interruttore. Rispetta gli interruttori che ho
  spento io.
- Dove si carica un'immagine: sempre due pulsanti, «Scatta una foto» e «Scegli una foto»; sul computer solo il secondo.
- Higgsfield (regola del 24/12): si può usare, ma avvisami SEMPRE prima e valutiamo insieme; solo modelli economici (immagini
  nano_banana_2, video kling3_0 std 5 s senza audio). Se sono poche cose, preparami un artifact con i prompt pronti da
  copiare: le genero io dal sito con i modelli unlimited.
- Dagli altri siti si prendono solo idee, mai testi o immagini.
- Ogni novità va in apps/web/src/lib/whats-new.ts (Admin › Novità).
- Quello che non hai potuto provare dal vivo, dillo.

4) A CHE PUNTO SIAMO (25/12, notte, sessione 41). Tutto pubblicato, niente codice lasciato a metà.
Fatto stanotte: le 21 idee della seconda lista a cui ho detto sì (N50), sito e HOV APP, tre lingue, ognuna con il suo
interruttore:
- Venere: le Veneri del mondo, in che capitolo di Venere sei nata, il cambio di stagione.
- Astrologia: il tuo Giove quest'anno, case vuote, pianeta guida, che cosa vedo stasera, diario dei transiti, Venere siderale.
- Account: indirizzi, dispositivi, cestino (30 giorni), regalo di Venus Points, resi passo passo.
- Pannello: pannello in tasca (telefono), prezzo consigliato, controllo delle foto, traduzioni rimaste indietro,
  Gruppi e Lettere (Admin › Newsletter), Programma (Admin › Programma) con «Dal cielo» (guida PROGRAMMA-E-LETTERE).
Poi: testata del computer sistemata tra 1280 e 1440 px, parole intere sotto le icone in basso sul telefono.
Studiati spedizioni e pagamenti (N53), senza scrivere codice: guide STRIPE, SPEDIZIONI, PAGAMENTI-E-SPEDIZIONI. In breve:
Stripe in modalità prova per primo (funzione `hov-pay`), poi Furgonetka con l'integrazione «Własne» (funzione `hov-ship`:
Furgonetka legge i nostri ordini e ci rimanda il numero del pacco; 1–2 sessioni, non dieci giorni). Apaczka come seconda
strada, serve il NIP.
Prima, nella stessa sessione: 28 idee della prima lista, lookbook, slot dell'outfit, negozio e club, testi dei capi in tre
lingue, carta del giorno con notifica, ricerche migliori, traffico di Supabase corretto (dettagli in HANDOFF, «Session 41»).
NON provato (serve il mio accesso o il mio telefono): la lista «Da provare» in cima a docs/it/LISTA-LAVORI.md. Le pagine
del pannello sono state guardate con dati finti: una Lettera vera e un programma vero non sono ancora partiti.

5) COSA FARE (in ordine) — sempre sito e HOV APP insieme
a. Correggi quello che non va nelle mie prove (punto 4).
b. Stripe in modalità prova e poi Furgonetka (N54): IN PAUSA dal 25/12. Devo prima creare io i due account; poi ti mando le schermate del vecchio pannello di spirit-candle.com.
c. B36 «Unisci due account» (N51): ho detto sì il 25/12. Codice pronto sul ramo `b36-join` (NON su main), provato su un database finto. Mancano: il mio sì alla migrazione `supabase/sql/2026-12-25_b36_account_join.sql` (nome `b36_account_join`, il blocco automatico l'ha fermata), poi unire il ramo a main e ripubblicare `hov-mail`.
d. 50 idee C1–C50 in `docs/it/IDEE.md`: le confermo un po' alla volta, non iniziarne nessuna da solo.
d. Dopo il 15 gennaio controlla l'uso di Supabase (tolleranza fino al 22 gennaio 2027).
e. IDEE in docs/it/IDEE.md: 22 della prima lista sono «indecise», 28 della seconda (B) non le ho scelte. Non iniziarle.
In pausa o incerte: vedi IDEE.md. ADOStudio AI, manichino e camerino 3D sono in pausa.

6) COSE CHE DEVO FARE IO (ricordamele)
- SUBITO: Impostazioni › Pagamento: conto (IBAN) e telefono per BLIK sono vuoti, chi ordina non sa dove pagare.
- Partita IVA (NIP / REGON) e telefono nelle Impostazioni, poi Stripe e Furgonetka per il vero (per le prove non servono).
- Togliere i 15 capi di prova e spegnere l'avviso «negozio in prova» PRIMA di collegare Google Merchant Center e Pinterest.
- Copiare il vault sul server; scegliere il tipo di Gemini in Costi; provare le app native (1.0.3); rileggere i testi
  polacchi e italiani dei capi; nuovo abbonamento Higgsfield quando i crediti stanno per finire (174 il 24/12).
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
