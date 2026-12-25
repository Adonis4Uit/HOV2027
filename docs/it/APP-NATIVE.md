# Le app native — «HOV Venus App» per Android e «House of Venus» per Windows / Linux

Tutto è in `native/`. Le pagine sono il **sito dal vivo**: quello che cambi su houseofvenus.pl o nella dashboard è
già nelle app, senza una versione nuova. Una versione nuova serve solo per la «finestra» intorno (icona, menu,
link, pagina offline…).

| App | Cosa apre | File che ottieni |
| --- | --- | --- |
| **HOV Venus App** (Android, Capacitor 8) | solo `houseofvenus.pl/hovapp` | `HOV-Venus-App-<v>.apk` |
| **House of Venus** (Windows e Linux, Electron) | la boutique **e** la HOV Venus App (menu: Ctrl+1 boutique, Ctrl+2 app) | `House-of-Venus-Setup-<v>.exe` (installer), `House-of-Venus-Portable-<v>.exe`, `House-of-Venus-<v>.AppImage` |

Si scaricano dalle Release del repository, etichetta `native-v<versione>` (la più nuova è «Latest»):
https://github.com/Adonis4Uit/HOV2027/releases/latest

## Versioni (regola)
* Una sola versione per tutte le app native: `native/VERSION`. **Parte da 1.0.0 e sale sempre di 0.0.1**
  (1.0.1, 1.0.2 … 1.0.9, 1.1.0 …), mai salti. Le novità vanno in `native/CHANGELOG.md` (`## x.y.z`, EN + IT).
* Push su `main` con una modifica in `native/` → GitHub Actions (`.github/workflows/native.yml`) costruisce l'APK,
  l'installer e il portable per Windows e l'AppImage per Linux, e crea la Release `native-v<versione>` se non c'è
  ancora (se c'è, sostituisce i file). Il repository è pubblico: queste build non consumano minuti.
* Il `versionCode` di Android viene dalla versione (1.2.3 → 10203): ogni APK nuovo si installa sopra il vecchio.

## Android: come si comporta
* Le pagine dell'app restano dentro; le pagine della boutique si aprono in una scheda del browser. Il ritorno
  dall'accesso, il reset della password e i pagamenti (Stripe, Przelewy24) restano dentro.
* Accesso con Google / Facebook / Apple: quelle pagine rifiutano le finestre delle app, quindi l'app le apre nel
  browser e il ritorno torna dentro l'app come **App Link** (controllato da `apps/web/public/.well-known/assetlinks.json`).
  Anche i link a `/hovapp` nelle e-mail aprono l'app.
* Il sito capisce che è nell'app dallo user agent (`HOVApp/<v>` Android, `HOVDesktop/<v>` computer) e lì nasconde
  le offerte «installa l'app».
* Permesso della fotocamera per lo scanner. Pagina offline in PL / EN / IT.

* **Notifiche (dalla 1.0.3).** Nella finestra dell'app non c'è il Web Push, quindi si usa `@capacitor/local-notifications`: la pagina
  (`components/notifications/NativeReminders.tsx`) programma sul telefono i promemoria della cliente per i prossimi 30 giorni (al massimo 400) e li
  riprogramma a ogni visita o modifica; un tocco apre la pagina giusta dentro l'app. Canale `reminders`, icona bianca
  `res/drawable-*/ic_stat_hov.png`. La prima volta il telefono chiede il permesso. Gli avvisi del negozio (ordini, prezzi in calo…) arrivano
  sul telefono solo dal sito aperto in Chrome o dalla web app installata (Web Push). Una APK più vecchia dice «aggiorna».

* **Riquadri della schermata (dalla 1.0.4).** «Carta e Luna del giorno» e «Luna del giorno»: si mettono dall'app (Io › La mia Venere oggi › «Sulla
  schermata del telefono») oppure tenendo premuto un punto vuoto della schermata › Widget › HOV Venus App. Cambiano da soli, anche senza rete, nella
  lingua dell'app. La data di nascita resta sul telefono. Si spengono con l'interruttore «Widget per la schermata principale». Codice:
  `HomeWidgets.java`, `/api/hovapp/widget`. Sull'iPhone un sito non può mettere riquadri: la pagina spiega la scorciatoia.

## La chiave di firma (importante)
Il repository è **pubblico**, quindi la chiave di Android non è mai nel repository. Sta nel **Vault di Supabase**
(segreti `hov_android_ks` e `hov_android_pass`). La build chiede a GitHub un token firmato e lo manda alla funzione
`hov-sign`, che controlla che sia proprio questo repository, il ramo `main` e il workflow `native.yml` prima di dare
la chiave. La build controlla l'impronta della firma
(`72:FB:57:BE:9D:CB:65:48:B5:77:65:91:3B:BE:C5:66:21:30:E9:91:7F:4D:7B:50:E8:20:36:E3:AB:F3:68:BE`).
**Non perdere e non cambiare mai questa chiave**: ogni APK futuro deve essere firmato con lei, altrimenti non si
installa sopra il precedente.

## Windows: cosa aspettarsi
* Non è firmata con un certificato a pagamento: la prima volta Windows SmartScreen dice «Windows ha protetto il PC»
  → «Ulteriori informazioni» → «Esegui comunque». Il portable parte senza installare.
* 8 secondi dopo l'avvio l'app controlla se c'è una versione nuova (Aiuto › Controlla aggiornamenti) e propone il
  download (Windows: l'installer, Linux: l'AppImage).
* Impostazioni (pagina di avvio boutique / app / ultima pagina, grandezza della finestra, zoom) in `settings.json`
  nella cartella dei dati dell'app.

## Cambiare qualcosa
* Finestra Android: `native/android/capacitor.config.json` e `native/android/android/` (Java, icone, splash).
* App per computer: `native/desktop/main.js` (menu, testi PL / EN / IT, link), `preload.js`, `offline.html`, icone
  in `native/desktop/build/`.
* **Senza internet (dalla 1.0.2).** Durante la compilazione `native/android/pack.mjs` prende dal sito una prima copia dell'app (32 pagine × 3
  lingue, programma, immagini: circa 40 MB in più nell'APK) e `OfflinePack.java` la usa quando il telefono non ha rete. La copia più nuova,
  tenuta dalla pagina, ha la precedenza (`docs/it/HOV-APP.md` › Senza internet). Sul computer serve prima una visita con la rete.
* Poi alza `native/VERSION` di 0.0.1, aggiungi la sezione `## x.y.z` in `native/CHANGELOG.md` e fai il push.
