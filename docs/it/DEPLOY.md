# Deploy e hosting — House of Venus

Versione inglese: [../DEPLOY.md](../DEPLOY.md). Guida passo passo per lavorare sul codice da solo:
[GUIDA-REPOSITORY.md](GUIDA-REPOSITORY.md).

Tutto quello che serve per mettere online il sito: su Hostinger (come oggi), a mano su Hostinger, oppure su
qualsiasi altro server. Qui non c'è niente di segreto: i segreti stanno solo in Supabase e nelle variabili
d'ambiente dell'hosting.

## 1. Come funziona oggi (Hostinger, automatico)

| Voce | Valore |
|---|---|
| Hosting | Hostinger Cloud, account `u866475500`, sito `houseofvenus.pl` (anche `www.`) |
| Indirizzo di prova | https://august-olivedrab-shark-11.hostingersite.com |
| Sorgente | GitHub `Adonis4Uit/HOV2027`, ramo `main`, deploy automatico da Git **acceso** (ogni push su `main` pubblica) |
| Node.js | 22 |
| Gestore pacchetti | pnpm (`packageManager: pnpm@10`), `.npmrc` → `node-linker=hoisted` (node_modules piatta; necessaria, vedi sotto) |
| Tipo di app | `other` |
| Cartella principale | radice della repository (`.`) |
| Script di build | `build:web` (nel `package.json` principale → `turbo run build --filter=@hov/web`) |
| Cartella di output | `.` |
| File di avvio | `apps/web/.next/standalone/apps/web/server.js` |
| Variabili d'ambiente | nessuna necessaria (vedi §4) |
| CDN | CDN di Hostinger **accesa**, cache del server accesa |
| SSL | Let's Encrypt, reindirizzamento HTTPS acceso |

Un deploy dura circa 3–6 minuti. Quando è finito **svuota la cache della CDN**, altrimenti i visitatori possono
vedere per un po' le pagine vecchie: hPanel › Sito web › Prestazioni › CDN › *Svuota cache*, oppure con il
connettore di Hostinger l'operazione `hosting_cache_clear { domain: "houseofvenus.pl" }`.

Cosa fa `build:web` (`apps/web/package.json`):
1. `node scripts/media-manifest.mjs` — elenca le immagini di `public/media` per la libreria immagini dell'admin.
2. `next build` — `output: "standalone"` (vedi `next.config.ts`): un `server.js` autonomo con i `node_modules`
   che servono.
3. `node scripts/standalone-assets.mjs` — copia `.next/static` e `public/` nella cartella standalone, così
   `server.js` serve da solo tutto il sito.

Perché `node-linker=hoisted`: Hostinger copia la build e risolve i collegamenti simbolici; la struttura di pnpm
con i collegamenti, quella predefinita, dentro il server standalone si rompe.

Perché `src/proxy.ts` e non `middleware.ts`: in Next.js 16 il middleware si chiama proxy.

### Controllare un deploy
- hPanel › Siti web › houseofvenus.pl › Deployments (log della compilazione), oppure il connettore
  `hosting_get-deployment { domain: "houseofvenus.pl" }`.
- Apri https://houseofvenus.pl/api/ping — risponde `ok` quando il server è acceso.
- Una compilazione fallita lascia online la versione di prima.

### Tornare indietro
Annulla il commit sbagliato su `main` (`git revert <sha> && git push`): il deploy automatico pubblica il codice
di prima. Le modifiche al database aggiungono soltanto (non distruggono mai), quindi tornare indietro con il codice
è sicuro.

## 2. Deploy a mano su Hostinger (senza GitHub)

1. Sul tuo computer: `pnpm install` e poi `pnpm build:web` (Node 22, pnpm 10).
2. Comprimi in zip la cartella `apps/web/.next/standalone` (contiene già `apps/web/server.js`,
   `apps/web/.next/static`, `apps/web/public` e `node_modules`).
3. hPanel › Siti web › il tuo sito › **Node.js** › Impostazioni: tipo di app *Other*, Node 22, file di avvio
   `apps/web/server.js` (relativo alla cartella che carichi), nessuno script di build.
4. Carica lo zip con *Deploy da archivio* (oppure File Manager → `public_html`, poi *Deploy*).
5. Svuota la CDN.

In alternativa: carica tutta la repository come archivio e usa le stesse impostazioni del §1 (script di build
`build:web`, file di avvio `apps/web/.next/standalone/apps/web/server.js`).

## 3. Qualsiasi altro server (VPS, Docker, altro hosting)

Requisiti: Node.js 22+, pnpm 10, 1 GB di RAM per la compilazione (il server acceso usa circa 200–350 MB).

```bash
git clone https://github.com/Adonis4Uit/HOV2027.git && cd HOV2027
pnpm install
pnpm build:web
# avvio (porta e indirizzo vengono letti dall'ambiente)
PORT=3000 HOSTNAME=0.0.0.0 node apps/web/.next/standalone/apps/web/server.js
```

Per tenerlo sempre acceso usa PM2 o systemd:

```bash
npm i -g pm2
PORT=3000 HOSTNAME=127.0.0.1 pm2 start apps/web/.next/standalone/apps/web/server.js --name hov
pm2 save && pm2 startup
```

Nginx davanti (HTTPS con certbot):

```nginx
server {
  server_name houseofvenus.pl www.houseofvenus.pl;
  client_max_body_size 25m;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}
```

Poi `sudo certbot --nginx -d houseofvenus.pl -d www.houseofvenus.pl` per il certificato HTTPS.

Docker (minimo):

```dockerfile
FROM node:22-slim AS build
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile && pnpm build:web
FROM node:22-slim
WORKDIR /app
COPY --from=build /app/apps/web/.next/standalone ./
ENV PORT=3000 HOSTNAME=0.0.0.0 NODE_ENV=production
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
```

Importante su un hosting nuovo:
- **URL di Supabase Auth**: Supabase › Authentication › URL Configuration: *Site URL* = il nuovo dominio, e aggiungi
  `https://<nuovo-dominio>/**` tra i Redirect URLs (altrimenti i link di accesso e il reset della password non
  funzionano).
- `SITE_URL` viene da `NEXT_PUBLIC_SITE_URL` (predefinito `https://houseofvenus.pl`, `src/lib/site-url.ts`): imposta
  la variabile sul nuovo hosting se cambia il dominio (si legge durante la compilazione, quindi ricompila dopo).
- L'ottimizzatore delle immagini (`/_next/image`) ha bisogno di `sharp` (si installa con Next). Se puoi, tieni
  `.next/cache` tra un riavvio e l'altro: lì restano le immagini ridimensionate.
- Se puoi metti una CDN davanti e svuotala dopo ogni deploy.

## 4. Variabili d'ambiente e segreti

Il sito per funzionare **non** ha bisogno di variabili d'ambiente: l'URL di Supabase e la chiave *pubblica* sono in
`src/lib/supabase/config.ts` (pubbliche per scelta, protette dalla Row Level Security). Facoltative:

| Variabile | A cosa serve |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | un altro progetto Supabase (durante la compilazione) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | la sua chiave pubblica (durante la compilazione) |
| `NEXT_PUBLIC_SITE_URL` | l'indirizzo pubblico se non è houseofvenus.pl (durante la compilazione) |
| `PORT`, `HOSTNAME` | dove ascolta `server.js` |

I segreti **non** stanno mai nella repository né in chat:
- Chiave API di Resend, segreto del Send-Email hook, token di Instagram → Supabase Vault, impostati da
  Admin › E-mails / Social (`admin_set_mail_secret`).
- Segreti delle Edge Function (Supabase › Edge Functions › Secrets) per `hov-mail`, `hov-social`, `hov-import`.
- Future chiavi di pagamento (Stripe, Przelewy24) e spedizione → variabili d'ambiente di Hostinger o segreti di
  Supabase (vedi [PAGAMENTI-E-SPEDIZIONI.md](PAGAMENTI-E-SPEDIZIONI.md)).

## 5. Supabase (database, accessi, file, funzioni)

- Progetto `kwtphyuywrnlxulanqsd`, regione eu-west-1, URL `https://kwtphyuywrnlxulanqsd.supabase.co`.
- Le migrazioni si applicano con il connettore di Supabase (`apply_migration`) o con lo SQL Editor, sempre
  **aggiungendo**.
- Storage: bucket pubblico `media` (caricamenti dello staff), `social`, `avatars`.
- Edge Function: `hov-mail` (tutte le e-mail con Resend), `hov-social` (aggiornamento dei social), `hov-import`,
  `hov-admin` (account di prova). Si pubblicano con `supabase functions deploy <nome>` (vedi la guida della
  repository §5).
- Cron (pg_cron): `hov-refresh-fx` (cambio EUR dalla NBP, ogni 6 ore), `hov-social-sync` (ogni giorno alle 05:17),
  `hov-keep-awake` (chiama `/api/ping` ogni 4 minuti così l'app Node non si addormenta mai).
- Accessi: e-mail + password; chiavi di Google / Facebook solo dentro Supabase.

## 6. Dominio, DNS e posta

- Dominio su Hostinger, DNS gestiti in hPanel.
- Casella aziendale **hov@houseofvenus.pl** (Hostinger Mail, record MX di Hostinger). È anche l'indirizzo di contatto
  mostrato sul sito (Admin › Settings › Contacts).
- Le e-mail automatiche partono con **Resend** (id del dominio `08ad1ea2-4858-44c8-b678-d2f9459fe784`): il TXT
  `resend-domain-verification`, i record DKIM e SPF del sottodominio di invio sono nella stessa zona DNS. Non
  cancellarli quando modifichi i record MX: Hostinger Mail e Resend convivono.

## 7. Dopo un deploy — lista di controllo

1. Aspetta la compilazione (3–6 minuti) → svuota la CDN.
2. Apri la home in una finestra in incognito, cambia lingua, apri un prodotto, lo shop e `/admin`.
3. `/sitemap.xml` e `/robots.txt` rispondono.
4. Se qualcosa sembra vecchio, svuota di nuovo la cache e ricarica con Ctrl+Shift+R.
