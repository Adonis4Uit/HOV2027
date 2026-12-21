# Messaggio per riprendere (da incollare in un nuovo account Claude)

> Aggiornato alla fine di ogni sessione. Ultimo: sessione 38 (ancora aperta), 22/12/2026 ore 00:10.
> Il sito online: vedi l'ultimo commit di `main` (tutto pubblicato; HANDOFF «Session 37» dice cosa è dove).

```
Ciao. Sono Adonis (Antonio Gagliardi, adonis.gagliardi@gmail.com), proprietario di House of Venus: negozio di abiti
second-hand («vintage» = capi usati di oggi, non stile d'epoca) + astrologia, numerologia, matrice, tarocchi, report e
la HOV APP. Continui il lavoro di un altro account Claude: devi partire sapendo già tutto.

LINGUA: rispondimi SEMPRE in italiano, anche nei messaggi tra un passo e l'altro (mai frasi in inglese). Ogni testo del
sito e della dashboard esiste in polacco (predefinito), inglese e italiano.

1) DOVE STA TUTTO
- Repo: Adonis4Uit/HOV2027 (aggiungilo alla sessione e clonalo in /home/claude/hov2027). Sito: houseofvenus.pl
  (Hostinger, utente u866475500; un push su `main` pubblica da solo in pochi minuti). Supabase: progetto kwtphyuywrnlxulanqsd.
- Connettori da usare (mai token in chat): GitHub, Supabase, Hostinger, Higgsfield, Resend.

2) DA LEGGERE PRIMA DI TOCCARE QUALSIASI COSA (in quest'ordine)
- CLAUDE.md (le regole fisse: lingue, segreti, crediti Higgsfield economici, versioni app native, cookie/legale,
  liste vive, messaggio di fine sessione, documentare DURANTE il lavoro – regola 17).
- docs/PROJECT.md (cosa esiste e come funziona) e docs/HANDOFF.md: leggi bene le sessioni 35, 36 e 37 (in fondo).
- docs/it/LISTA-LAVORI.md (cosa resta, cosa è in pausa, cose da fare per me), docs/it/IDEE.md (idee approvate e da
  approvare), questo file docs/it/RIPRESA.md.
- Guide per settore (inglese in docs/, italiano in docs/it/): REPORTS.md / REPORT.md, AI.md / IA.md, FILES.md / FILE.md,
  LEGAL.md / LEGALE.md, HOV-APP.md, NATIVE-APPS.md / APP-NATIVE.md, PAYMENTS-AND-SHIPPING.md, DEPLOY.md, indice docs/README.md.

3) COME SI LAVORA (regole pratiche)
- Prima di pubblicare: controllo dei tipi. `git push origin HEAD:refs/heads/tsc -f`, poi con hosting_shell_run
  (execute-destructive) in background:
  nohup sh -c "cd ~/tsccheck/r && git fetch -q origin tsc && git checkout -q -f FETCH_HEAD && cd apps/web &&
  ../../node_modules/.bin/tsc --noEmit -p tsconfig.json > ~/tsccheck/tscNN.log 2>&1; echo exit: \$? >> ~/tsccheck/tscNN.log" > /dev/null 2>&1 &
  dopo ~70 s `tail ~/tsccheck/tscNN.log` (ogni chiamata dura max 13 s: niente sleep lunghi). Su `main` solo con «exit: 0».
  L'ultimo log usato è tsc96.
- Migrazioni Supabase (apply_migration): mi compare una conferma da accettare. AVVISAMI PRIMA di lanciarla, dimmi cosa
  fa in parole semplici; se scade senza risposta, non rilanciarla finché non ti rispondo. SQL salvato in supabase/sql/.
- Funzioni edge con codice nel repo (hov-gen, hov-ai, hov-deep, hov-mail…): si pubblicano come «stub» che importa il
  file da raw.githubusercontent.com/Adonis4Uit/HOV2027/<commit completo>/supabase/functions/<nome>/index.ts, dopo il push.
  Oggi: hov-gen v16 e hov-vision v13 (commit 3b87128720710df39d9e427e2b2ea21363505917; hov-vision ora è uno stub e
  legge le chiavi incollate), hov-deep v9 (commit c567d0624100919418b4880ed4e2344e286c25a2), hov-ai v22 (e0ee94c…).
- Prodotti dei report: la funzione del database gen_order legge SOLO i prodotti salvati (site_settings ai_gen). Un report
  nuovo messo in lib/gen-defaults.json va unito ai salvati (SQL in HANDOFF sessione 37, 15:08) o non si può ordinare.
- Prova del PDF dei report in locale: copia lib/pdf/markdown-pdf.ts con font standard (vedi HANDOFF 15:23) + pdftoppm.
- Prova di disegni su canvas: esbuild in /opt/npm-tools/node_modules/esbuild/bin/esbuild + Playwright.
- Prova locale possibile: `pnpm build` in apps/web, poi `node .next/standalone/apps/web/server.js` (PORT=3311) e
  Playwright (`PW=$(npm root -g)/playwright node test.js`); la pagina «Torniamo presto» va tolta nel test. L'admin no (serve login).
- Controllo funzioni: `npm i -g deno`, copia supabase/functions in /tmp con deno.json {"nodeModulesDir":"auto"}, `deno check`.
- Mai nominare l'IA nelle funzioni per le clienti (si dice «Report di HOV»); le pagine legali invece sì.
- Tutto deve essere modificabile dalla dashboard, con «torna al predefinito»; tema chiaro e scuro; campi numerici con NumInput.
- Immagini e video Higgsfield: solo modelli economici (immagini nano_banana_2, video kling3_0 std 5 s senza audio);
  per un modello più caro chiedimi prima.
- **Ogni novità** va aggiunta in apps/web/src/lib/whats-new.ts (Admin › Novità): cosa fa, dove si trova, link alla
  pagina, link all'impostazione, interruttore.
- Il browser non c'è nella sandbox: si controlla con il codice, i typecheck e anteprime fatte con Playwright su file
  locali; dillo quando una cosa non l'hai potuta provare dal vivo.

3b) NOVITÀ DELLA SESSIONE 38 (leggi «Session 38» in fondo a HANDOFF)
Fatto e online: pianeti 3D con mappe vere; ascendente nel cielo di nascita; tutte le idee 3D 31–41; colori dalla foto con
scansione; tarocchi che cambiano mazzo dal vivo con i nomi giusti; sipario del report a tutto schermo; Admin › Lab Test;
Admin › Editor del pannello; corretti checkout e pagina doppia sopra la dashboard.
IN ATTESA DEL MIO SÌ in Supabase: supabase/sql/2026-12-21_admin_test_money_nav_titles.sql (soldi e Venus Point di prova
per gli admin, menu «Solo per me», nomi delle carte per mazzo). Chiedimi conferma prima di rilanciarla.
DOPO: nomi delle carte in Admin › Oracolo › Mazzi (colonna titles); migliorare i pezzi 3D più vecchi; idea 21 (24 icone di
moda); chiedermi delle idee 31–120, A/B/C e 3D 11–30 e 42–50.

4) A CHE PUNTO SIAMO (sessioni 36-37, 21/12)
Sessione 36: report più veloci, passaporto, 10 report nuovi, «Esplora la casa», IA semplice, chiavi IA (dettagli HANDOFF).
Sessione 37 (fatto e online): i 10 report nuovi ora si ordinano (prodotti uniti ai salvati); ogni campo dei report ha
un esempio dentro e un aiuto sotto (modificabili); icone nuove per i 10 report (Higgsfield); intestazione con immagine
schiarita su tutto lo sfondo + logo in alto (% e logo in Report HOV › Aspetto); anteprima su un report pronto in Aspetto;
«Spiegamelo semplice» mai tagliato; apostrofi italiani rimessi se un modello li toglie; PDF dei report continuo (niente
spazi vuoti, immagini piccole a lato, grandi a striscia, chiusura subito dopo il testo); pallino grigio «›» delle strisce
che sparisce davvero in fondo (era l'animazione); schede Extra «Con immagini» con velo dietro al testo (regolabile);
riquadro 3D dei pianeti con «il cielo adesso»; scanner con «Dalla galleria»; STAFF SENZA LIMITI (Admin › IA ›
Interruttori, di serie acceso; anche gen_order nel database); idee 3D: n. 2 pianeti 3D con la fase di oggi su ogni
pagina di pianeta (Funzioni › «Pianeti 3D»), n. 7 prima parte (bordo d'oro delle carte), n. 10 cifre che cadono in
Numerologia; n. 9 era già fatta (matrice 3D).

5) DA FARE ADESSO (in ordine) — tutto anche nell'HOV APP con la sua grafica
0. PRIMA DI TUTTO: i pianeti 3D (components/sky/PlanetGlobe.tsx) molto più realistici — Adonis trova Venere, Luna e Giove
   brutti. Le superfici oggi sono disegnate nel codice: meglio mappe vere (mappe NASA di pubblico dominio o mappe
   equirettangolari fatte con Higgsfield economico; chiedi prima ad Adonis). Poi migliorare tutte le cose 3D fatte il 21/12
   (sistema di Venere, pentagramma, anello dei segni, guardaroba, carte, mazzo, cifre): le vuole accese e molto più belle.
a. Adonis non ha ancora provato le correzioni del pomeriggio del 21/12: chiedigli com'è andata (pallino, PDF,
   intestazione, Extra, pianeti 3D sul telefono).
b. Idea 3D approvata che resta: 3, cielo di nascita in 3D (SkyStage ha già la modalità «nascita»: aggiungere l'ascendente
   all'orizzonte con la città di nascita del profilo). Fatta anche la 6 (guardaroba 3D nelle pagine dei segni). Fatte il 21/12 sera: 1 sistema di Venere in Home, 2 pianeti
   3D, 4 pentagramma, 5 anello dei segni, 7 carte (bordo d'oro, gesto per girarle), 8 mazzo che si mescola in 3D, 10 cifre.
   Dorso nuovo del mazzo di Venere con il logo ufficiale (gli altri 3 dorsi e quello disegnato si scelgono in Oracolo › Mazzi).
   Intestazione dei report: riquadro dietro alle scritte e tutto regolabile in Report HOV › Aspetto.
c. Idea 21: 24 icone della moda (2 per segno di Venere; elenco con i segni calcolati in HANDOFF sessione 36, date da
   verificare); pagine /venus/<segno>, /icons, Journal, ognuno con interruttore.
d. Chiedi le note di Adonis sulle idee 31-120 e su A, B, C (IDEE.md) e sulle idee 3D 11-50.
e. Il riquadro 3D di PlanetGlobe non è stato visto dal vivo (niente WebGL qui): se Adonis segnala problemi, partire da
   components/sky/PlanetGlobe.tsx.
In pausa: HOV APP standalone, manichino/camerino. ADOStudio AI lo segue un altro account: non toccarlo.

6) COSE CHE DEVO FARE IO (ricordamele)
NIP / REGON e dati aziendali; copiare la cassaforte sul server (serve la mia password); chiavi NanoGPT, Stripe,
Furgonetka; rendere privato il repository; provare le app native; controllare il video di Venere; scegliere il tipo
di Gemini in Costi (ora l'account ha la fatturazione); guardare la sezione «IA semplice»; Higgsfield: 298,63 crediti
il 21/12 sera, quando staranno per finire farò un nuovo abbonamento / account da collegare a tutti gli account Claude;
accendere se voglio: capsula del segno, pezzo del giorno, podcast, foto nelle recensioni
(tutto anche da Admin › Novità); provare buono regalo, PDF di un report, stampa del passaporto, scheda Aspetto.

7) DURANTE E A FINE SESSIONE (sempre, regole fisse 1, 15, 16, 17)
Durante: apri subito la tua sezione in docs/HANDOFF.md, scrivi ogni mia richiesta appena arriva (anche quelle dagli
screenshot) in HANDOFF e in docs/it/LISTA-LAVORI.md, e dopo ogni blocco finito aggiorna cosa è fatto / in corso / dopo,
con file, impostazioni, tabelle, job e commit. Se ti dico che la sessione sta finendo, fermati e chiudi prima la sessione.
A fine sessione:
Aggiorna docs/HANDOFF.md (e PROJECT.md se cambia l'architettura), le guide in inglese e italiano toccate,
docs/it/LISTA-LAVORI.md, docs/it/IDEE.md, questo docs/it/RIPRESA.md e lib/whats-new.ts; fai push; poi mandami i file
delle liste con un riassunto in italiano e il messaggio completo per il prossimo account (come questo).
```
