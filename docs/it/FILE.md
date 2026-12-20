# Gestione file e dove si salvano i file (guida per la proprietaria)

**Admin › Gestione file** (anche **HOV APP › File dell'app**, solo le cartelle dell'app).

## I quattro posti
| Posto | Cos'è |
| --- | --- |
| Server del sito | `public_html/files` su Hostinger, servito direttamente dal server web su `https://houseofvenus.pl/files/…` (veloce, niente traffico Supabase, resta a ogni pubblicazione) |
| Server · private | `domains/houseofvenus.pl/private_files`, fuori dalla parte pubblica: solo la proprietaria della cartella privata con la sua password, i file si aprono con link firmati per 1 ora |
| Supabase · media | Supabase Storage (dove stava tutto finora) |
| Supabase · social | le immagini dei post social |

## Dove salvare
Quattro interruttori — immagini IA, cartella privata IA, caricamenti del sito, caricamenti della HOV APP — ognuno
**Supabase** o **Server (cartelle)**, più «Tutto sul server» / «Tutto su Supabase». Seguono l'interruttore solo i
nuovi file. Se il server non risponde, il file si salva su Supabase (non si perde niente). Le immagini IA sul server
sono organizzate in `ai/<servizio>/<modello>/<mese>/…` (private: `vault/…`).

## Lavorare con i file
Cartelle e percorso, griglia o elenco, ricerca, **Seleziona** → scarica ZIP, Condividi (elenco di link), E-mail,
Copia sul server / su Supabase (lo stesso contenuto non viene mai salvato due volte), Sposta / rinomina, Elimina
(admin), Nuova cartella, Carica. «Usa il nuovo posto ovunque» aggiorna l'indirizzo in tutte le pagine, i capi, le
impostazioni e la libreria IA.

## Sposta tutto sul server
«Sposta tutto sul server» copia tutti i file di Supabase (media, social) sul server, senza doppioni, e usa il nuovo
indirizzo ovunque, con una barra di avanzamento (si può fermare). Niente viene tolto da Supabase finché non premi
**«Svuota da Supabase»**, che toglie solo le vecchie copie la cui nuova copia risponde. La cartella privata resta dov'è
(archivio privato di Supabase) a meno che tu non scelga il server per la cartella privata: allora le nuove immagini
private vanno sul server.

## La cartella privata sul server
Apri la cartella privata nel File manager (password della cartella): il riquadro **«Dove sta la cartella privata»**
conta le immagini private sul server e su Supabase. **«Copia tutto sul server»** le copia nella cartella privata del
server `vault/…`; la copia su Supabase resta come riserva e da allora la cartella privata mostra la copia del server.
**«Torna a Supabase»** fa il contrario. Eliminare un'immagine privata toglie entrambe le copie; renderla pubblica toglie
la copia di riserva.

## Super amministratore
L'account adonis.gagliardi@gmail.com è **Super amministratore** (ruolo Admin + il segno super, un solo account). Gli
admin gestiscono utenti e altri admin come prima; nessuno tranne il super amministratore modifica l'account super.
Solo il super amministratore decide chi apre la cartella privata e ne cambia le password.

## Set di immagini (20/12/2026)
In Admin › Immagini scegli il set delle immagini della casa:
- **1 · Moderno 2026** (predefinito): foto editoriali luminose, abiti second-hand di oggi.
- **2 · Classico**: le prime immagini, più scure.
- **3 · Classico moderno**: lo stile delle vecchie carte dei segni reso moderno (velluto nero e bordeaux, luce dorata).
- **Mix**: ogni immagine prende uno dei tre set (sempre lo stesso per quell'immagine).
- **4 · Il tuo**: premi «Salva le immagini attuali come Default 4» per salvare quello che il sito mostra adesso
  (caricamenti compresi) e tornarci quando vuoi.

L'interruttore **«Personalizzate»**: acceso, le immagini che hai caricato hanno la precedenza; spento, tutto torna al
set scelto (i caricamenti restano salvati). Si accende da solo quando carichi un'immagine. Su ogni riquadro puoi
anche fissare 1, 2 o 3 solo per quell'immagine. Il banner delle pagine legali è il riquadro «legal» in Pagine.
