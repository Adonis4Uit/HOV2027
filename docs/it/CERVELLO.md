# Il cervello di House of Venus (base di conoscenza)

Che cos'è: la conoscenza con cui il sito legge quando risponde senza nessuna IA. Testi, incroci e regole in polacco,
inglese e italiano, tenuti sul server in `apps/web/src/lib/brain/`. Il browser di chi visita non lo scarica mai: riceve
solo la lettura composta per lei. Per questo può crescere molto senza rallentare il sito.

Quando Adonis dice **«aggiorna il cervello»**, qui si aggiunge conoscenza nuova (regola 20 di `CLAUDE.md`).

## Che cosa c'è oggi: capitolo 1, i tarocchi

| File | Che cosa sa |
| --- | --- |
| `tarot-classic.json` | I 22 Arcani Maggiori nei tarocchi classici: dritta, rovesciata, amore, lavoro, soldi, che cosa dice di me, consiglio. |
| `tarot-lore.ts` | Semi, numeri, corti, elementi, tempi: di che cosa sono fatte le 56 carte minori, e le regole della sintesi. |
| `tarot-cross.json` | Le coppie: che cosa si dicono due carte uscite nella stessa stesa. |
| `tarot-place.ts` | I posti: come cambia la stessa carta nel passato, adesso, ostacolo, consiglio, futuro, io, l'altra persona. |
| `tarot-read.ts` | Il compositore: prende le carte uscite e scrive la lettura (carte, coppie, alleato e ostacolo, sintesi, quando, tre passi, ponte verso l'altro tarocco). |
| `minor-kit.ts` | Il collegamento con le 56 carte minori del sito. |

Il significato per stile e abbigliamento (Tarot Couture) resta con le carte di House of Venus: `lib/tarot.ts` e la base delle minori.

## Capitolo 2, la numerologia

| File | Che cosa sa |
| --- | --- |
| `number-lore.json` | 12 numeri (1–9, 11, 22, 33) × 21 campi per la vita e per lo stile, 45 coppie di numeri, 18 lezioni delle lettere che mancano o abbondano nel nome. |
| `number-read.ts` | Il compositore: sei numeri (tre senza il nome), che cosa si dicono, le lettere, i quattro grandi periodi, i dodici mesi, l'insieme, i passi; classica e Couture. |
| `lib/number-facts.ts` | I conti, fatti nel browser: la data e il nome non ne escono, viaggiano solo i numeri. |

## Capitolo 3, la Matrice del destino

| File | Che cosa sa |
| --- | --- |
| `matrix-lore.json` | 22 arcani × 9 campi (chi è, dono, lezione, famiglia, scopo, anno, taglio, dettaglio, da lasciare). Luce, ombra, amore, soldi e corpo restano nelle energie di House of Venus (`lib/energies.ts`). |
| `matrix-read.ts` | Il compositore: otto posti, gli arcani tra loro (le 231 coppie di `tarot-cross.json`), i quattro angoli della famiglia, gli otto decenni, i dodici mesi, il codice; classica e Couture. |
| `wall.ts` | L'armadio intero: i 12 numeri e i 22 arcani come taglio, colori e dettaglio. |
| `lore.ts` | Mette i testi cambiati nel pannello sopra quelli di House of Venus. |

Un numero o un arcano che torna due volte non si ripete: il compositore risponde con un campo non ancora detto.

## Capitolo 4, la carta natale

| File | Che cosa sa |
| --- | --- |
| `sky-lore.json` | 7 pianeti × 12 case, Giove e Saturno nei segni (vita e stile), Sole e Mercurio nei segni per lo stile, 5 pianeti retrogradi, elementi e modi, 21 stelle fisse, le generazioni di Urano, Nettuno e Plutone. |
| `sky-read.ts` | Il compositore: pianeti, Ascendente e Medio Cielo, aspetti, equilibrio, stelle, generazione, l'insieme, i passi; classica e Couture. Riusa i testi già scritti per Luna, Mercurio, Marte, Ascendente, Medio Cielo, aspetti e i 144 ritratti Sole e Ascendente. |
| `lib/sky-facts.ts` | Il calcolo, fatto nel browser: data, ora e città non ne escono, viaggiano solo segni, gradi, case e angoli. |

## Capitolo 5, lo stile: i segreti di Venere

| File | Che cosa sa |
| --- | --- |
| `style-lore.json` | Per ogni segno di Venere: profumo (note, come portarlo, sera, stagione, da evitare, come sceglierlo), gioielli e metalli, colore proibito, trucco e capelli, dopo i cinquanta, matrimonio. Per ogni elemento: sei tempi (caldo, mite, pioggia, vento, freddo, neve) e la Luna del giorno. 364 testi in ogni lingua. |
| `style-read.ts` | Dà a ogni pagina solo i testi di un argomento in una lingua, con sopra le correzioni del pannello; `secretOf()` dà un segno solo, anche per le IA. |
| `lib/secrets.ts` | Le sei pagine `/venus/secrets/<argomento>`, i colori proibiti e la regola che trasforma una previsione in uno dei sei tempi. |

## Cambiarlo senza codice

* **Admin › Astro, Num, Matrix & Tarot › Tarocchi › Testi classici**: ogni testo delle 78 carte, tre lingue. Un campo vuoto
  usa il testo di House of Venus; «Testi di House of Venus» rimette tutto com'era.
* **… › Sale e stese**: nomi, momenti e domande delle 23 stese, e stese tue.
* **… › Arcani Maggiori / Minori**: i testi dello stile.

* **Numerologia › Testi delle letture**: ogni campo dei 12 numeri e dei 22 arcani. **… › Letture**: parti, passi, ponte e
  livelli a pagamento delle quattro letture.
* **Astrologia › Segreti di Venere: testi** e **Carta natale: testi**: il testo è già nel campo, si corregge e si salva.

Si salvano nella tabella `site_content` con le chiavi `numlore.<n>`, `arclore.<1–22>`, `skylore.<capitolo>`, `stylelore.<argomento>-<segno>`, `classic.<1–78>`, `tarot.<1–22>`, `minor.<seme>-<n>`, e in
`site_settings` con le chiavi `tarot_rooms` e `reading_rooms`.

## Regole per aggiungere conoscenza

1. Sempre le tre lingue, scritte, non tradotte parola per parola.
2. Parole nostre. Altri siti e libri solo come studio.
3. Mai paura: niente malattie, morte, certezze legali o di denaro. Una carta difficile dice che cosa guardare e che cosa fare.
4. Gli elenchi lunghi vanno in `.json`, le regole in `.ts` con `import "server-only"`; niente di qui entra in un componente del browser.
5. All'IA (letture profonde, report) si mandano solo i brani delle carte o dei numeri in gioco, mai un capitolo intero:
   costa meno e la risposta resta sul punto.
6. Ogni aggiunta ha la sua riga nell'elenco qui sotto.

## Aggiunte
* 25/12/2026: capitolo 1, i tarocchi (maggiori, minori per seme/numero/corte, coppie, posti, compositore).
* 25/12/2026: capitolo 2, la numerologia, e capitolo 3, la Matrice del destino (testi, compositori, armadi).
* 25/12/2026: incroci dei tarocchi completi: tutte le 231 coppie dei 22 Arcani Maggiori (166 nuove).
* 25/12/2026: capitolo 4, la carta natale (case, segni, retrogradi, elementi, stelle fisse, generazioni; classica e Couture).
* 25/12/2026: capitolo 5, lo stile: profumo, gioielli, meteo e Luna, colore proibito, trucco e capelli, dopo i cinquanta, matrimonio (D10–D16).
* 25/12/2026: le tre voci insieme (Sole × Luna × Ascendente: 1728 incroci composti da `three.ts` e `three-read.ts`, testi in `sky-lore.json`) e le ore dei pianeti (D19, D23).
* 25/12/2026: che cosa indossa per primo ogni ascendente (D18), i numeri della casa (D29), le energie della famiglia nella Matrice (D31), la stesa per immagini (D28), le carte che tornano (D25).
* 25/12/2026: gli estratti per l'IA. `excerpt.ts` riconosce segni, case, numeri e arcani nei dati di un report o di una lettura profonda e prende solo le loro righe (al massimo circa 4000 caratteri); li chiedono hov-gen e hov-deep a `/api/brain`. Interruttore: «Appunti della biblioteca per l'IA» (`brainNotes`).
* 25/12/2026: la **Biblioteca delle letture** in Admin › Astro, Num, Matrix & Tarot (D47): 325 schede da cercare e correggere, le schede aggiunte a mano (impostazione `brain_more`, entrano in letture, report e testi dell'IA) e una prova che mostra che cosa riceve l'IA.
* 26/12/2026: i tarocchi al tavolo (E33–E49): due testi in più per ogni carta rovesciata (`tarot-rev.json`: energia trattenuta, voce più bassa), dignità elementali, carta che salta fuori, carta che chiarisce, fondo del mazzo, significatore, due strade a confronto (`tarot-ties.ts`).
* 26/12/2026: lo **Studio delle letture** (Admin › Astro, Num, Matrix & Tarot › Studio delle letture; E1–E5, E17, E18, E27): cabina di prova con la pagina vera, fonte di ogni frase, controllo di vuoti, doppioni e ripetizioni, parole vietate (`brain_rules`), testi in Excel, CSV, Word, Markdown, TXT, JSON e PDF con copie di sicurezza, scaffale dei documenti, frasi proposte dall'IA da approvare (`brain_five`). Le correzioni stanno in `site_content` con chiavi `brain.*` e le applica `lib/brain/fix.ts`.
* 26/12/2026: la frase sulle carte vicine (dignità) non si ripete più nella stessa lettura.
* 26/12/2026: due capitoli nuovi. `brain/tarot-you.ts` (carta della vita e dell'anima, carte di casa nel cielo di nascita, la carta che ritorna) e `brain/tarot-fool.ts` (21 tappe del Matto: scena, domanda, spinta), in tre lingue, letti solo dal server.
* 26/12/2026: Biblioteca dei tarocchi, altri tre capitoli. `brain/tarot-schools.ts` (i 22 Arcani Maggiori nel mazzo di Marsiglia e in quello inglese del 1909), `brain/tarot-situations.ts` (25 situazioni, tre carte ciascuna e una cosa da fare), storia in `tarot-lore.ts` da 9 a 16 fermate. Tutto modificabile nello Studio delle letture (schede nuove: scuole, situazioni, Matto, le tue carte).
* 26/12/2026: piccoli segni sulle carte (E50). `tarot-signs.ts` (186 segni, nome e significato in pl/en/it) + i 24 grandi simboli di `tarot-lore.ts`, uniti in `sign-texts.ts`. Dov'è ogni segno su ogni immagine: `lib/card-spots.ts` (sette mazzi, 1.099 punti, in percento dell'immagine). Si correggono in Studio delle letture › «Piccoli segni sulle carte»; punti e segni tuoi in Admin › Tarocchi › Mazzi › «Segni sulle carte» (impostazione `card_spots`).
* 26/12/2026: la Matrice del Destino fino in fondo. `matrix-deep.json`: per ogni arcano denaro (entra, esce, passo), amore (che cosa cerca, che cosa lo chiude, gesto), scopo, lavoro (ruolo, ritmo, capo), che cosa vuole e teme, il nodo, il mese e il giorno, cinque segni di luce e cinque d'ombra, una domanda; più le frasi che tengono insieme il racconto e i ventidue giorni.
* 26/12/2026: i numeri fino in fondo. `number-deep.json`: maturità, i compiti 13, 14, 16, 19, i numeri maestri, 26 prime lettere e la prima vocale, il nome per chi nasce, i numeri che una famiglia ha e quelli che le mancano, i numeri nei sogni, lavoro e denaro, le somme caldee 10–52, i dodici temi comuni a numeri, Matrice e Arcani.
* 26/12/2026: tutta la stesa letta insieme (N91). `tarot-whole.ts` (tono ed elemento per argomento, direzione, che cosa aiuta, che cosa frena, che cosa fare, secondo la domanda; il cuore di tutte le 78 carte, dritte e rovesciate; una frase da portare con sé per i 22 Maggiori) e `tarot-story.ts`, che li unisce in capitoli brevi senza IA. Si corregge nello Studio delle letture, schede «Tutta la stesa».

* 26/12/2026: le domande e la prima frase (N90). `ask-help.ts`: 18 temi (scelte, ex, coppia, lavoro nuovo, soldi, famiglia, umore, trasloco, studio, vestiti…) con le parole per riconoscerli in tre lingue e tre domande aperte ciascuno, con la stesa adatta; `SHORT` in `tarot-ties.ts`: la lettura in una frase. Si correggono in Biblioteca delle letture › Tavolo.

* 26/12/2026: la Matrice, altri 330 testi (N90). `matrix-more.json`: per ogni arcano che cosa favorisce un mese e che cosa può aspettare, come guadagna un progetto, che cosa lo consuma, una mossa. `lib/matrix-two.ts`: che cosa ama e che cosa non sopporta ogni arcano (sicurezza, libertà, soldi, persone, creare, imparare, casa, calma, riconoscimento).

* 26/12/2026: i numeri, altri 318 testi (N90). In `number-deep.json`: il giorno personale (che cosa fare, che cosa lasciare), il numero che si ripete (forza, eccesso, rimedio), come suona un nome, i quattro elementi dei numeri e del cielo, gli anni passati, il mese in due.

* 27/12/2026: le persone (N96). In `matrix-deep.json`, per ognuno dei 22 arcani: come si comporta chi gli somiglia (`pb`), che cosa lo ferisce (`ph`), come parlargli (`ps`). 66 testi in tre lingue; li usano /matrix/people e i testi dei punti.

* 29/12/2026: il cielo e i numeri (N102, blocco A). I 360 gradi dello zodiaco (`sun-degree.ts`), Mercurio, Venere e Marte retrogradi segno per segno (`retro.ts`), le lune delle persone care, le domande per trovare l'ora di nascita, il nastro dei nove anni, la Matrice raccontata a voce e la lettera di ognuno dei 22 arcani in prima persona.

* 29/12/2026: i tarocchi in tre epoche (N102, blocco B). `tarot-ages.ts`: che cosa si diceva di ognuno dei 22 arcani nel Settecento e nel 1909, accanto al significato di oggi. Le 231 coppie hanno ognuna la sua pagina.

* 29/12/2026: Venere in casa e fuori (N102, blocco C). `venus-five.ts`: sette look da cinque capi per elemento, che cosa nota ogni Venere in chi ama, come si incontrano due elementi, la camera di ogni segno. `face-lines.ts`: sei visi e dieci scolli. `venus-occasions.ts`: dieci occasioni difficili per elemento e per segno.

## Prossimi capitoli

Da scegliere insieme.

- **29/12/2026 (N102):** i gesti dopo una lettura, cinque famiglie secondo il seme che parla di più (`lib/live-keep.ts`); la storia di un cappotto cammello, dalla fibra alla cura (`lib/piece-month.ts`).
- **29/12/2026 (N103):** lo stile dei 22 arcani (`arc-style.json`: tavolozza, fantasie, tessuti, capi, gioielli, borse, scarpe, orologio, sì/no, dieci occasioni, trucco, capelli, dieci capi), i codici dell'anno, 28 programmi in luce e in ombra; il racconto di una persona da nove punti (`lib/arc-person.ts`); la qualità di sei tessuti e quali Veneri ci badano di più.
