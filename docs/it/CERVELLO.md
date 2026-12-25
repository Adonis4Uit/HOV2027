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

## Cambiarlo senza codice

* **Admin › Astro, Num, Matrix & Tarot › Tarocchi › Testi classici**: ogni testo delle 78 carte, tre lingue. Un campo vuoto
  usa il testo della casa; «Testi della casa» rimette tutto com'era.
* **… › Sale e stese**: nomi, momenti e domande delle 23 stese, e stese tue.
* **… › Arcani Maggiori / Minori**: i testi dello stile.

Si salvano nella tabella `site_content` con le chiavi `classic.<1–78>`, `tarot.<1–22>`, `minor.<seme>-<n>`, e in
`site_settings` con la chiave `tarot_rooms`.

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

## Prossimi capitoli

Numerologia (classica e Couture) · Matrice del Destino · astrologia (Sole × Luna × Ascendente, retrogradi, stelle fisse,
ore) · stile (gioielli, profumo, trucco, colore proibito, occasioni).
