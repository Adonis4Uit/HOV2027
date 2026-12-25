# Messaggio per riprendere (da incollare in un nuovo account Claude)

> Aggiornato alla fine di ogni sessione. Ultimo: sessione 41, 24/12/2026 ore 23:24 (sessione ancora aperta).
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
  CARATTERISTICHE-VENERI, HOV-APP, REPORT, NEGOZIO-E-CLUB / SHOP-CLUB, NOTIFICHE / NOTIFICATIONS, VENDERE / SELLING, EFFETTI, IA, FILE, LEGALE, APP-NATIVE, PAGAMENTI-E-SPEDIZIONI, STRIPE, SPEDIZIONI / SHIPPING, DEPLOY.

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
  hov-ai v23, hov-vision v15, hov-deep v11, hov-import v13, hov-mail v19 (commit 00c38cc),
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

4) A CHE PUNTO SIAMO (24/12 ore 23:24, sessione 41). Tutto pubblicato, niente codice lasciato a metà.
Fatto stasera (28 idee su 50, le mie scelte delle 20:32), sito e HOV APP, ognuna con il suo interruttore:
- Astrologia: la tua Luna, ritorno di Saturno e di Venere, Lilith e Chirone, Luna vuota, oroscopo a tua scelta, oroscopo a due,
  fiore del mese, zodiaco cinese e Venere, poster delle stelle, tema del tuo animale.
- Tarocchi e numeri: «com'è andata?», la domanda giusta, stesa della stagione, numeri che ti seguono, matrice dei 12 mesi.
- Account: il tuo anno con Venere in immagini e in PDF, con che voce ti parliamo, tutti i salvati a cartelle.
- Salotto e Journal: domanda della settimana, vintage vicino a te, percorsi di lettura; macchie sui tessuti.
- Pannello: notifiche vere per il team, capi fermi, mercatino con QR, elenchi per Google e Pinterest (guida VENDERE).
Prima, sempre oggi: testi dei capi in tre lingue, carta del giorno con notifica, «cosa è cambiato», ricerche migliori.
Fatto e online nella sessione 41 (tutte le idee a cui ho detto sì):
- Lookbook di Venere con 36 foto di stock (Pexels); slot dell'outfit (/venus/machine).
- Negozio: vetrina «Di nuovo in vetrina», look completo −8% con 3 capi di tipi diversi, promemoria della borsa per email
  (solo se la cliente lo spunta); i prezzi seguono la moneta scelta in tutto il sito.
- Numeri: mini corso in sette lezioni, nome di nascita e nome di oggi, domande guidate della matrice nel diario.
- Account: regali del club (codice 5, 7, 10, 15% e Venus Point 20, 40, 80, 150 a 1, 3, 6, 10 capi), emblema del segno come
  foto, tema e carattere personali.
- Report: rifarlo dopo un anno con il 20% di sconto, statistiche per chi scrive, punteggio di qualità.
- Supabase oltre il limite gratuito: causa corretta (le immagini si copiano una volta sul server del sito). Il mese riparte
  il 15 gennaio, la tolleranza finisce il 22 gennaio 2027: dopo il 15 guarda l'uso, non serve pagare.
- Medaglioni dei set 1 e 3 senza l'anello grigio.
NON provato (serve il mio accesso o il mio telefono): la lista «Da provare» in cima a docs/it/LISTA-LAVORI.md (club, tema
personale, promemoria della borsa, diario della matrice, report dopo un anno, La mia Venere, ruoli ristretti, voce del
report, «una mano», manichino 3D sul telefono).

5) COSA FARE (in ordine) — sempre sito e HOV APP insieme
a. Correggi quello che non va nelle mie prove (punto 4).
b. Dopo il 15 gennaio controlla l'uso di Supabase.
c. IDEE in docs/it/IDEE.md: 22 della prima lista sono «indecise», e le 50 nuove (B1–B50) aspettano i miei numeri.
   Fai SOLO quelle a cui dico sì: non cominciarle da solo.
In pausa o incerte: vedi IDEE.md, «Da approvare, incerte e in pausa». ADOStudio AI è in pausa.

6) COSE CHE DEVO FARE IO (ricordamele)
Partita IVA (NIP / REGON) e telefono nelle Impostazioni, poi Stripe e Furgonetka; copiare il vault sul server; decidere se
rendere privato il repository (ATTENZIONE: le funzioni edge leggono il codice da raw.githubusercontent.com, con il repo
privato smetterebbero di funzionare: prima vanno ripubblicate intere); scegliere il tipo di Gemini in Costi; provare le app
native (1.0.3); togliere i 15 capi di prova prima di collegare Google; collegare Google Merchant Center e Pinterest (guida VENDERE); nuovo abbonamento Higgsfield quando i crediti stanno per finire.

7) DURANTE E A FINE SESSIONE (regole 1, 15, 16, 17)
Apri subito la tua sezione in docs/HANDOFF.md («Session 42»), scrivi ogni mia richiesta appena arriva (anche dagli
screenshot) in HANDOFF e in LISTA-LAVORI, e dopo ogni blocco finito aggiorna cosa è fatto / in corso / dopo. Se dico che la
sessione sta finendo, fermati e chiudi prima la sessione. A fine sessione: HANDOFF, PROJECT se serve, guide EN e IT,
LISTA-LAVORI, IDEE, RIPRESA, whats-new, push; poi mandami i file delle liste, il riassunto e il messaggio completo per il
prossimo account.

Per cominciare: leggi i file del punto 2, dimmi in poche righe che hai capito a che punto siamo, e chiedimi com'è andata con
le prove.
```
