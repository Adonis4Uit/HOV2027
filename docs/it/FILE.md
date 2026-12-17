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

## Super amministratore
L'account adonis.gagliardi@gmail.com è **Super amministratore** (ruolo Admin + il segno super, un solo account). Gli
admin gestiscono utenti e altri admin come prima; nessuno tranne il super amministratore modifica l'account super.
Solo il super amministratore decide chi apre la cartella privata e ne cambia le password.
