# Messaggio per riprendere (da incollare in un nuovo account Claude)

> Aggiornato alla fine di ogni sessione. Ultimo: sessione 35, 21/12/2026 ore 12:30.
> Il sito online è alla versione del commit `4215c4e` (tutto pubblicato, niente in sospeso nel codice).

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
  hov-gen ora è la v9, legata al commit c86c13c828d5976bbb7520341ffde21281ecc34b.
- Mai nominare l'IA nelle funzioni per le clienti (si dice «Report di HOV»); le pagine legali invece sì.
- Tutto deve essere modificabile dalla dashboard, con «torna al predefinito»; tema chiaro e scuro; campi numerici con NumInput.
- Immagini e video Higgsfield: solo modelli economici (immagini nano_banana_2, video kling3_0 std 5 s senza audio);
  per un modello più caro chiedimi prima.
- **Ogni novità** va aggiunta in apps/web/src/lib/whats-new.ts (Admin › Novità): cosa fa, dove si trova, link alla
  pagina, link all'impostazione, interruttore.
- Il browser non c'è nella sandbox: si controlla con il codice, i typecheck e anteprime fatte con Playwright su file
  locali; dillo quando una cosa non l'hai potuta provare dal vivo.

4) A CHE PUNTO SIAMO (sessione 35, 21/12)
Fatto e online: Admin › Novità (71 voci dal 19/12 con interruttori); capsula del segno nella cassa (spenta finché non
la accendo in Venus Lab); buono regalo (Admin › Sconti, cartolina /gift/<codice>); scheda «Aspetto» dei report
(intestazione con immagine, grafico, piccole immagini per tipo di report, «Spiegamelo semplice» con interruttore e
modello, impaginazione PDF anche per singolo report); Info dettagliate di ogni report (prompt, risposta grezza,
ragionamento, token); report in scrittura in diretta; errori dei modelli in Problemi; PDF dei report con il testo
sempre intero e il banner in fondo; ruota dello zodiaco rifatta e tutto nella lingua del report; matrice 3D e cielo 3D
veri (zoom con le dita, pianeti disegnati, ora giusta); passaporto da stampare completo nero; quadrato di Pitagora
animato; colori da una foto con due pulsanti; scheda Account › La mia taglia; file manager più comodo sul telefono.

5) DA FARE ADESSO (in ordine)
a. Chiedimi l'ok e poi: piccole immagini nel testo dei report anche nell'app HOV (oggi solo sul sito).
b. Idea 23: capsula del compleanno più ricca. Idea 21: biografie delle icone di stile.
c. Le mie note sulle idee 31-120 (in docs/it/IDEE.md, «Da approvare»): chiedimi se le ho guardate. Ci sono anche
   3 proposte nuove del 21/12 (A, B, C).
d. HOV APP standalone (l'APK con tutta l'interfaccia e sincronizzazione): progetto grande, da fare in una sessione sua.
In pausa finché non lo chiedo: manichino / camerino / 3D dei capi, il giro delle ~20 novità, l'idea 21 vecchia.
ADOStudio AI lo segue un altro account: non toccarlo.

6) COSE CHE DEVO FARE IO (ricordamele)
NIP / REGON e dati aziendali; copiare la cassaforte sul server (serve la mia password); chiavi NanoGPT, Stripe,
Furgonetka; rendere privato il repository; provare le app native; controllare il video di Venere; tipo di
pagamento di Gemini; accendere se voglio: capsula del segno, pezzo del giorno, podcast, foto nelle recensioni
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
