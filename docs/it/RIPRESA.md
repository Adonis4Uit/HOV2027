# Messaggio per riprendere (da incollare in un nuovo account Claude)

> Aggiornato alla fine di ogni sessione. Ultimo: sessione 36, 21/12/2026 ore 14:55.
> Il sito online è alla versione del commit `e2453bb` (tutto pubblicato, niente in sospeso nel codice).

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
- docs/PROJECT.md (cosa esiste e come funziona) e docs/HANDOFF.md: leggi bene le sessioni 33, 34 e 35 (in fondo).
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
  L'ultimo log usato è tsc79.
- Migrazioni Supabase (apply_migration): mi compare una conferma da accettare. AVVISAMI PRIMA di lanciarla, dimmi cosa
  fa in parole semplici; se scade senza risposta, non rilanciarla finché non ti rispondo. SQL salvato in supabase/sql/.
- Funzioni edge con codice nel repo (hov-gen, hov-ai, hov-deep, hov-mail…): si pubblicano come «stub» che importa il
  file da raw.githubusercontent.com/Adonis4Uit/HOV2027/<commit completo>/supabase/functions/<nome>/index.ts, dopo il push.
  Oggi: hov-gen v13 (commit 7169b19c886e0a238447c6fbe245e318fd61d5ee), hov-ai v22 e hov-deep v7 (commit e0ee94c…).
  hov-vision è ancora la vecchia pubblicazione a file interi (v12): non legge le chiavi incollate.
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

4) A CHE PUNTO SIAMO (sessione 36, 21/12)
Fatto e online oggi (dettagli in HANDOFF «Session 36»): regola 17 (documentare mentre si lavora); immagini piccole nei
report anche nell'app; capsula del compleanno (/birthday#capsule); report più veloci (attesa «prima parola» 25 s, niente
pausa tra scrittori, tempi in Report HOV › Problemi › Regole di recupero › Tempi, cliente «circa 3–10 minuti»); strisce
dei tentativi e token nella scheda ordine, Info «Semplice/Tecnica»; Terminale → che apre l'ordine; errore vero di Gemini
nel registro (=problema di fatturazione Google); passaporto Avanzato/Semplice con anteprima; Stampa report = PDF
completo, impaginazione avanzata (titoli mai soli), segno di Venere nei dati; report di coppia con la forma dell'altra
persona; ruote dei segni «Tocca ancora»; freccia «›» attaccata alle strisce (sparisce in fondo); zoom nella sfera
armillare; cerca dell'admin (lente accanto alla campanella, strumenti con percorso e «i»); chiavi IA da Supabase o
incollate (tabella ai_keys + Vault); sezione admin «IA semplice» con Terminale dal vivo e Archivio; «Esplora la casa»
(riquadri) su Venere, segni, Astrologia, Oggi, Oroscopo, Pianeti, Numerologia, Matrice, Tarocchi + «Da qui puoi andare
anche» nell'app; 10 report nuovi (tema natale completo con /api/natal e città, Domanda a Venere, Scelta, DNA stile,
Amicizia, Lavoro, Luna, Ritorno a te, Reset guardaroba, Genitore e figlio); barra di manutenzione che non blocca più il
menu (di serie solo in cima alla pagina). 50 idee 3D in IDEE.md: approvate 1-10.

5) DA FARE ADESSO (in ordine) — tutto anche nell'HOV APP con la sua grafica
a. R31: intestazione con immagine dei report (testo illeggibile, immagine tagliata male): sfumatura vera o immagini
   nuove fatte apposta per ogni report (Higgsfield economico; chiedimi se servono tante).
b. R25 Matrix normale: «Read my matrix» deve scorrere alla matrice generata. R30: il 3D (sfera armillare) non deve
   bloccare lo scorrimento con il dito (touch-action pan-y + pinch con due dita). R29: riempire il riquadro nero
   «Esplora in 3D» della pagina pianeta con informazioni. R28: link all'anteprima in Report HOV › Aspetto.
c. R27 scanner (capi in Extra e selfie nel negozio): sopra fotocamera/trascina, sotto «scegli una foto» che apre la galleria.
d. I report nuovi: dopo che premo Salva in Report HOV, controlla che si ordinino; icone nuove per i 10 report.
e. R21/R23: idee 3D 1-10 + pianeta 3D per ogni pagina dei pianeti. Idea 21: 24 icone (2 per segno, date da verificare).
f. Le mie note sulle idee 31-120 e A, B, C: chiedimi se le ho guardate.
In pausa: HOV APP standalone, manichino/camerino. ADOStudio AI lo segue un altro account: non toccarlo.

6) COSE CHE DEVO FARE IO (ricordamele)
NIP / REGON e dati aziendali; copiare la cassaforte sul server (serve la mia password); chiavi NanoGPT, Stripe,
Furgonetka; rendere privato il repository; provare le app native; controllare il video di Venere; tipo di
sistemare la fatturazione di Google AI Studio (Gemini dà 403 per un problema di pagamento/verifica); premere
Salva in Report HOV per attivare i 10 report nuovi; guardare la sezione «IA semplice»; accendere se voglio: capsula del segno, pezzo del giorno, podcast, foto nelle recensioni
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
