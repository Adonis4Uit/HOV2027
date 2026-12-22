# Messaggio per riprendere (da incollare in un nuovo account Claude)

> Aggiornato alla fine di ogni sessione. Ultimo: sessione 38, chiusa il 22/12/2026 ore 10:50 (passaggio a un altro account).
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
- docs/PROJECT.md, poi docs/HANDOFF.md: leggi bene le sessioni 37 e 38 (in fondo).
- docs/it/LISTA-LAVORI.md (parte «ADESSO»), docs/it/IDEE.md, questo docs/it/RIPRESA.md.
- Guide (inglese in docs/, italiano in docs/it/): HOV-APP, VENUS-FEATURES / CARATTERISTICHE-VENERI, REPORTS / REPORT,
  AI / IA, FILES / FILE, LEGAL / LEGALE, NATIVE-APPS / APP-NATIVE, PAYMENTS-AND-SHIPPING / PAGAMENTI-E-SPEDIZIONI,
  DEPLOY. Indice: docs/README.md.

3) COME SI LAVORA
- Prima di pubblicare: `pnpm build` in apps/web deve passare (tipi compresi). Poi push su main e controlla sul sito il
  contenuto vero, non solo la risposta 200: per qualche minuto può rispondere ancora la versione vecchia.
- Prova in locale: PORT=3311 node .next/standalone/apps/web/server.js + Playwright (PW=$(npm root -g)/playwright).
  Per le pagine dell'admin: finta sessione in locale (HANDOFF sessione 38), da non pubblicare mai.
- Migrazioni Supabase: AVVISAMI PRIMA, dimmi cosa fanno in parole semplici; se la conferma scade non rilanciarle finché
  non rispondo. SQL salvato in supabase/sql/.
- Funzioni edge: si pubblicano come «stub» che importa il file da raw.githubusercontent.com/Adonis4Uit/HOV2027/<commit
  completo>/supabase/functions/<nome>/index.ts, dopo il push. Oggi: hov-gen v17, hov-deep v10, hov-vision v14 (commit
  02f668eaa1cf352a794a22a264154b8bcf9bc610), hov-ai v22 (e0ee94c…).
- Prodotti dei report: gen_order legge solo quelli salvati (site_settings ai_gen); un report nuovo va unito ai salvati
  (HANDOFF sessione 37, 15:08).
- App native: versione in native/VERSION (oggi 1.0.2), sempre +0.0.1. Pagine nuove dell'HOV APP vanno aggiunte a
  PAGES in api/hovapp/pack/route.ts, altrimenti senza internet non si aprono.
- Mai nominare l'IA nelle funzioni per le clienti (si dice «Report di HOV»).
- Tutto modificabile dalla dashboard, con «torna al predefinito»; tema chiaro e scuro.
- Higgsfield: solo modelli economici (nano_banana_2, kling3_0 std 5 s senza audio); per altro chiedimi prima.
- Ogni novità va in apps/web/src/lib/whats-new.ts (Admin › Novità).
- Quello che non hai potuto provare dal vivo, dillo.

4) A CHE PUNTO SIAMO (22/12 mattina)
Fatta e online tutta la lista che avevo approvato il 22/12 alle 01:59: 6 pezzi 3D; numero del nome, calendario
personale, «il mio anno», ricerca con anteprime, pagina pubblica delle novità; palette, fantasie e 6 tessuti vivi per
segno con l'editor (Admin › Caratteristiche delle Veneri); ogni tessuto in 3D con la sua trama e il pulsante «3D»;
mazzo scelto in cima ai tarocchi; 5 skin con sfondo fotografico e 6 set di icone; HOV APP senza internet (Altro › L'app
senza internet; Admin › HOV APP › Senza internet) e APK 1.0.2; date in ora polacca.
Non provato: APK su un telefono vero, invio del diario scritto senza rete con un account vero, salvataggi veri dalla
dashboard, fluidità dei tessuti sul mio telefono.

5) COSA FARE (in ordine) — tutto anche nell'HOV APP con la sua grafica
a. Chiedimi com'è andata sul telefono: APK 1.0.2 (prima apertura in modalità aereo), carte dei tessuti e pulsante 3D,
   skin nuove, tarocchi (cambio mazzo), Lab Test, checkout, pezzi 3D. Correggi quello che non va.
b. Mega upgrade: pagine dell'account (22–25) e aspetto uguale per tutte le pagine (26–28).
c. Admin a 390 px con dati veri.
d. Le idee che approverò (3D 11–13, 16, 18, 20, 21, 23–30, 43–50; altre 31–120; A e B). In IDEE.md c'è anche un elenco
   più vecchio «Approvate, da fare»: prima controlla nel codice cosa è già fatto.
In pausa: manichino/camerino, «~20 novità per sezione», energia del giorno via push/email. ADOStudio AI lo segue un
altro account: non toccarlo.

6) COSE CHE DEVO FARE IO (ricordamele)
NIP / REGON; copiare il vault sul server; chiavi NanoGPT, Stripe, Furgonetka; rendere privato il repository; provare le
app native; controllare il video della pagina Venere; scegliere il tipo di Gemini in Costi; scegliere una skin nuova;
accendere se voglio capsula del segno, pezzo del giorno, podcast, foto nelle recensioni (Admin › Novità).
Higgsfield: 203 crediti il 22/12; quando stanno per finire faccio un nuovo abbonamento.

7) DURANTE E A FINE SESSIONE (regole 1, 15, 16, 17)
Apri subito la tua sezione in docs/HANDOFF.md, scrivi ogni mia richiesta appena arriva (anche dagli screenshot) in
HANDOFF e in LISTA-LAVORI, e dopo ogni blocco finito aggiorna cosa è fatto / in corso / dopo. Se dico che la sessione
sta finendo, fermati e chiudi prima la sessione. A fine sessione: HANDOFF, PROJECT se serve, guide EN e IT,
LISTA-LAVORI, IDEE, RIPRESA, whats-new, push; poi mandami i file delle liste, il riassunto e il messaggio completo per
il prossimo account.
```
