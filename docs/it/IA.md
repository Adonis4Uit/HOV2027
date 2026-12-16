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
