# Lavorare con la repository — guida per il proprietario

Scritta il 16 dicembre 2026 per Adonis. Versione inglese: [../REPOSITORY-GUIDE.md](../REPOSITORY-GUIDE.md).

Questa guida serve per i giorni in cui vuoi cambiare o pubblicare il sito **da solo**, senza Claude: cosa c'è nella
repository, come farla girare sul tuo computer, come una modifica arriva su houseofvenus.pl, come annullare una
modifica sbagliata e come spostare il sito su un altro hosting. I dettagli tecnici dell'hosting sono in
[DEPLOY.md](DEPLOY.md).

---

## 1. Il quadro generale

```
il tuo computer / sito di GitHub / Claude
          │  git push (ramo main)
          ▼
GitHub  Adonis4Uit/HOV2027  ──(deploy automatico)──►  Hostinger: compila e avvia il server Node.js  ──►  houseofvenus.pl
                                                                                              │
                                           Supabase (database, accessi, file, e-mail) ◄───────┘
```

* **GitHub** conserva il codice. Ogni modifica è un *commit*; il ramo `main` è quello che è online.
* **Hostinger** controlla `main`: a ogni push scarica il codice, lo compila (circa 4–6 minuti) e riavvia il sito. Se
  la compilazione fallisce, resta online la versione di prima: non si rompe niente.
* **Supabase** è il database (prodotti, ordini, utenti, testi modificati dall'Admin, immagini caricate dall'Admin).
  Non è nella repository e un deploy non lo tocca: un deploy del codice non cancella mai dati.
* Quasi tutto quello che vedi sul sito (testi, immagini, menu, prezzi, sezioni) si modifica dall'**Admin**, non dal
  codice. La repository serve solo per funzioni nuove o correzioni.

---

## 2. Cosa c'è nella repository

| Cartella / file | Cos'è |
| --- | --- |
| `apps/web` | **Il sito** (Next.js 16, React 19, Tailwind 4). È quello che gira su houseofvenus.pl. |
| `apps/web/src/app` | Le pagine. `[locale]` = lingua (pl, en, it); `(site)` = sito pubblico, `admin` = pannello admin, `hovapp` = HOV APP, `api` = piccole rotte del server. |
| `apps/web/src/components` | I pezzi delle pagine (header, shop, calcolatore, editor dell'admin…). |
| `apps/web/src/lib` | La logica: prezzi, astrologia, impostazioni, azioni del server (`lib/actions`), client di Supabase. |
| `apps/web/messages/pl.json`, `en.json`, `it.json` | **Tutti i testi predefiniti** nelle tre lingue. I testi cambiati dall'Admin hanno la precedenza. |
| `apps/web/public` | Immagini, icone, video, font che partono con il sito. |
| `packages/astro` | I calcoli astrologici (pianeti, segni, carte del cielo). |
| `packages/*` (gli altri), `apps/api`, `apps/mobile` | Codice condiviso e app future (non online). |
| `supabase/functions` | Le Edge Function di Supabase (`hov-mail` e-mail, `hov-admin` account di prova, `hov-social`, `hov-import`). |
| `docs/` | La documentazione (questa guida, deploy, database, admin, brand, pagamenti e spedizioni, handoff). |
| `CLAUDE.md` | Le regole che ogni sessione di Claude segue. |
| `package.json`, `pnpm-lock.yaml`, `turbo.json`, `.npmrc` | Configurazione della compilazione. Non cambiarli se non sai perché. |

La struttura del database è descritta in [../DATABASE.md](../DATABASE.md); il pannello admin in
[../ADMIN.md](../ADMIN.md) (in inglese).

---

## 3. Piccola modifica senza computer (sito di GitHub)

Va bene per un errore di battitura in un testo predefinito o una piccola correzione.

1. Apri https://github.com/Adonis4Uit/HOV2027 ed entra con il tuo account.
2. Trova il file (premi `t` e scrivi il nome, per esempio `it.json`).
3. Premi la matita ✏️ (*Edit this file*), cambia il testo, lascia virgolette e virgole come sono.
4. *Commit changes…* → scrivi cosa hai cambiato → *Commit directly to the main branch* → *Commit changes*.
5. Hostinger fa partire il deploy da solo. Dopo 5–6 minuti: svuota la cache della CDN (§6) e controlla il sito.

⚠️ Una virgola o una virgoletta mancante in un file `.json` fa fallire la compilazione. Il sito resta sulla versione
di prima, ma la tua modifica non va online finché non la correggi. Nel dubbio cambia i testi da **Admin › Content**
(l'editor dei testi): nessun deploy e non si può rompere niente.

Per modifiche più grandi nel browser: nella pagina della repository premi `.` (punto) e si apre l'editor completo
(github.dev).

---

## 4. Lavorare sul tuo computer

### 4.1 Da installare una volta

| Programma | Come |
| --- | --- |
| **Git** | https://git-scm.com (su Windows lascia le opzioni predefinite). |
| **Node.js 22** | https://nodejs.org → versione 22 LTS (oppure con nvm: `nvm install 22`). |
| **pnpm 10** | Nel terminale: `corepack enable` e poi `corepack prepare pnpm@10 --activate` (oppure `npm i -g pnpm@10`). |
| Un editor | Visual Studio Code va benissimo. |

### 4.2 Scaricare il codice

```bash
git clone https://github.com/Adonis4Uit/HOV2027.git
cd HOV2027
pnpm install          # 2–5 minuti la prima volta
```

La repository è privata: Git ti chiede di entrare in GitHub (nella finestra del browser che si apre, oppure con un
token personale al posto della password). Non incollare mai quel token in una chat o in un file della repository.

### 4.3 Far girare il sito sul tuo computer

```bash
pnpm --filter @hov/web dev
```

Apri http://localhost:3000. Usa il database **vero** di Supabase (stessi prodotti, stessi utenti): ordini e modifiche
fatti qui sono veri. Per le prove usa un account di prova (Admin › Settings › Test, oppure Admin › HOV APP › Test).

### 4.4 Controllare prima di pubblicare

```bash
cd apps/web
npx tsc --noEmit -p .     # controllo dei tipi: non deve scrivere niente
cd ../..
pnpm build:web            # la stessa compilazione di Hostinger: deve finire senza "Error"
```

Se passano tutti e due, passerà anche il deploy.

### 4.5 Pubblicare

```bash
git add -A
git commit -m "Cosa ho cambiato, in una riga"
git pull --rebase         # prende le modifiche fatte nel frattempo (da Claude o su GitHub)
git push                  # → Hostinger fa partire il deploy
```

Poi svuota la cache della CDN (§6) e controlla il sito.

### 4.6 Regole da tenere (le stesse che segue Claude)

* Ogni testo che vede il visitatore esiste in **pl, en e it** (`messages/*.json`).
* Tutto deve restare modificabile dall'Admin, con il pulsante per tornare al predefinito.
* Nessun segreto (chiavi API, password, token) nel codice, in file `.env` messi su Git o in chat. I segreti vanno
  nelle variabili d'ambiente di Hostinger o nei segreti di Supabase.
* Le modifiche al database **aggiungono** soltanto (tabelle o colonne nuove), non cancellano né rinominano mai: una
  versione vecchia del codice deve continuare a funzionare.

---

## 5. Cambiare a mano il database o le Edge Function

### Database

* Pannello di Supabase → progetto `kwtphyuywrnlxulanqsd` → **SQL Editor**. Scrivi l'SQL e avvialo.
* Preferisci `create table if not exists`, `alter table … add column if not exists`. Mai `drop` sui dati veri.
* La Row Level Security è accesa: una tabella nuova ha bisogno delle sue regole (policy), altrimenti il sito non può
  leggerla.
* Scrivi cosa hai cambiato in `docs/DATABASE.md`.

### Edge Function (`supabase/functions/*`)

Con la CLI di Supabase (https://supabase.com/docs/guides/cli):

```bash
npm i -g supabase
supabase login
supabase link --project-ref kwtphyuywrnlxulanqsd
supabase functions deploy hov-mail           # oppure hov-admin, hov-social, hov-import
supabase secrets set NOME=valore             # un segreto per le funzioni
```

Cambiare il codice in `supabase/functions` e fare push su GitHub **non** aggiorna la funzione: va pubblicata con il
comando qui sopra (oppure da Claude con il connettore di Supabase).

---

## 6. Dopo ogni deploy

1. Aspetta la compilazione: hPanel › Siti web › houseofvenus.pl › **Deployments** (stato *Completed*).
2. **Svuota la CDN**: hPanel › Siti web › houseofvenus.pl › Prestazioni › **CDN** › *Svuota cache* (altrimenti
   alcuni visitatori vedono per un po' le pagine vecchie).
3. Apri il sito in una finestra in incognito; controlla home, un prodotto, lo shop, un calcolatore, `/admin`.
4. `https://houseofvenus.pl/api/ping` deve rispondere `ok`.

Se la compilazione è fallita: apri il log in Deployments, l'errore è verso la fine (di solito una virgola mancante in
un `.json` o un errore di tipo). Correggi e fai di nuovo push; nel frattempo resta online la versione di prima.

---

## 7. Annullare una modifica sbagliata

Sul computer:

```bash
git log --oneline -10          # trova il commit che ha rotto qualcosa
git revert <id-del-commit>     # crea un nuovo commit che lo annulla
git push
```

Su GitHub: pagina del commit → `...` → *Revert* (crea una pull request: uniscila in `main`).

Annullare il codice è sicuro perché il database cresce soltanto. I dati inseriti dall'Admin non vengono toccati.

---

## 8. Pubblicare altrove

### 8.1 Un altro sito su Hostinger (o dopo un reset)

1. hPanel › Siti web › *Aggiungi sito web* → **App Node.js** → *Importa da GitHub* (la prima volta collega l'account
   GitHub e autorizza la repository `HOV2027`).
2. Impostazioni di compilazione (esattamente queste):

   | Impostazione | Valore |
   | --- | --- |
   | Versione di Node | 22 |
   | Gestore pacchetti | pnpm |
   | Cartella principale (root) | (vuota = radice della repository) |
   | Comando / script di build | `build:web` |
   | Cartella di output | `.` |
   | File di avvio (entry file) | `apps/web/.next/standalone/apps/web/server.js` |
   | Ramo | `main`, deploy automatico acceso |

3. Variabili d'ambiente: non servono (URL e chiave pubblica di Supabase sono nel codice; metti
   `NEXT_PUBLIC_SITE_URL` solo se l'indirizzo non è houseofvenus.pl). Le chiavi di pagamenti e spedizioni, quando
   arriveranno, vanno qui (hPanel › Node.js › Variabili d'ambiente).
4. Collega il dominio (hPanel › Domini), attiva l'SSL e il reindirizzamento HTTPS, attiva la CDN.
5. **Supabase › Authentication › URL Configuration**: metti come *Site URL* il nuovo indirizzo e aggiungi
   `https://<nuovo-indirizzo>/**` nei *Redirect URLs*, altrimenti accessi e reset della password non funzionano.

### 8.2 Senza GitHub (caricare un archivio)

```bash
pnpm install
pnpm build:web
# comprimi in zip la cartella apps/web/.next/standalone
```

hPanel › Node.js › *Deploy da archivio*: carica lo zip, file di avvio `apps/web/server.js`, nessun comando di build.

### 8.3 Qualsiasi altro hosting

* **Un VPS (Hostinger VPS, Hetzner, OVH…)**: Node 22 + pnpm, `pnpm build:web`, avvia
  `node apps/web/.next/standalone/apps/web/server.js` con PM2, Nginx davanti con HTTPS (comandi precisi in
  [DEPLOY.md](DEPLOY.md) §3).
* **Docker** (Railway, Render, Fly.io, un tuo server): il Dockerfile in [DEPLOY.md](DEPLOY.md) §3.
* **Vercel / Netlify**: compilano Next.js da soli; imposta come cartella del progetto `apps/web` e installa con pnpm.
  Lì le impostazioni "standalone" non servono.

Qualunque sia l'hosting: aggiorna gli URL di Supabase Auth (§8.1 punto 5), imposta `NEXT_PUBLIC_SITE_URL` se cambia il
dominio e metti le chiavi di pagamenti e spedizioni nelle variabili d'ambiente del nuovo hosting.

---

## 9. Dove trovare le cose quando servono

| Voglio… | Dove |
| --- | --- |
| Cambiare un testo, un'immagine, un menu, un prezzo, una sezione | Admin (niente codice) |
| Capire perché una pagina mostra un errore | Supabase › Table editor › `client_errors` (errori dai browser dei visitatori), Hostinger › Deployments › log della compilazione |
| Vedere quali e-mail sono partite | Admin › E-mails › Log |
| Leggere cosa ha fatto Claude l'ultima volta | `docs/HANDOFF.md` (la parte più nuova è in fondo, in inglese) |
| Attivare pagamenti online e corrieri | [PAGAMENTI-E-SPEDIZIONI.md](PAGAMENTI-E-SPEDIZIONI.md) |
