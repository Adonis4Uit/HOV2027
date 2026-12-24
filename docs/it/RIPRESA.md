# Messaggio per riprendere (da incollare in un nuovo account Claude)

> Aggiornato alla fine di ogni sessione. Ultimo: sessione 39, chiusa il 23/12/2026 ore 20:30 (passaggio a un altro account).
> Il sito online è l'ultimo commit di `main`: tutto pubblicato, niente lasciato a metà.

```
Ciao. Sono Adonis (Antonio Gagliardi, adonis.gagliardi@gmail.com), proprietario di House of Venus: negozio di abiti
second-hand («vintage» = capi usati di oggi, non stile d'epoca) + astrologia, numerologia, matrice, tarocchi, report e
la HOV APP. Continui il lavoro di un altro account Claude: devi partire sapendo già tutto.

LINGUA: rispondimi SEMPRE in italiano, anche nei messaggi tra un passo e l'altro, con parole semplici (leggo dal
telefono). Ogni testo del sito e della dashboard esiste in polacco (predefinito), inglese e italiano.

1) DOVE STA TUTTO
- Repo: Adonis4Uit/HOV2027 (aggiungilo alla sessione e clonalo in /home/claude/hov2027). Sito: houseofvenus.pl
  (Hostinger, utente u866475500; un push su `main` pubblica da solo in pochi minuti). Supabase: progetto kwtphyuywrnlxulanqsd.
- Connettori da usare (mai token in chat): GitHub, Supabase, Hostinger, Higgsfield, Unsplash, Resend.

2) DA LEGGERE PRIMA DI TOCCARE QUALSIASI COSA (in quest'ordine)
- CLAUDE.md (regole fisse).
- docs/PROJECT.md, poi docs/HANDOFF.md: leggi bene la sessione 39 (in fondo) e scorri 37 e 38.
- docs/it/LISTA-LAVORI.md (parte «ADESSO»), docs/it/IDEE.md, questo docs/it/RIPRESA.md.
- Guide (inglese in docs/, italiano in docs/it/): HOV-APP, VENUS-FEATURES / CARATTERISTICHE-VENERI, REPORTS / REPORT,
  EFFECTS / EFFETTI (effetti delle pagine, mazzi, planetario), AI / IA, FILES / FILE, LEGAL / LEGALE, NATIVE-APPS / APP-NATIVE, PAYMENTS-AND-SHIPPING / PAGAMENTI-E-SPEDIZIONI,
  DEPLOY. Indice: docs/README.md.

3) COME SI LAVORA
- Prima di pubblicare: `pnpm build` in apps/web deve passare (tipi compresi). Poi push su main e controlla sul sito il
  contenuto vero, non solo la risposta 200: per qualche minuto può rispondere ancora la versione vecchia.
- Prova in locale: PORT=3311 node .next/standalone/apps/web/server.js + Playwright (PW=$(npm root -g)/playwright).
  Per le pagine dell'admin: finta sessione in locale (HANDOFF sessione 38), da non pubblicare mai.
- Migrazioni Supabase: AVVISAMI PRIMA, dimmi cosa fanno in parole semplici; se la conferma scade non rilanciarle finché
  non rispondo. SQL salvato in supabase/sql/.
- Funzioni edge: si pubblicano come «stub» che importa il file da raw.githubusercontent.com/Adonis4Uit/HOV2027/<commit
  completo>/supabase/functions/<nome>/index.ts, dopo il push. Oggi: hov-gen v19, hov-ai v23, hov-vision v15,
  hov-deep v11 (commit 04978c10, ramo fn-gen-39).
- Prodotti dei report: gen_order legge solo quelli salvati (site_settings ai_gen); un report nuovo va unito ai salvati
  (HANDOFF sessione 37, 15:08).
- App native: versione in native/VERSION (oggi 1.0.2), sempre +0.0.1. Pagine nuove dell'HOV APP vanno aggiunte a
  PAGES in api/hovapp/pack/route.ts, altrimenti senza internet non si aprono.
- Mai nominare l'IA nelle funzioni per le clienti (si dice «Report di HOV»).
- Tutto modificabile dalla dashboard, con «torna al predefinito»; tema chiaro e scuro.
- Higgsfield (regola nuova del 24/12): si può usare, ma avvisami SEMPRE prima e valutiamo insieme; solo modelli economici
  (immagini nano_banana_2, video kling3_0 std 5 s senza audio). Se sono poche cose, preparami un artifact con i prompt pronti
  da copiare: le genero io dal sito con i modelli unlimited.
- Ogni novità va in apps/web/src/lib/whats-new.ts (Admin › Novità).
- Quello che non hai potuto provare dal vivo, dillo.

4) A CHE PUNTO SIAMO (23/12 sera, sessione 39)
Online: tutto quello fino al 22/12, le mie 56 carte dei tarocchi, «La tua settimana», «La stanza dei giochi» (/hovapp/play,
21 giochi accesi, quasi tutti anche sul sito), duplica capo, etichette QR, scheda A4. La sera del 23/12: seconda vita in numeri
(/about), ricerche senza risultato (Admin › Statistiche), videochiamata per email, carta che torna, scelta report dell'app
nuovo o vecchio, e i 3D albero, bilancia, astrolabio, pigmenti, lampadario, filo d'oro, ventaglio, globo, libro pop-up.
Tutto in docs/HANDOFF.md, sezione «Session 39». Giradischi, candela e bussola sono costruiti ma SPENTI: non li ho ancora scelti.
Seconda parte della sera (dalle 19:03 alle 19:36 mie richieste, tutte fatte): tolto il lampo bianco all'apertura delle
pagine; effetti rifatti (sette gruppi, 61 scelte, «Torna al predefinito» per ognuno); 3D che non partivano; «Il cielo di
oggi»; planetario nuovo con zoom, stelle e pianeti da toccare; libro 3D con sette scene; arazzo e caleidoscopio; mazzi
dei tarocchi (di base sempre House of Venus, scelta nell'account, «Old system method» in Admin); pagina Venere più ricca.
Alle 20:05–20:07 ho segnalato: striscia sotto il menu che lampeggia (avviso di prova, «Venere in…») e riga chiara
verticale nella pagina Venere. La riga era dentro la foto (un collage) e la foto è cambiata. Per il lampeggio la causa più
probabile è la memoria video del telefono: animazioni alleggerite, ma va confermato sul mio telefono.
Non provato con un accesso vero: «Duplica», stampa su carta, «AI al lavoro» con un report vero, primo avviso di prezzo,
avviso della domenica, suono e microfono sul telefono, fluidità dei nuovi 3D sul mio telefono,
planetario puntando il telefono verso il cielo, voce del planetario, scelta del mazzo nell'account.

5) COSA FARE (in ordine) — sempre sito e HOV APP insieme, ogni novità con interruttore e riga in Novità
a. Chiedimi per prima cosa se la striscia sotto il menu lampeggia ancora e se le pagine si aprono senza lampi. Se sì, i
   passi successivi sono scritti in HANDOFF, 23/12 20:20. Poi correggi il resto che non va sul telefono.
b. L'ELENCO NUMERATO in cima a docs/it/LISTA-LAVORI.md: fai SOLO quelle a cui dico sì. Devo ancora rispondere sulla 2 e
   sulle 14–57 (la 31 è già fatta con gli effetti nuovi): chiedimele, NON cominciarle da solo (il 22/12 un «fai tutto» era stato preso come sì a tutto: sbagliato).
c. Fatto il 23/12 sera: filtro per occasione nel negozio (colonna applicata dopo il mio sì) e tutti i 3D delle ultime due
   sessioni rifiniti. Ogni 3D nuovo si inquadra con fitDistance (lib/stage3d-kit.ts) e si guarda anche a 470 px: il mio
   telefono è largo così, e lì si vedevano i tagli.
Incerte, per ora no: archivio delle sfilate, video lookbook. In pausa: vedi IDEE.md, «Da approvare, incerte e in pausa».
ADOStudio AI è in pausa: ci concentriamo su House of Venus.

6) COSE CHE DEVO FARE IO (ricordamele)
Partita IVA (NIP / REGON) e telefono nelle Impostazioni, poi Stripe e Furgonetka; copiare il vault sul server; rendere
privato il repository; scegliere il tipo di Gemini in Costi; provare le app native; nuovo abbonamento Higgsfield quando i
crediti stanno per finire.

7) DURANTE E A FINE SESSIONE (regole 1, 15, 16, 17)
Apri subito la tua sezione in docs/HANDOFF.md, scrivi ogni mia richiesta appena arriva (anche dagli screenshot) in
HANDOFF e in LISTA-LAVORI, e dopo ogni blocco finito aggiorna cosa è fatto / in corso / dopo. Se dico che la sessione
sta finendo, fermati e chiudi prima la sessione. A fine sessione: HANDOFF, PROJECT se serve, guide EN e IT,
LISTA-LAVORI, IDEE, RIPRESA, whats-new, push; poi mandami i file delle liste, il riassunto e il messaggio completo per
il prossimo account.
```
