# L'IA in House of Venus

Versione inglese: [../AI.md](../AI.md).

Tutto quello che chiede qualcosa a un'IA passa da due Edge Function di Supabase. Le chiavi stanno solo in
**Supabase › Edge Functions › Secrets**: mai nel codice, mai in chat.

| Funzione | Cosa fa | Chi la può usare |
| --- | --- | --- |
| `hov-vision` | Legge le foto: scanner del viso (colori, stagione, sottotono), controllo del capo, scanner dell'armadio | tutti (con limiti al giorno); lo staff senza limiti |
| `hov-ai` | Testi: Venus Assistant (chat agentica che legge i dati del negozio), scrittura, traduzioni, riassunti | solo staff |

Ogni chiamata viene scritta nella tabella `vision_calls` (tipo, modello, tempo, token, costo, errore). La legge solo lo staff.

## Dove si cambia: Admin › Intelligenza artificiale

(anche Admin › HOV APP › IA)

* **Panoramica**: acceso/spento, chiamate e costo di oggi, 7 e 30 giorni, per modello e per strumento, ultimi errori.
* **Venus Assistant**: la chat del team. Legge ordini, capi, iscritti, letture, HOV APP e costi dell'IA (solo lettura:
  non può cambiare niente). Le chat restano in questo browser.
* **Studio testi**: scrivi, traduci (polacco/inglese/italiano), riassumi, con esempi pronti.
* **Modelli testo**: i modelli di ogni compito (assistente, scrittura, traduzioni, riassunti), provati in ordine;
  stile della casa, creatività, risposta più lunga, secondi per modello, cosa può leggere l'assistente.
  **Impostazioni predefinite** rimette tutto com'era.
* **Fornitori e chiavi**: quali chiavi ci sono e ogni fornitore di testo con il suo stato.
* **Modelli foto**, **Strumenti**, **Limiti e costi**, **Istruzioni all'IA**, **Laboratorio di prova**, **Registro**,
  **Guida**: la parte delle foto (chiave `vision` di `site_settings`).

## Fornitori

I modelli si scrivono `fornitore:modello` (per le foto i modelli NanoGPT non hanno prefisso e quelli ArliAI iniziano con `arliai:`).

| Fornitore | Chiave (secret di Supabase) | Note |
| --- | --- | --- |
| OVHcloud AI Endpoints (`ovh:`) | nessuna | gratis, funziona subito (limiti per indirizzo). Buoni: `DeepSeek-V4.1-Flash-1017`, `Meta-Llama-3_3-70B-Instruct` |
| Kilo Gateway (`kilo:`) | nessuna | modelli gratis, spesso «ragionanti» (più lenti) |
| NanoGPT (`nano:`) | `NANOGPT_API_KEY` | abbonamento, usato anche per le foto |
| ArliAI (`arliai:`) | `ARLIAI_API_KEY_TEXT` | piano illimitato, senza registri. `Qwen3.8-27B` legge anche le foto |
| Groq (`groq:`) | `GROQ_API_KEY` | piano gratuito, molto veloce |
| Google Gemini (`gemini:`) | `GEMINI_API_KEY` | piano gratuito di AI Studio |
| OpenRouter (`openrouter:`) | `OPENROUTER_API_KEY` | i modelli che finiscono con `:free` sono gratis |
| Mistral (`mistral:`) | `MISTRAL_API_KEY` | piano gratuito «experiment» |

Per aggiungerne uno: crea la chiave sul sito del fornitore, aggiungila in Supabase › Edge Functions › Secrets con il
nome della tabella, poi metti i suoi modelli in **Modelli testo** (il pulsante «Carica i modelli di» li elenca).

`ARLIAI_API_KEY_IMAGE` è pronta per creare immagini (non ancora usata).

## Impostazioni

`site_settings`: chiave `vision` (foto) e chiave `ai` (testi). I valori predefiniti sono in
`apps/web/src/lib/vision-settings.ts`, `apps/web/src/lib/ai-settings.ts` e, come copia, in cima a ogni Edge Function:
cambiali insieme.

## Sicurezza

* La chiave di NanoGPT è stata incollata una volta in chat: creane una nuova su nano-gpt.com e sostituisci il secret
  `NANOGPT_API_KEY` (stesso nome), poi cancella la vecchia.
* Le foto vengono mandate una volta, ridotte a circa 1024 px, e non vengono salvate.
* L'assistente legge soltanto (non scrive) e risponde solo agli account dello staff.

## AI Venus Studio (`/aistudio`) e AI Venus Mini (`/admin/ai`) — sessione 20

**AI Venus Studio** è il grande spazio dell'IA (menu della dashboard, anche `/aistudio?s=<sezione>`). Sezioni:
Panoramica, Chat, Studio immagini, **ArliAI Image Studio**, Libreria, Prompt, Modelli, Costi, Controllo, App,
Impostazioni, Guida. **AI Venus Mini** è quello piccolo dentro Admin › IA (e HOV APP › IA).

* **Chat**: chat interne salvate per lo staff, personalità per chat, foto, Venus + IA o IA pura.
* **Studio immagini**: tutti i modelli di immagini di NanoGPT, ArliAI e dei servizi gratuiti. Si sceglie **prima il
  servizio** (pulsanti con l'icona del sito, quanti modelli e l'etichetta del costo), poi il modello: l'elenco è
  diviso per servizio. Formato, quante, passi, guida, seed, prompt negativo, foto di riferimento (img2img), effetti
  salvati come nuova immagine, ingrandimento.
* **ArliAI Image Studio** (`?s=arliai`): lo studio SD.Next completo di ArliAI (illimitato con l'abbonamento).
  Crea / Da una foto / Ritocca con maschera (pennello, gomma, annulla, inverti) / Ingrandisci / Coda. Catalogo dei
  modelli con categorie (foto, anime, semi-realistico, veloci, senza censura, Qwen, Lumina), preferiti, impostazioni
  consigliate del modello («Usa le impostazioni del modello»), sampler, upscaler e LoRA letti dal vivo, clip skip,
  flow shift, hires fix, correzione volti, tiling, seed di variazione, negativi pronti, aiuto IA per il prompt e
  «prompt dalla foto», preset, ultime impostazioni, seed vero di ogni immagine, confronto prima/dopo, sfocatura privacy
  (H) e nascondi veloce (Esc). Può usare anche i modelli degli altri servizi («Anche i modelli degli altri servizi»,
  poi scegli il servizio).
* **Libreria**: tutte le immagini caricate e create (tabella `ai_images`: origine, album, preferita, 18+, tag).
* **Prompt**: archivio dei prompt con i loro risultati (tabella `ai_prompts`).
* **Costi**: costo reale (quanto pagato) e ipotetico (prezzo di listino degli stessi token) per modello; abbonamenti
  (NanoGPT Pro 12 $, ArliAI Core 15 $ di base: correggili con i tuoi piani veri). I campi numerici si possono svuotare.
* **Controllo**: interruttori **IA totale**, **IA nell'admin del sito**, **IA nell'admin dell'app**; **Venus + IA /
  IA pura** per ogni posto; e **Servizi attivi**.

### Servizi attivi (spegnere un servizio a pagamento)

Abbonamenti e crediti finiscono: in **Controllo › Servizi attivi** (anche in Costi e nel Mini) ogni servizio ha un
interruttore. Un servizio spento viene saltato ovunque (chat, testi, immagini, foto di `hov-vision`, ingrandimento);
quelli gratuiti continuano a funzionare. «Solo servizi gratuiti» spegne tutti quelli in abbonamento/a pagamento,
«Accendi tutti» e «↺ Predefiniti» rimettono tutto. Salvato in `site_settings.ai.off` (elenco dei servizi).
Se tutti i modelli di un compito sono di servizi spenti, compare un messaggio chiaro (errore `provider_off`).

### Etichette del costo

Accanto a ogni nome di servizio e di modello c'è una piccola etichetta colorata:
verde **Gratis**, azzurro **Prova**, viola **Abbonamento** (incluso in un abbonamento attivo), indaco **Abbon. + pag.**
(alcuni modelli inclusi, altri a pagamento: NanoGPT), ambra **Gratis + pag.** (OpenRouter: i modelli `:free` gratis,
gli altri a pagamento), rosso **A pagamento**, grigio **Spento** (spento in Servizi attivi). Negli elenchi a tendina,
dove i colori non si vedono, c'è un pallino 🟢 🔵 🟣 🟡 🔴 ⚫. «Cosa vogliono dire le etichette» apre la legenda.
Le etichette seguono subito interruttori e abbonamenti (`lib/ai-bill.ts`).

### Chiavi Gemini

Una chiave di AI Studio è il piano gratuito; Gemini PRO (l'abbonamento dell'app) non alza i limiti delle API.
Altre chiavi solo da altri progetti Google Cloud, come segreti in più `GEMINI_API_KEY_ADO2`, `_ADO3`…: quando una
finisce la quota si usa la successiva. Vale per ogni servizio con «più chiavi» (nome del segreto + `_` + qualsiasi cosa).

Altri servizi gratuiti pronti (basta aggiungere il segreto): `GROQ_API_KEY`, `CEREBRAS_API_KEY`, `MISTRAL_API_KEY`,
`SAMBANOVA_API_KEY`, `NVIDIA_API_KEY`, `HF_TOKEN`, `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`, `ZAI_API_KEY`,
`COHERE_API_KEY` (prova).
