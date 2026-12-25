# Il cervello della casa (base di conoscenza)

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

Il significato per stile e abbigliamento (Tarot Couture) resta con le carte della casa: `lib/tarot.ts` e la base delle minori.

## Capitolo 2, la numerologia

| File | Che cosa sa |
| --- | --- |
| `number-lore.json` | 12 numeri (1–9, 11, 22, 33) × 21 campi per la vita e per lo stile, 45 coppie di numeri, 18 lezioni delle lettere che mancano o abbondano nel nome. |
| `number-read.ts` | Il compositore: sei numeri (tre senza il nome), che cosa si dicono, le lettere, i quattro grandi periodi, i dodici mesi, l'insieme, i passi; classica e Couture. |
| `lib/number-facts.ts` | I conti, fatti nel browser: la data e il nome non ne escono, viaggiano solo i numeri. |

## Capitolo 3, la Matrice del destino

| File | Che cosa sa |
| --- | --- |
| `matrix-lore.json` | 22 arcani × 9 campi (chi è, dono, lezione, famiglia, scopo, anno, taglio, dettaglio, da lasciare). Luce, ombra, amore, soldi e corpo restano nelle energie della casa (`lib/energies.ts`). |
| `matrix-read.ts` | Il compositore: otto posti, gli arcani tra loro (le 231 coppie di `tarot-cross.json`), i quattro angoli della famiglia, gli otto decenni, i dodici mesi, il codice; classica e Couture. |
| `wall.ts` | L'armadio intero: i 12 numeri e i 22 arcani come taglio, colori e dettaglio. |
| `lore.ts` | Mette i testi cambiati nel pannello sopra quelli della casa. |

Un numero o un arcano che torna due volte non si ripete: il compositore risponde con un campo non ancora detto.

## Capitolo 4, la carta natale

| File | Che cosa sa |
| --- | --- |
| `sky-lore.json` | 7 pianeti × 12 case, Giove e Saturno nei segni (vita e stile), Sole e Mercurio nei segni per lo stile, 5 pianeti retrogradi, elementi e modi, 21 stelle fisse, le generazioni di Urano, Nettuno e Plutone. |
| `sky-read.ts` | Il compositore: pianeti, Ascendente e Medio Cielo, aspetti, equilibrio, stelle, generazione, l'insieme, i passi; classica e Couture. Riusa i testi già scritti per Luna, Mercurio, Marte, Ascendente, Medio Cielo, aspetti e i 144 ritratti Sole e Ascendente. |
| `lib/sky-facts.ts` | Il calcolo, fatto nel browser: data, ora e città non ne escono, viaggiano solo segni, gradi, case e angoli. |

## Cambiarlo senza codice

* **Admin › Astro, Num, Matrix & Tarot › Tarocchi › Testi classici**: ogni testo delle 78 carte, tre lingue. Un campo vuoto
  usa il testo della casa; «Testi della casa» rimette tutto com'era.
* **… › Sale e stese**: nomi, momenti e domande delle 23 stese, e stese tue.
* **… › Arcani Maggiori / Minori**: i testi dello stile.

* **Numerologia › Testi delle letture**: ogni campo dei 12 numeri e dei 22 arcani. **… › Letture**: parti, passi, ponte e
  livelli a pagamento delle quattro letture.

Si salvano nella tabella `site_content` con le chiavi `numlore.<n>`, `arclore.<1–22>`, `skylore.<capitolo>`, `classic.<1–78>`, `tarot.<1–22>`, `minor.<seme>-<n>`, e in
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

## Prossimi capitoli

Astrologia, seconda parte (Sole × Luna × Ascendente, ore dei pianeti) · stile (gioielli, profumo, trucco, colore proibito, occasioni).
