# Messaggio per riprendere (da incollare in un nuovo account Claude)

> Aggiornato alla fine di ogni sessione. Ultimo: sessione 40, chiusa il 24/12/2026 ore 16:30 (passaggio a un altro account).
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
- CLAUDE.md (regole fisse, 18).
- docs/PROJECT.md (anche la parte «The world of Venus and the portrait»), poi docs/HANDOFF.md: leggi bene «Session 40»
  (in fondo), scorri la 39.
- docs/it/LISTA-LAVORI.md (la parte «ADESSO» in cima e l'elenco numerato), docs/it/IDEE.md, questo docs/it/RIPRESA.md.
- Guide (inglese in docs/, italiano in docs/it/), indice docs/README.md. Le più utili ora: GUIDA-VENERE / VENUS-GUIDE,
  CARATTERISTICHE-VENERI, HOV-APP, REPORT, EFFETTI, IA, FILE, LEGALE, APP-NATIVE, PAGAMENTI-E-SPEDIZIONI, DEPLOY.

3) COME SI LAVORA
- Prima di pubblicare: `pnpm build` in apps/web deve passare. In un clone nuovo, prima `pnpm build` in packages/astro
  (la cartella dist non è nel repo) e `node scripts/text-index.mjs` in apps/web se lanci tsc a mano. Poi push su main e
  controlla sul sito il contenuto vero: per qualche minuto può rispondere ancora la versione vecchia.
- Guarda ogni pagina a 390 e 1280 px, tema chiaro e scuro, nelle tre lingue, sul sito e nella HOV APP. «Graficamente
  perfetto e layout perfetto, sempre.»
- Migrazioni Supabase: AVVISAMI PRIMA, dimmi cosa fanno in parole semplici; se la conferma scade non rilanciarle finché
  non rispondo. SQL salvato in supabase/sql/.
- Funzioni edge: si pubblicano come «stub» che importa il file da raw.githubusercontent.com/Adonis4Uit/HOV2027/<commit
  completo>/supabase/functions/<nome>/index.ts, dopo il push. Oggi: hov-gen v20, hov-ask v2 (commit 904c128),
  hov-ai v23, hov-vision v15, hov-deep v11.
- Pagina nuova: la lista dei file da toccare è in PROJECT.md e HANDOFF (places, features, option-topics, app-catalog,
  PAGES in api/hovapp/pack/route.ts, sitemap, venus-world, astro-hub, interactive, whats-new).
- App native: versione in native/VERSION (oggi 1.0.2), sempre +0.0.1.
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

4) A CHE PUNTO SIAMO (24/12 ore 16:30, sessione 40 chiusa). Tutto pubblicato, niente codice lasciato a metà.
Fatto e online nella sessione 40:
- Sito riorganizzato con Venere davanti; menu separati per computer e telefono, con tutto il mondo di Venere dentro.
- Scheda di stile (segno × casa), personaggi famosi, Venere in due minuti, popup di benvenuto, aspetti fra pianeti.
- Matrice nuova e completa (quella di prima resta come «classica»); seconda scuola per i punti degli antenati, spenta.
- Palette: modello 2 predefinito, con mix per segno (Admin › Palette e texture di Venere).
- «La mia Venere» nell'account; ritratto astrologico (/portrait) con Ascendente, Venere, Medio Cielo e ora non saputa.
- I look di Venere, Bellezza e presenza (manichino 3D), La scuola di Venere, Lookbook di Venere.
- Tarocchi: il mazzo scelto cambia anche i 22 arcani maggiori, la pagina della carta e il retro delle carte.
- Report: spiegazioni e domande salvate sotto la loro parte; registro in Admin › Report di HOV.
- Armadio: tutti i colori, più tipi e tessuti, «Altro»; quando hai indossato un capo; outfit del giorno.
- Dashboard: «3D e interattivi», «Opzioni», «Astro, Num, Matrix & Tarot», Novità con ricerca e filtri, ricerca in tutti i
  testi, centro avvisi, campagne, tre ruoli ristretti.
NON provato (serve il mio accesso o il mio telefono): «La mia Venere» con un account vero; salvataggi veri in dashboard
(3D e interattivi, Palette, Astro…, menu, retro delle carte, foto del lookbook); i tre ruoli ristretti; una spiegazione e
una domanda vere su un report; manichino 3D, voce del report e modalità «una mano» sul telefono; matrice nuova nella HOV
APP con l'accesso.

5) COSA FARE (in ordine) — sempre sito e HOV APP insieme
a. Chiedimi le DUE RISPOSTE che mancano, senza cominciare prima:
   1) Lookbook di Venere: mancano le 36 foto (3 per segno: ogni giorno, lavoro, appuntamento). O riprovi Unsplash (il 24/12
      dava errore 503 tutto il giorno), o mi prepari un artifact con i 36 prompt pronti da copiare e le genero io. Si
      caricano in Admin › Immagini e video › Lookbook.
   2) V18, la slot dell'outfit (tre rulli): sì o no?
b. Correggi quello che non va nelle mie prove (punto 4).
c. Avanzi piccoli: anello grigio nei medaglioni dei set 1 e 3 (oggi non si vedono sul sito).
d. ELENCO NUMERATO in docs/it/LISTA-LAVORI.md: aspettano la mia risposta la 2, 14, 15, 16, 17, 22, 23, 24, 25, 26, 29, 32,
   34, 35, 36, 38, 39, 40, 43, 48, 49, 54. Fai SOLO quelle a cui dico sì: non cominciarle da solo.
In pausa o incerte: vedi IDEE.md, «Da approvare, incerte e in pausa». ADOStudio AI è in pausa.

6) COSE CHE DEVO FARE IO (ricordamele)
Partita IVA (NIP / REGON) e telefono nelle Impostazioni, poi Stripe e Furgonetka; copiare il vault sul server; decidere se
rendere privato il repository (ATTENZIONE: le funzioni edge leggono il codice da raw.githubusercontent.com, con il repo
privato smetterebbero di funzionare: prima vanno ripubblicate intere); scegliere il tipo di Gemini in Costi; provare le app
native; nuovo abbonamento Higgsfield quando i crediti stanno per finire.

7) DURANTE E A FINE SESSIONE (regole 1, 15, 16, 17)
Apri subito la tua sezione in docs/HANDOFF.md («Session 41»), scrivi ogni mia richiesta appena arriva (anche dagli
screenshot) in HANDOFF e in LISTA-LAVORI, e dopo ogni blocco finito aggiorna cosa è fatto / in corso / dopo. Se dico che la
sessione sta finendo, fermati e chiudi prima la sessione. A fine sessione: HANDOFF, PROJECT se serve, guide EN e IT,
LISTA-LAVORI, IDEE, RIPRESA, whats-new, push; poi mandami i file delle liste, il riassunto e il messaggio completo per il
prossimo account.

Per cominciare: leggi i file del punto 2, dimmi in poche righe che hai capito a che punto siamo, e fammi le due domande del
punto 5a.
```
