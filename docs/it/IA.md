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

## Sessione 21: skin, Venus AI Chat, cartella privata, password dello studio

### Aspetto dello studio
AI Venus Studio › **Impostazioni** › «Aspetto e ingresso dello Studio». Tre aspetti: **Avorio (chiara)**, la predefinita,
**Prugna e avorio (media)**: menu prugna scuro e pagine chiare, **Notte (scura)**: il primo aspetto. «Torna al predefinito» rimette Avorio con la
password accesa.

### Password dello studio
Nella stessa scheda c'è l'interruttore «Chiedi la password dello Studio all'ingresso» (acceso di serie). Da acceso, ogni
admin scrive la password dello studio una volta per sessione del browser. Il titolare la cambia in **Cartella privata ›
Impostazioni della cartella › Password dello studio**.

### Venus AI Chat
Nel menu dopo «Chat» (la chat semplice resta). Cosa fa:
* chat salvate per persona, con **progetti**, **chat fissate**, ricerca in tutte le chat e **chat temporanea** (tasto
  con l'orologio);
* **modello**: pulsante in alto → per servizio, con l'etichetta del costo; la stella tiene i preferiti; «Carica tutti i
  modelli» mostra tutto il catalogo di un servizio; **Automatico** usa le catene delle Impostazioni;
* **Venus + IA / IA pura**, e **Senza filtri** (modelli senza censura, strumento privato del team);
* **assistenti** (stylist, copywriter, social, astrologa, traduttrice, SEO, assistenza clienti, analista, insegnante,
  sviluppatore, prompt engineer) e i tuoi;
* **impostazioni della chat** (tasto con i cursori): istruzioni, lunghezza, tono, modalità studio, pensa a fondo,
  creatività, su di te, grandezza del testo, Invio manda, torna al predefinito, «Riassumi e continua»;
* scrivi **/** per i comandi (summary/riassumi, translate/traduci, table/tabella, proscons/procontro, outline/scaletta,
  titles/titoli, formal/formale, friendly/informale, fix/correggi, email, instagram, product/prodotto, seo,
  explain/spiega, ideas/idee, img/immagine, new/nuova, export/esporta);
* foto (graffetta, incolla, trascina, libreria), archivio prompt, dettatura, «Migliora la domanda», modalità immagine;
* sotto ogni risposta: copia, rifai, rifai con un altro modello, ascolta, stella, buona / non va, e in «…» più breve,
  più lunga, più semplice, traduci, nuova chat da qui, immagine da questa, togli;
* **Confronta modelli** (tasto con le due colonne): l'ultima domanda a 2–3 modelli, tieni la risposta che preferisci;
* esporta in .md e i numeri della chat.
Le foto non restano nella chat salvata (solo un segno).

### Cartella privata
Solo il titolare vede la sezione **Cartella privata** (e-mail in Impostazioni della cartella › Chi può usarla).
* Si sblocca con la password della cartella. Viene chiesta di nuovo quando ricarichi la pagina.
* **Creare qualcosa di privato**: in Studio immagini, ArliAI Image Studio, AI Mini › Immagini e nella modalità immagine
  di Venus AI Chat c'è l'interruttore **Privata** (lucchetto). Finché è acceso, quello che crei va solo nella cartella.
* **Rendere privata un'immagine già fatta**: Libreria → apri l'immagine → «Rendi privata».
* Nella cartella: guarda, scarica, copia il prompt, preferita, «Rendi pubblica» (torna in libreria), elimina.
* Le immagini private stanno in uno spazio privato: non hanno un indirizzo pubblico, non sono nella libreria, nei
  selettori, sul sito o nell'app. Le password sono salvate solo come impronta; 8 errori = 10 minuti di pausa.

### Scanner
La foto va all'IA mentre gira l'animazione della scansione; un cerchio con la percentuale mostra l'attesa; la prima cosa
che leggi è quello che l'IA ha visto (il capo descritto), poi colori, stagione e il resto.

## Sessione 22: visualizzatore, librerie, impostazioni consigliate

### Visualizzatore a tutto schermo (ovunque)
Tocca un'immagine nella Libreria, nella Cartella privata, nello Studio immagini o in ArliAI Image Studio: si apre a tutto
schermo. Zoom con due dita, con la rotella, con un doppio tocco o con i pulsanti + / − («Adatta» torna indietro);
trascina per spostarti, scorri o usa le frecce per l'immagine successiva; la striscia in basso le mostra tutte.
«Info» apre la stessa scheda ovunque: tipo, provenienza, data, modello, prompt, costo, impostazioni, album, tag e i
pulsanti (preferita, usa il prompt, usa come riferimento, salva prompt, ingrandisci ×2, copia link, apri a grandezza
piena, scarica, rendi privata / pubblica, elimina).

### Librerie
Libreria e Cartella privata hanno tre viste (griglia, grandi, elenco), gli album come pulsanti e «Seleziona»: spunti le
immagini e poi le sposti in un album (o «Senza album»), le metti o togli dalle preferite, le rendi private (libreria) o
pubbliche (cartella) oppure le elimini. Nella cartella puoi filtrare anche Create / Modificate / Caricate.
L'interruttore «Privata» accanto a «Carica foto» manda i caricamenti direttamente nella cartella privata.

### Studio immagini
«IA pura» è scelta di base. Mentre lavora, il pulsante rosso «Ferma» mostra il numero dell'immagine e i secondi; ogni
immagine compare appena è pronta, l'ultima in grande e le altre sotto «Questa sessione».

### Impostazioni consigliate (tutti e due gli studi)
Sotto il modello scelto una scheda dorata mostra i valori di partenza migliori (passi, CFG, sampler, misura, prompt
negativo) e i tag Senza censura / 18+ / Da foto / Ritocco. I valori già in uso sono verdi. «Usa le impostazioni del
modello» li applica, «Predefinite del servizio» li toglie; «Applica da sole quando scelgo un modello» (accesa di base)
lo fa a ogni scelta.

## Letture approfondite (tarocchi, numeri, Matrice, cielo, «parla con le carte»)
Dashboard › IA › **Letture approfondite**, oppure la scheda **Letture IA** dentro Tarocchi, Numerologia e Astrologia (lì solo le letture di quell'argomento).
* **Letture e terminale**: tutte le letture, in diretta. Aprendone una: chi l'ha chiesta, il testo, il voto automatico, il terminale, i token passo per passo, che cosa è stato inviato e che cosa è tornato.
* **Modelli**: l'ordine per tutte le letture (primo, secondo, terzo…) e, se vuoi, uno solo per una lettura. «Mostra chi scriverà» dice l'ordine reale. Dopo i tuoi provano i modelli della casa, a meno che la riserva sia spenta in Report › Regole IA.
* **Prompt**: chi scrive, la richiesta, l'aggiunta Couture, la conversazione; poi, per ogni lettura, di che cosa parla, parole, capitoli, libertà, token, accesa/spenta. «Torna al predefinito» rimette il testo della casa. Le parole tra graffe si riempiono all'invio.
* **Prova**: scrive con le impostazioni che vedi, anche non salvate. Non toglie punti e non finisce nel conto di nessuno. «Mostra che cosa inviamo» non costa niente.
* **Numeri**: chiamate, tempo, token e costo degli ultimi 30 giorni, per lettura e per modello.
* **Limiti e registro**: letture e domande al giorno a persona, giorni di registro, spegnerlo, svuotarlo. Prima dell'apertura spegnilo o accorcialo: contiene nomi, date di nascita e domande dei clienti.

I prompt dei **report** sono in Dashboard › IA › Generatori · report › **Regole IA**, sotto le regole.
