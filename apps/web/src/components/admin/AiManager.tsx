"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * Admin › AI: the dashboard of everything the site and the HOV APP ask an AI to do (today: reading photos).
 * Shown in Admin › AI and inside Admin › HOV APP › AI. Settings are site_settings key `vision`
 * (src/lib/vision-settings.ts); calls are the table `vision_calls`; the work is done by the Supabase
 * Edge Function `hov-vision` with the secrets NANOGPT_API_KEY and ARLIAI_API_KEY_TEXT.
 */
import type { DeepSettings } from "@/lib/ai-prompts";
import { ChoosePhoto, TakePhoto } from "@/components/ui/PhotoButtons";
import { AiKeysCard } from "./AiKeysCard";
import { useLocale } from "next-intl";
import { Icon as SIcon } from "@/components/aistudio/Icon";
import { useEffect, useMemo, useState, useTransition } from "react";
import { setBill } from "@/lib/ai-bill";
import { NumInput } from "@/components/ui/NumInput";
import { Link, useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/save-setting";
import type { AiCall } from "@/lib/ai-admin";
import { cn } from "@/lib/cn";
import { askVision, toDataUrl, visionOp, type VisionKind } from "@/lib/vision";
import { VISION_DEFAULT, VISION_PRESETS, VISION_PRICES, type VisionSettings } from "@/lib/vision-settings";
import type { AiSettings } from "@/lib/ai-settings";
import { ModelChip } from "@/components/aistudio/ModelChip";
import { AiCosts } from "@/components/aistudio/AiCosts";
import { AiChat, AiProvidersList, AiStudio, AiTextSettings } from "./AiAssistant";
import { DeepManager } from "./DeepManager";
import { GenManager } from "./GenManager";
import type { GenSettings } from "@/lib/gen";
import { AiSwitches, BrainSettings, ProviderSwitches } from "@/components/aistudio/AiControl";
import { MediaLibrary } from "@/components/aistudio/MediaLibrary";
import { PromptVault } from "@/components/aistudio/PromptVault";
import { photoData } from "@/lib/ai-client";
import { libUpload, pickMedia } from "@/lib/ai-library";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass, labelClass, textareaClass } from "./ui";

const SUPA = "https://supabase.com/dashboard/project/kwtphyuywrnlxulanqsd";

const TXT = {
  en: {
    tabs: { overview: "Overview", control: "Switches · Venus + AI", library: "Library", prompts: "Prompts", assistant: "Venus Assistant", studio: "Text studio", gen: "Generators · reports", deep: "Deep readings", text: "Text models", providers: "Providers & keys", models: "Photo models", tools: "Tools", limits: "Limits & costs", brief: "AI brief", lab: "Test lab", log: "Log", guide: "Guide" },
    lead: "Everything the site and the HOV APP ask an AI to do, in one place: which AI, for which tools, how much it may spend, what it answered. The scans always keep working without AI: when it is off, slow or over its limits, the reading made on the phone is used.",
    on: "AI vision switched on", off: "AI vision switched off", master: "Master switch", masterHelp: "Off: no photo is sent to any AI; every scan uses only the reading made on the phone.",
    today: "Today", d7: "7 days", d30: "30 days", calls: "photos read", success: "answered", avgTime: "average time", cost: "cost", users: "people", spent24: "Spent in the last 24 h", budgetLeft: "left of the daily cap", noCap: "no daily cap",
    byModel: "By model", byTool: "By tool", lastErrors: "Last problems", none: "Nothing yet.", model: "Model", tool: "Tool", ok: "OK", fail: "Failed", ms: "Time", tokens: "Tokens", when: "When", who: "Who", error: "Problem", guest: "guest", member: "member",
    toolNames: { face: "Face scan (colours and season)", garment: "Garment check (does this colour suit me?)", wardrobe: "Wardrobe scanner (which Venus is it?)" },
    toolHelp: { face: "HOV APP › Scanner › Scan yourself. The phone reads the face; the AI checks skin, hair and eyes and corrects the light. Its answer replaces the phone's reading only if it is sure enough (minimum confidence in Limits).", garment: "HOV APP › Extras › Does this colour suit you. The AI sees the piece (not the background) and gives its colours, fabric, style, era and ideas.", wardrobe: "HOV APP › Scanner › Wardrobe and /scanner on the site. The AI's colours replace the guess made on the phone and decide the Venus signs." },
    where: "Where it is", open: "Open", soon: "Coming next", soonList: ["Tarot spread from a photo of your cards", "Outfit check: a full-length photo, the AI tells what works for your Venus", "Product photos: the AI writes the first draft of a piece's description", "Image creation with the ArliAI image key (covers, cards, social posts)"],
    keys: "Keys (Supabase › Edge Functions › Secrets)", keySet: "set", keyMissing: "missing", checking: "Checking…", recheck: "Check again", keysHelp: "Keys live only in Supabase, never in the code or in a chat. To change one: Supabase › Edge Functions › Secrets › edit the same name › save. No new deploy is needed.", openSecrets: "Open the secrets in Supabase", openFunction: "Open the function in Supabase",
    nano: { name: "NanoGPT", text: "One key for hundreds of models (Gemma, Qwen, Gemini, Claude, GPT…). Open models are in the subscription (60M tokens a week, then the balance in USD is used); closed ones use the balance. Pay-as-you-go prices per million tokens are shown next to each model.", secret: "NANOGPT_API_KEY", site: "https://nano-gpt.com", siteLabel: "nano-gpt.com · usage and balance" },
    arli: { name: "ArliAI", text: "Unlimited subscription (limited only by how many requests run at the same time), no logs kept. Write models as arliai:Name. Tested: arliai:Qwen3.8-27B sees photos (≈20 s). The image key is kept for image creation later.", secret: "ARLIAI_API_KEY_TEXT · ARLIAI_API_KEY_IMAGE", site: "https://www.arliai.com", siteLabel: "arliai.com · account" },
    chain: "Order of the models", chainHelp: "The first model is tried; if it fails, is slow or answers badly, the next one, and so on (at most 6). Models of ArliAI start with arliai:.", up: "Up", down: "Down", remove: "Remove", add: "Add", addPlaceholder: "e.g. google/gemma-4-31b-it or arliai:Qwen3.8-27B", presets: "Ready-made orders", presetNames: { balanced: "Balanced (default)", unlimited: "Unlimited first (ArliAI)", cheap: "Cheapest", best: "Best quality" }, presetHelp: { balanced: "Fast and cheap NanoGPT model first, ArliAI as a free backup.", unlimited: "ArliAI first: nothing is paid, a bit slower.", cheap: "The cheapest vision models first.", best: "Gemini first: the most precise, costs more." },
    catalogue: "Catalogue of the providers", loadCat: "Load the catalogue", loading: "Loading…", search: "Search a model", visionOnly: "NanoGPT: only models that see images. ArliAI: all models (not all of them see images: try them in the Test lab).", perM: "per 1M tokens (in/out)", inSub: "in subscription", unknownPrice: "price unknown", estimate: "≈ per photo",
    limits: { guestDay: "Photos per day for a guest", userDay: "Photos per day for a signed-in member", minConf: "Face scan: minimum confidence (0–1)", minConfHelp: "Below this the phone's reading is kept and the member sees that the photo was not clear enough.", dayBudget: "Daily spending cap (USD, 0 = none)", dayBudgetHelp: "When the photos of the last 24 hours cost more than this, the scans use only the phone until the next day.", timeout: "Seconds per model before the next one", staffNote: "Staff accounts ignore limits and switches (for the tests)." },
    calc: "Cost calculator", photosDay: "photos a day", perMonth: "≈ per month with the first model", tokensNote: "A photo is about 1,500 tokens in and 300 out.",
    brief: { lead: "The AI receives a fixed brief (answer only in JSON, colours of the piece and not of the background, no guessing who a person is). Here you can add your own instructions per tool, e.g. the House of Venus style or words to use.", garment: "Extra instructions for garments (garment check and wardrobe)", face: "Extra instructions for the face scan", ph: "e.g. Use the vocabulary of vintage fashion; mention if the piece looks 70s or 80s.", fixed: "What the brief already says" , fixedGarment: "Look at ONE piece; give type, category, 1–4 colours with hex and share, pattern, material, style, era, fit, visible details, 3 pairing ideas, a care tip and a two-sentence summary, in the member's language. If there is no garment, say so.", fixedFace: "Only colours and face shape: never who the person is, age or ethnicity. Correct the light like a colour analyst; give skin, hair, eye colours, undertone, contrast, season, nuance, face shape, confidence and two sentences of advice." },
    labX: { kinds: { garment: "Garment (colours, fabric, era)", face: "Face scan (colours and season)", outfit: "Full outfit → Venus sign and look", venus: "One piece → Venus signs, title and description", tarot: "Tarot cards on a table → which ones they are", ask: "Free question about the photo" }, question: "Your question about the photo", questionPh: "e.g. Which Venus sign would love this dress, and how would you style it for a dinner?", models: "Models to try", saved: "Saved order", all: "Choose models (compare up to 6 side by side)", filter: "Search among all the models", compare: "Compare", picked: "chosen", clear: "Clear", venus: "Venus signs", look: "Look", answer: "Answer", none: "Choose one or more models, or leave empty for the saved order." },
    siteName: "Public site (the /scanner page)", siteHelp: "Off (default): only the HOV APP asks the AI; the scanner of the public site reads the photo only on the phone.",
    lab: { lead: "Try a photo with the saved settings or with one model only. Staff tests ignore the switches and the limits; they are logged like the others.", kind: "What to read", photo: "Choose a photo", lang: "Answer language", onlyModel: "Only this model (empty = the saved order)", run: "Read the photo", running: "Reading…", result: "Answer", raw: "What the AI wrote", failed: "No answer", tried: "Tried" },
    logFilter: { all: "All", ok: "Answered", fail: "Problems" }, exportCsv: "Export CSV", showing: "Showing", of: "of",
    guide: [
      ["What happens when a member scans", "The phone reads the photo at once (as before). If the tool is switched on here, the photo, reduced to about 1000 pixels, is sent once to the function hov-vision, which asks the models in order. The answer comes back in 5–25 seconds and completes or corrects the phone's reading. The photo is not saved anywhere: only a line in the log (who, tool, model, time, tokens, cost)."],
      ["If something goes wrong", "Every problem falls back to the phone's reading, so the scans never stop. Look at the Log tab: “nokey” = the secret is missing; “limit” = that person reached the daily photos; “budget” = the daily cap was reached; an http error = the provider refused (balance, model name). Try the model in the Test lab."],
      ["Changing a key", "Supabase › Edge Functions › Secrets: edit NANOGPT_API_KEY or ARLIAI_API_KEY_TEXT, save. It works from the next photo. A key pasted in a chat should be replaced with a new one."],
      ["Choosing models", "Keep a fast model first and an unlimited one (ArliAI) as backup. Before putting a new model first, try it in the Test lab with a few real photos: it must answer with the colours of the piece and not of the background."],
      ["Privacy", "The privacy texts of the scanners say that the photo is read by an AI and not kept. If you switch the AI off, the scans work only on the phone. Mention it in the privacy policy (Admin › Pages) if you publish one."],
      ["Back to the start", "Every tab has “Default settings”: it puts back the original order of models, limits and switches."],
    ],
    links: "Related settings", linkList: [["/admin/hovapp?tab=look", "HOV APP › Look: which self scanner (automatic or classic)"], ["/admin/hovapp?tab=features", "HOV APP › Extra features (garment check, couple scan…)"], ["/admin/hovapp?tab=access", "HOV APP › Free or paid (cost of the full scan)"], ["/admin/pages", "Pages: privacy policy"], ["/admin/settings", "Settings"]],
    save: "Save", saved: "Saved", reset: "Default settings", resetAsk: "Put back the default AI settings?", unsaved: "Changes not saved yet", usd: "USD",
  },
  it: {
    tabs: { overview: "Panoramica", control: "Interruttori · Venus + IA", library: "Libreria", prompts: "Prompt", assistant: "Venus Assistant", studio: "Studio testi", gen: "Generatori · report", deep: "Letture approfondite", text: "Modelli testo", providers: "Fornitori e chiavi", models: "Modelli foto", tools: "Strumenti", limits: "Limiti e costi", brief: "Istruzioni all'IA", lab: "Laboratorio di prova", log: "Registro", guide: "Guida" },
    lead: "Tutto ciò che il sito e la HOV APP chiedono a un'intelligenza artificiale, in un unico posto: quale IA, per quali strumenti, quanto può spendere, cosa ha risposto. Le scansioni funzionano sempre anche senza IA: se è spenta, lenta o oltre i limiti, si usa la lettura fatta sul telefono.",
    on: "Visione IA accesa", off: "Visione IA spenta", master: "Interruttore generale", masterHelp: "Spento: nessuna foto va a un'IA; ogni scansione usa solo la lettura fatta sul telefono.",
    today: "Oggi", d7: "7 giorni", d30: "30 giorni", calls: "foto lette", success: "con risposta", avgTime: "tempo medio", cost: "costo", users: "persone", spent24: "Speso nelle ultime 24 ore", budgetLeft: "rimasti del tetto giornaliero", noCap: "nessun tetto giornaliero",
    byModel: "Per modello", byTool: "Per strumento", lastErrors: "Ultimi problemi", none: "Ancora niente.", model: "Modello", tool: "Strumento", ok: "OK", fail: "Falliti", ms: "Tempo", tokens: "Token", when: "Quando", who: "Chi", error: "Problema", guest: "ospite", member: "iscritto",
    toolNames: { face: "Scansione del viso (colori e stagione)", garment: "Prova del capo (questo colore ti dona?)", wardrobe: "Scanner del guardaroba (quale Venere è?)" },
    toolHelp: { face: "HOV APP › Scanner › Scansiona te stesso. Il telefono legge il viso; l'IA controlla pelle, capelli e occhi e corregge la luce. La sua risposta sostituisce la lettura del telefono solo se è abbastanza sicura (fiducia minima in Limiti).", garment: "HOV APP › Extra › Questo colore ti dona. L'IA vede il capo (non lo sfondo) e dà colori, tessuto, stile, epoca e idee.", wardrobe: "HOV APP › Scanner › Guardaroba e /scanner sul sito. I colori dell'IA sostituiscono la stima fatta sul telefono e decidono i segni di Venere." },
    where: "Dove si trova", open: "Apri", soon: "Prossimi passi", soonList: ["Stesa dei tarocchi dalla foto delle tue carte", "Prova outfit: una foto a figura intera, l'IA dice cosa funziona per la tua Venere", "Foto dei prodotti: l'IA scrive la prima bozza della descrizione di un capo", "Creazione di immagini con la chiave immagini di ArliAI (copertine, card, post social)"],
    keys: "Chiavi (Supabase › Edge Functions › Secrets)", keySet: "impostata", keyMissing: "mancante", checking: "Controllo…", recheck: "Controlla di nuovo", keysHelp: "Le chiavi stanno solo in Supabase, mai nel codice o in una chat. Per cambiarne una: Supabase › Edge Functions › Secrets › modifica lo stesso nome › salva. Non serve un nuovo deploy.", openSecrets: "Apri i secrets in Supabase", openFunction: "Apri la funzione in Supabase",
    nano: { name: "NanoGPT", text: "Una chiave per centinaia di modelli (Gemma, Qwen, Gemini, Claude, GPT…). I modelli aperti sono nell'abbonamento (60M di token a settimana, poi si usa il credito in USD); quelli chiusi usano il credito. Accanto a ogni modello c'è il prezzo per milione di token.", secret: "NANOGPT_API_KEY", site: "https://nano-gpt.com", siteLabel: "nano-gpt.com · consumi e credito" },
    arli: { name: "ArliAI", text: "Abbonamento illimitato (limitato solo dalle richieste in contemporanea), nessun log conservato. Scrivi i modelli come arliai:Nome. Provato: arliai:Qwen3.8-27B vede le foto (≈20 s). La chiave immagini resta per la creazione di immagini più avanti.", secret: "ARLIAI_API_KEY_TEXT · ARLIAI_API_KEY_IMAGE", site: "https://www.arliai.com", siteLabel: "arliai.com · account" },
    chain: "Ordine dei modelli", chainHelp: "Si prova il primo modello; se fallisce, è lento o risponde male, il successivo, e così via (massimo 6). I modelli di ArliAI iniziano con arliai:.", up: "Su", down: "Giù", remove: "Togli", add: "Aggiungi", addPlaceholder: "es. google/gemma-4-31b-it o arliai:Qwen3.8-27B", presets: "Ordini pronti", presetNames: { balanced: "Equilibrato (predefinito)", unlimited: "Prima l'illimitato (ArliAI)", cheap: "Il più economico", best: "Massima qualità" }, presetHelp: { balanced: "Prima un modello NanoGPT veloce ed economico, ArliAI come riserva gratuita.", unlimited: "Prima ArliAI: non si paga niente, un po' più lento.", cheap: "Prima i modelli con la vista più economici.", best: "Prima Gemini: il più preciso, costa di più." },
    catalogue: "Catalogo dei fornitori", loadCat: "Carica il catalogo", loading: "Carico…", search: "Cerca un modello", visionOnly: "NanoGPT: solo i modelli che vedono le immagini. ArliAI: tutti i modelli (non tutti vedono le immagini: provali nel Laboratorio).", perM: "per 1M di token (entrata/uscita)", inSub: "nell'abbonamento", unknownPrice: "prezzo sconosciuto", estimate: "≈ a foto",
    limits: { guestDay: "Foto al giorno per un ospite", userDay: "Foto al giorno per un iscritto", minConf: "Scansione del viso: fiducia minima (0–1)", minConfHelp: "Sotto questo valore resta la lettura del telefono e l'utente vede che la foto non era abbastanza chiara.", dayBudget: "Tetto di spesa giornaliero (USD, 0 = nessuno)", dayBudgetHelp: "Quando le foto delle ultime 24 ore costano più di così, le scansioni usano solo il telefono fino al giorno dopo.", timeout: "Secondi per modello prima di passare al successivo", staffNote: "Gli account dello staff ignorano limiti e interruttori (per le prove)." },
    calc: "Calcolatore dei costi", photosDay: "foto al giorno", perMonth: "≈ al mese con il primo modello", tokensNote: "Una foto vale circa 1.500 token in entrata e 300 in uscita.",
    brief: { lead: "L'IA riceve istruzioni fisse (rispondere solo in JSON, colori del capo e non dello sfondo, non indovinare chi è una persona). Qui puoi aggiungere istruzioni tue per ogni strumento, per esempio lo stile di House of Venus o le parole da usare.", garment: "Istruzioni in più per i capi (prova del capo e guardaroba)", face: "Istruzioni in più per la scansione del viso", ph: "es. Usa il lessico della moda vintage; di' se il capo sembra anni '70 o '80.", fixed: "Cosa dicono già le istruzioni", fixedGarment: "Guarda UN capo; dai tipo, categoria, 1–4 colori con hex e percentuale, fantasia, materiale, stile, epoca, vestibilità, dettagli visibili, 3 idee di abbinamento, un consiglio di cura e un riassunto di due frasi, nella lingua dell'utente. Se non c'è un capo, dillo.", fixedFace: "Solo colori e forma del viso: mai chi è la persona, età o etnia. Correggi la luce come un'armocromista; dai colori di pelle, capelli e occhi, sottotono, contrasto, stagione, sfumatura, forma del viso, fiducia e due frasi di consiglio." },
    labX: { kinds: { garment: "Capo (colori, tessuto, epoca)", face: "Scansione del viso (colori e stagione)", outfit: "Outfit completo → segno di Venere e look", venus: "Un capo → segni di Venere, titolo e descrizione", tarot: "Carte dei tarocchi sul tavolo → quali sono", ask: "Domanda libera sulla foto" }, question: "La tua domanda sulla foto", questionPh: "es. A quale segno di Venere piacerebbe questo abito, e come lo abbineresti per una cena?", models: "Modelli da provare", saved: "Ordine salvato", all: "Scegli i modelli (confronta fino a 6 affiancati)", filter: "Cerca tra tutti i modelli", compare: "Confronta", picked: "scelti", clear: "Svuota", venus: "Segni di Venere", look: "Look", answer: "Risposta", none: "Scegli uno o più modelli, oppure lascia vuoto per l'ordine salvato." },
    siteName: "Sito pubblico (la pagina /scanner)", siteHelp: "Spento (predefinito): solo la HOV APP usa l'IA; lo scanner del sito pubblico legge la foto solo sul telefono.",
    lab: { lead: "Prova una foto con le impostazioni salvate o con un solo modello. Le prove dello staff ignorano interruttori e limiti; finiscono nel registro come le altre.", kind: "Cosa leggere", photo: "Scegli una foto", lang: "Lingua della risposta", onlyModel: "Solo questo modello (vuoto = l'ordine salvato)", run: "Leggi la foto", running: "Leggo…", result: "Risposta", raw: "Cosa ha scritto l'IA", failed: "Nessuna risposta", tried: "Provati" },
    logFilter: { all: "Tutti", ok: "Con risposta", fail: "Problemi" }, exportCsv: "Esporta CSV", showing: "Mostrati", of: "di",
    guide: [
      ["Cosa succede quando un utente fa una scansione", "Il telefono legge subito la foto (come prima). Se lo strumento è acceso qui, la foto, ridotta a circa 1000 pixel, viene mandata una volta alla funzione hov-vision, che chiede ai modelli in ordine. La risposta arriva in 5–25 secondi e completa o corregge la lettura del telefono. La foto non viene salvata da nessuna parte: solo una riga nel registro (chi, strumento, modello, tempo, token, costo)."],
      ["Se qualcosa non va", "Ogni problema torna alla lettura del telefono, così le scansioni non si fermano mai. Guarda la scheda Registro: «nokey» = manca il secret; «limit» = quella persona ha raggiunto le foto del giorno; «budget» = raggiunto il tetto giornaliero; un errore http = il fornitore ha rifiutato (credito, nome del modello). Prova il modello nel Laboratorio."],
      ["Cambiare una chiave", "Supabase › Edge Functions › Secrets: modifica NANOGPT_API_KEY o ARLIAI_API_KEY_TEXT, salva. Vale dalla foto successiva. Una chiave incollata in una chat va sostituita con una nuova."],
      ["Scegliere i modelli", "Tieni un modello veloce per primo e uno illimitato (ArliAI) come riserva. Prima di mettere primo un modello nuovo, provalo nel Laboratorio con qualche foto vera: deve rispondere con i colori del capo e non dello sfondo."],
      ["Privacy", "I testi privacy degli scanner dicono che la foto viene letta da un'IA e non conservata. Se spegni l'IA, le scansioni funzionano solo sul telefono. Citalo nell'informativa privacy (Admin › Pagine) se ne pubblichi una."],
      ["Tornare all'inizio", "Ogni scheda ha «Impostazioni predefinite»: rimette l'ordine originale dei modelli, i limiti e gli interruttori."],
    ],
    links: "Impostazioni collegate", linkList: [["/admin/hovapp?tab=look", "HOV APP › Aspetto: quale self scanner (automatico o classico)"], ["/admin/hovapp?tab=features", "HOV APP › Funzioni extra (prova del capo, scansione di coppia…)"], ["/admin/hovapp?tab=access", "HOV APP › Gratis o a pagamento (costo della scansione completa)"], ["/admin/pages", "Pagine: informativa privacy"], ["/admin/settings", "Impostazioni"]],
    save: "Salva", saved: "Salvato", reset: "Impostazioni predefinite", resetAsk: "Rimettere le impostazioni IA predefinite?", unsaved: "Modifiche non ancora salvate", usd: "USD",
  },
  pl: {
    tabs: { overview: "Podsumowanie", control: "Przełączniki · Venus + AI", library: "Biblioteka", prompts: "Opisy", assistant: "Venus Assistant", studio: "Studio tekstów", gen: "Generatory · raporty", deep: "Pogłębione odczyty", text: "Modele tekstu", providers: "Dostawcy i klucze", models: "Modele zdjęć", tools: "Narzędzia", limits: "Limity i koszty", brief: "Instrukcje dla AI", lab: "Laboratorium testów", log: "Dziennik", guide: "Poradnik" },
    lead: "Wszystko, o co strona i HOV APP proszą sztuczną inteligencję, w jednym miejscu: które AI, do jakich narzędzi, ile może wydać, co odpowiedziało. Skany zawsze działają także bez AI: gdy jest wyłączone, wolne lub ponad limitem, używany jest odczyt z telefonu.",
    on: "Wizja AI włączona", off: "Wizja AI wyłączona", master: "Główny przełącznik", masterHelp: "Wyłączone: żadne zdjęcie nie trafia do AI; każdy skan używa tylko odczytu z telefonu.",
    today: "Dziś", d7: "7 dni", d30: "30 dni", calls: "odczytanych zdjęć", success: "z odpowiedzią", avgTime: "średni czas", cost: "koszt", users: "osoby", spent24: "Wydano w ostatnich 24 h", budgetLeft: "pozostało z dziennego limitu", noCap: "bez dziennego limitu",
    byModel: "Według modelu", byTool: "Według narzędzia", lastErrors: "Ostatnie problemy", none: "Jeszcze nic.", model: "Model", tool: "Narzędzie", ok: "OK", fail: "Nieudane", ms: "Czas", tokens: "Tokeny", when: "Kiedy", who: "Kto", error: "Problem", guest: "gość", member: "użytkownik",
    toolNames: { face: "Skan twarzy (kolory i pora roku)", garment: "Sprawdzenie ubrania (czy ten kolor Ci pasuje?)", wardrobe: "Skaner garderoby (która to Wenus?)" },
    toolHelp: { face: "HOV APP › Skaner › Zeskanuj siebie. Telefon odczytuje twarz; AI sprawdza skórę, włosy i oczy oraz koryguje światło. Jego odpowiedź zastępuje odczyt telefonu tylko wtedy, gdy jest wystarczająco pewna (minimalna pewność w Limitach).", garment: "HOV APP › Dodatki › Czy ten kolor Ci pasuje. AI widzi ubranie (nie tło) i podaje kolory, tkaninę, styl, epokę i pomysły.", wardrobe: "HOV APP › Skaner › Garderoba i /scanner na stronie. Kolory AI zastępują szacunek z telefonu i decydują o znakach Wenus." },
    where: "Gdzie to jest", open: "Otwórz", soon: "Następne kroki", soonList: ["Rozkład tarota ze zdjęcia Twoich kart", "Sprawdzenie stroju: zdjęcie całej sylwetki, AI mówi, co pasuje do Twojej Wenus", "Zdjęcia produktów: AI pisze pierwszą wersję opisu rzeczy", "Tworzenie obrazów kluczem obrazów ArliAI (okładki, karty, posty)"],
    keys: "Klucze (Supabase › Edge Functions › Secrets)", keySet: "ustawiony", keyMissing: "brak", checking: "Sprawdzam…", recheck: "Sprawdź ponownie", keysHelp: "Klucze są tylko w Supabase, nigdy w kodzie ani na czacie. Aby zmienić: Supabase › Edge Functions › Secrets › edytuj tę samą nazwę › zapisz. Nie trzeba nowego wdrożenia.", openSecrets: "Otwórz sekrety w Supabase", openFunction: "Otwórz funkcję w Supabase",
    nano: { name: "NanoGPT", text: "Jeden klucz do setek modeli (Gemma, Qwen, Gemini, Claude, GPT…). Modele otwarte są w abonamencie (60M tokenów tygodniowo, potem saldo w USD); zamknięte korzystają z salda. Przy każdym modelu cena za milion tokenów.", secret: "NANOGPT_API_KEY", site: "https://nano-gpt.com", siteLabel: "nano-gpt.com · zużycie i saldo" },
    arli: { name: "ArliAI", text: "Abonament bez limitu (ograniczony tylko liczbą równoczesnych zapytań), bez przechowywania logów. Modele zapisuj jako arliai:Nazwa. Sprawdzone: arliai:Qwen3.8-27B widzi zdjęcia (≈20 s). Klucz obrazów zostaje na tworzenie obrazów w przyszłości.", secret: "ARLIAI_API_KEY_TEXT · ARLIAI_API_KEY_IMAGE", site: "https://www.arliai.com", siteLabel: "arliai.com · konto" },
    chain: "Kolejność modeli", chainHelp: "Najpierw próbowany jest pierwszy model; jeśli zawiedzie, jest wolny lub odpowie źle — następny itd. (maks. 6). Modele ArliAI zaczynają się od arliai:.", up: "W górę", down: "W dół", remove: "Usuń", add: "Dodaj", addPlaceholder: "np. google/gemma-4-31b-it lub arliai:Qwen3.8-27B", presets: "Gotowe kolejności", presetNames: { balanced: "Zrównoważona (domyślna)", unlimited: "Najpierw bez limitu (ArliAI)", cheap: "Najtańsza", best: "Najwyższa jakość" }, presetHelp: { balanced: "Najpierw szybki i tani model NanoGPT, ArliAI jako darmowa rezerwa.", unlimited: "Najpierw ArliAI: nic nie płacisz, trochę wolniej.", cheap: "Najpierw najtańsze modele z widzeniem.", best: "Najpierw Gemini: najdokładniejszy, droższy." },
    catalogue: "Katalog dostawców", loadCat: "Wczytaj katalog", loading: "Wczytuję…", search: "Szukaj modelu", visionOnly: "NanoGPT: tylko modele widzące obrazy. ArliAI: wszystkie modele (nie wszystkie widzą obrazy: sprawdź w Laboratorium).", perM: "za 1M tokenów (we/wy)", inSub: "w abonamencie", unknownPrice: "cena nieznana", estimate: "≈ za zdjęcie",
    limits: { guestDay: "Zdjęć dziennie dla gościa", userDay: "Zdjęć dziennie dla zalogowanego", minConf: "Skan twarzy: minimalna pewność (0–1)", minConfHelp: "Poniżej zostaje odczyt telefonu, a użytkownik widzi, że zdjęcie nie było dość wyraźne.", dayBudget: "Dzienny limit wydatków (USD, 0 = brak)", dayBudgetHelp: "Gdy zdjęcia z ostatnich 24 godzin kosztują więcej, skany używają tylko telefonu do następnego dnia.", timeout: "Sekund na model przed przejściem do następnego", staffNote: "Konta zespołu ignorują limity i przełączniki (do testów)." },
    calc: "Kalkulator kosztów", photosDay: "zdjęć dziennie", perMonth: "≈ miesięcznie z pierwszym modelem", tokensNote: "Zdjęcie to około 1500 tokenów na wejściu i 300 na wyjściu.",
    brief: { lead: "AI dostaje stałe instrukcje (odpowiadaj tylko w JSON, kolory ubrania, a nie tła, nie zgaduj, kim jest osoba). Tu możesz dodać własne instrukcje dla każdego narzędzia, np. styl House of Venus lub słowa do użycia.", garment: "Dodatkowe instrukcje dla ubrań (sprawdzenie ubrania i garderoba)", face: "Dodatkowe instrukcje dla skanu twarzy", ph: "np. Używaj słownictwa mody vintage; powiedz, czy rzecz wygląda na lata 70. lub 80.", fixed: "Co już mówią instrukcje", fixedGarment: "Patrz na JEDNĄ rzecz; podaj typ, kategorię, 1–4 kolory z hex i udziałem, wzór, materiał, styl, epokę, krój, widoczne detale, 3 pomysły na zestawienie, radę pielęgnacyjną i podsumowanie w dwóch zdaniach, w języku użytkownika. Jeśli nie ma ubrania, powiedz to.", fixedFace: "Tylko kolory i kształt twarzy: nigdy kim jest osoba, wiek czy pochodzenie. Skoryguj światło jak analityk kolorystyczny; podaj kolor skóry, włosów i oczu, podton, kontrast, porę roku, odcień, kształt twarzy, pewność i dwa zdania porady." },
    labX: { kinds: { garment: "Ubranie (kolory, tkanina, epoka)", face: "Skan twarzy (kolory i pora roku)", outfit: "Cały strój → znak Wenus i styl", venus: "Jedna rzecz → znaki Wenus, tytuł i opis", tarot: "Karty tarota na stole → które to", ask: "Dowolne pytanie o zdjęcie" }, question: "Twoje pytanie o zdjęcie", questionPh: "np. Któremu znakowi Wenus spodobałaby się ta sukienka i jak ją zestawić na kolację?", models: "Modele do sprawdzenia", saved: "Zapisana kolejność", all: "Wybierz modele (porównaj do 6 obok siebie)", filter: "Szukaj wśród wszystkich modeli", compare: "Porównaj", picked: "wybrane", clear: "Wyczyść", venus: "Znaki Wenus", look: "Styl", answer: "Odpowiedź", none: "Wybierz jeden lub więcej modeli albo zostaw puste dla zapisanej kolejności." },
    siteName: "Strona publiczna (strona /scanner)", siteHelp: "Wyłączone (domyślnie): tylko HOV APP korzysta z AI; skaner strony publicznej czyta zdjęcie tylko w telefonie.",
    lab: { lead: "Sprawdź zdjęcie z zapisanymi ustawieniami lub tylko jednym modelem. Testy zespołu ignorują przełączniki i limity; trafiają do dziennika jak inne.", kind: "Co odczytać", photo: "Wybierz zdjęcie", lang: "Język odpowiedzi", onlyModel: "Tylko ten model (puste = zapisana kolejność)", run: "Odczytaj zdjęcie", running: "Odczytuję…", result: "Odpowiedź", raw: "Co napisało AI", failed: "Brak odpowiedzi", tried: "Próbowane" },
    logFilter: { all: "Wszystkie", ok: "Z odpowiedzią", fail: "Problemy" }, exportCsv: "Eksport CSV", showing: "Pokazano", of: "z",
    guide: [
      ["Co się dzieje, gdy użytkownik skanuje", "Telefon od razu odczytuje zdjęcie (jak wcześniej). Jeśli narzędzie jest tu włączone, zdjęcie zmniejszone do około 1000 pikseli jest wysyłane raz do funkcji hov-vision, która pyta modele po kolei. Odpowiedź przychodzi w 5–25 sekund i uzupełnia lub poprawia odczyt telefonu. Zdjęcie nie jest nigdzie zapisywane: tylko wiersz w dzienniku (kto, narzędzie, model, czas, tokeny, koszt)."],
      ["Gdy coś nie działa", "Każdy problem wraca do odczytu telefonu, więc skany nigdy się nie zatrzymują. Zobacz kartę Dziennik: „nokey” = brak sekretu; „limit” = osoba wykorzystała dzienne zdjęcia; „budget” = osiągnięto dzienny limit wydatków; błąd http = dostawca odmówił (saldo, nazwa modelu). Sprawdź model w Laboratorium."],
      ["Zmiana klucza", "Supabase › Edge Functions › Secrets: edytuj NANOGPT_API_KEY lub ARLIAI_API_KEY_TEXT, zapisz. Działa od następnego zdjęcia. Klucz wklejony na czacie należy zastąpić nowym."],
      ["Wybór modeli", "Trzymaj szybki model na początku i model bez limitu (ArliAI) jako rezerwę. Zanim ustawisz nowy model jako pierwszy, sprawdź go w Laboratorium na kilku prawdziwych zdjęciach: ma podawać kolory ubrania, a nie tła."],
      ["Prywatność", "Teksty prywatności skanerów mówią, że zdjęcie czyta AI i nie jest przechowywane. Po wyłączeniu AI skany działają tylko na telefonie. Wspomnij o tym w polityce prywatności (Admin › Strony), jeśli ją publikujesz."],
      ["Powrót do początku", "Każda karta ma „Ustawienia domyślne”: przywraca pierwotną kolejność modeli, limity i przełączniki."],
    ],
    links: "Powiązane ustawienia", linkList: [["/admin/hovapp?tab=look", "HOV APP › Wygląd: który self scanner (automatyczny czy klasyczny)"], ["/admin/hovapp?tab=features", "HOV APP › Funkcje dodatkowe (sprawdzenie ubrania, skan pary…)"], ["/admin/hovapp?tab=access", "HOV APP › Za darmo czy płatnie (koszt pełnego skanu)"], ["/admin/pages", "Strony: polityka prywatności"], ["/admin/settings", "Ustawienia"]],
    save: "Zapisz", saved: "Zapisano", reset: "Ustawienia domyślne", resetAsk: "Przywrócić domyślne ustawienia AI?", unsaved: "Zmiany jeszcze niezapisane", usd: "USD",
  },
};

const TABS = ["overview", "control", "assistant", "studio", "gen", "deep", "library", "prompts", "text", "providers", "models", "tools", "limits", "brief", "lab", "log", "guide"] as const;
type Tab = (typeof TABS)[number];
const TOOLS = ["face", "garment", "wardrobe"] as const;
const TOOL_HREF: Record<(typeof TOOLS)[number], string> = { face: "/hovapp/scanner", garment: "/hovapp/extras", wardrobe: "/scanner" };

/** USD for one photo with this model (≈1500 tokens in, 300 out); null when the price is not known. */
const perPhoto = (m: string) => {
  const p = VISION_PRICES[m];
  return p ? (1500 * p[0] + 300 * p[1]) / 1e6 : /^(arliai|gemini|pollinations|ovh|llm7|kilo):/.test(m) ? 0 : null;
};
const usd = (v: number) => (v === 0 ? "$0" : v < 0.01 ? `$${v.toFixed(4)}` : `$${v.toFixed(2)}`);

function Switch({ on, onChange, label, help }: { on: boolean; onChange: (v: boolean) => void; label: string; help?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-start gap-4 text-left">
      <span className={cn("relative mt-0.5 inline-flex h-6 w-11 shrink-0 rounded-full transition", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}>
        <span className={cn("absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition", on && "translate-x-5")} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        {help && <span className="mt-1 block text-xs text-black/50 dark:text-white/50">{help}</span>}
      </span>
    </button>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-black/[0.06] p-4 dark:border-white/10">
      <p className="truncate text-[10px] tracking-[0.16em] text-black/45 uppercase dark:text-white/45">{label}</p>
      <p className="mt-1 font-display text-2xl leading-none">{value}</p>
      {sub && <p className="mt-1 truncate text-xs text-black/45 dark:text-white/45">{sub}</p>}
    </div>
  );
}

type Status = { ok: boolean; keys?: { nanogpt: boolean; arliaiText: boolean; arliaiImage: boolean; gemini?: number; openrouter?: boolean; pollinations?: boolean; llm7?: boolean }; spent24h?: number; calls24h?: number };
type Catalogue = Record<string, { ok: boolean; error: string; models: string[] }>;

export function AiManager({ initial, aiInitial, calls, startTab, genInitial, deepInitial }: { initial: VisionSettings; aiInitial: AiSettings; calls: AiCall[]; startTab?: string; genInitial?: GenSettings; deepInitial?: DeepSettings }) {
  const locale = useLocale();
  const t = TXT[(locale as keyof typeof TXT)] ?? TXT.en;
  const toast = useToast();
  useEffect(() => { setBill({ off: aiInitial.off, subs: aiInitial.subs }); }, [aiInitial.off, aiInitial.subs]);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [tab, setTab] = useState<Tab>((TABS as readonly string[]).includes(startTab ?? "") ? (startTab as Tab) : "overview");
  const [v, setV] = useState<VisionSettings>(initial);
  const [base, setBase] = useState(JSON.stringify(initial));
  const dirty = JSON.stringify(v) !== base;
  const set = <K extends keyof VisionSettings>(k: K, val: VisionSettings[K]) => setV((o) => ({ ...o, [k]: val }));

  const save = (next = v) =>
    start(async () => {
      const r = await setSetting("vision", next);
      toast(r.ok ? t.saved : `Error (${r.ok ? "" : r.error})`, r.ok ? "ok" : "error");
      if (r.ok) { setBase(JSON.stringify(next)); router.refresh(); }
    });
  const reset = () => {
    if (!window.confirm(t.resetAsk)) return;
    setV(VISION_DEFAULT);
    save(VISION_DEFAULT);
  };

  // Keys and spend (function op "status", staff only).
  const [status, setStatus] = useState<Status | null>(null);
  const loadStatus = () => { setStatus(null); void visionOp<Status>("status").then((s) => setStatus(s ?? { ok: false })); };
  useEffect(loadStatus, []);

  // Numbers from the log.
  const now = Date.now();
  const since = (d: number) => calls.filter((c) => now - Date.parse(c.at) < d * 86_400_000);
  const sum = (list: AiCall[]) => {
    const ok = list.filter((c) => c.ok);
    const ms = ok.filter((c) => c.ms).map((c) => c.ms!);
    return {
      n: list.length,
      ok: ok.length,
      rate: list.length ? Math.round((ok.length / list.length) * 100) : 0,
      ms: ms.length ? Math.round(ms.reduce((a, b) => a + b, 0) / ms.length / 100) / 10 : 0,
      cost: list.reduce((a, c) => a + (c.cost_usd ?? 0), 0),
      who: new Set(list.map((c) => c.who)).size,
    };
  };
  const s1 = sum(since(1)), s7 = sum(since(7)), s30 = sum(calls);
  const group = (key: "model" | "kind") => {
    const m = new Map<string, AiCall[]>();
    calls.forEach((c) => { const k = c[key] ?? "—"; m.set(k, [...(m.get(k) ?? []), c]); });
    return [...m.entries()].map(([k, l]) => ({ k, ...sum(l) })).sort((a, b) => b.n - a.n);
  };
  const errors = calls.filter((c) => !c.ok).slice(0, 8);
  const spent = status?.spent24h ?? since(1).reduce((a, c) => a + (c.cost_usd ?? 0), 0);

  // Catalogue.
  const [cat, setCat] = useState<Catalogue | null>(null);
  const [catBusy, setCatBusy] = useState(false);
  const [q, setQ] = useState("");
  const [addName, setAddName] = useState("");
  const loadCat = () => { setCatBusy(true); void visionOp<Catalogue>("models").then((c) => { setCat(c); setCatBusy(false); }); };
  const addModel = (m: string) => { const x = m.trim(); if (!x || v.models.includes(x)) return; set("models", [...v.models, x].slice(0, 6)); };
  const move = (i: number, d: -1 | 1) => { const l = [...v.models]; const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j]!, l[i]!]; set("models", l); };
  useEffect(() => { if ((tab === "models" || tab === "lab") && !cat && !catBusy) loadCat(); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps
  const catList = useMemo(() => {
    if (!cat) return [];
    const all = Object.values(cat).flatMap((c) => (c && typeof c === "object" && Array.isArray(c.models) ? c.models : []));
    const s = q.trim().toLowerCase();
    return all.filter((m) => !s || m.toLowerCase().includes(s)).slice(0, 400);
  }, [cat, q]);

  // Test lab.
  const [lab, setLab] = useState<{ kind: VisionKind; lang: string; model: string; img: string; question: string; pick: string[]; q: string }>({ kind: "garment", lang: locale, model: "", img: "", question: "", pick: [], q: "" });
  const [labOut, setLabOut] = useState<Awaited<ReturnType<typeof askVision<Record<string, unknown>>>> | null>(null);
  const [labMany, setLabMany] = useState<{ model: string; r: Awaited<ReturnType<typeof askVision<Record<string, unknown>>>> | null }[]>([]);
  const allModels = useMemo(() => {
    if (!cat) return [] as string[];
    return [...new Set(Object.values(cat).flatMap((c) => (c && typeof c === "object" && Array.isArray(c.models) ? c.models : [])))];
  }, [cat]);
  const [labBusy, setLabBusy] = useState(false);
  const pick = (f?: File) => {
    if (!f) return;
    const img = new Image();
    img.onload = () => { const d = toDataUrl(img); setLab((o) => ({ ...o, img: d })); void libUpload(d, { source: "lab", name: f.name }); };
    img.src = URL.createObjectURL(f);
  };
  const runLab = async () => {
    if (!lab.img) return;
    setLabBusy(true);
    setLabOut(null);
    setLabMany([]);
    const opts = (model?: string) => ({ model, timeoutMs: 150_000, question: lab.question });
    if (lab.pick.length > 1) {
      setLabMany(lab.pick.map((model) => ({ model, r: null })));
      await Promise.all(lab.pick.map(async (model) => {
        const r = await askVision<Record<string, unknown>>(lab.kind, lab.img, lab.lang, opts(model));
        setLabMany((l) => l.map((x) => (x.model === model ? { model, r } : x)));
      }));
    } else setLabOut(await askVision<Record<string, unknown>>(lab.kind, lab.img, lab.lang, opts(lab.pick[0] || lab.model || undefined)));
    setLabBusy(false);
  };


  // Log.
  const [lf, setLf] = useState<"all" | "ok" | "fail">("all");
  const [lk, setLk] = useState<string>("all");
  const logRows = calls.filter((c) => (lf === "all" || (lf === "ok" ? c.ok : !c.ok)) && (lk === "all" || c.kind === lk));
  const csv = () => {
    const head = "at,who,kind,model,ok,ms,tokens_in,tokens_out,cost_usd,error";
    const rows = logRows.map((c) => [c.at, c.who.startsWith("u:") ? "member" : "guest", c.kind, c.model ?? "", c.ok, c.ms ?? "", c.tokens_in ?? "", c.tokens_out ?? "", c.cost_usd ?? "", (c.error ?? "").replace(/[",\n]/g, " ")].join(","));
    const url = URL.createObjectURL(new Blob([[head, ...rows].join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `hov-ai-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const when = (iso: string) => new Date(iso).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const [calcN, setCalcN] = useState(50);
  const first = perPhoto(v.models[0] ?? "");

  const saveBar = (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={pending || !dirty} onClick={() => save()} className={btnPrimary}>{t.save}</button>
      <button type="button" disabled={pending} onClick={reset} className={btnGhost}>{t.reset}</button>
      {dirty && <span className="text-xs text-[#B08D57]">{t.unsaved}</span>}
    </div>
  );
  const keyRow = (label: string, ok?: boolean) => (
    <li className="flex items-center justify-between gap-3 rounded-md border border-black/[0.06] px-3 py-2 dark:border-white/10">
      <code className="min-w-0 truncate text-xs">{label}</code>
      <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-[11px]", ok === undefined ? "bg-black/5 dark:bg-white/10" : ok ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300")}>
        {ok === undefined ? t.checking : ok ? t.keySet : t.keyMissing}
      </span>
    </li>
  );

  return (
    <div className="space-y-6">
      <div className={cn("flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4", v.on ? "border-emerald-500/30 bg-emerald-500/[0.05]" : "border-black/10 dark:border-white/15")}>
        <p className="min-w-0 max-w-3xl text-sm text-black/60 dark:text-white/60">{t.lead}</p>
        <span className={cn("inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium", v.on ? "bg-emerald-600 text-white" : "bg-black/10 dark:bg-white/15")}>
          <span className={cn("h-2 w-2 rounded-full", v.on ? "bg-white" : "bg-black/40 dark:bg-white/40")} />{v.on ? t.on : t.off}
        </span>
      </div>

      <div className="hov-tabs -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {TABS.map((k) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={cn("h-10 shrink-0 rounded-full border px-4 text-[13px] whitespace-nowrap transition", tab === k ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-[#111014]" : "border-black/10 hover:bg-black/[0.04] dark:border-white/15 dark:hover:bg-white/5")}>
            {t.tabs[k]}
          </button>
        ))}
      </div>

      {tab === "control" && <><AiSwitches ai={aiInitial} vision={initial} /><ProviderSwitches ai={aiInitial} /><BrainSettings ai={aiInitial} /></>}
      {tab === "library" && <MediaLibrary source="mini" onRef={(img) => { void photoData(img.url, 1280).then((d) => d && setLab((o) => ({ ...o, img: d }))); setTab("lab"); }} />}
      {tab === "prompts" && <PromptVault />}
      {tab === "assistant" && <AiChat settings={aiInitial} />}
      {tab === "studio" && <AiStudio />}
      {tab === "gen" && genInitial && <GenManager initial={genInitial} />}
      {tab === "deep" && deepInitial && <DeepManager initial={deepInitial} />}
      {tab === "text" && <><AiTextSettings initial={aiInitial} /><AiProvidersList /></>}

      {tab === "overview" && (
        <>
          <AiCosts ai={aiInitial} />
          <Card>
            <Switch on={v.on} onChange={(x) => { const next = { ...v, on: x }; setV(next); save(next); }} label={t.master} help={t.masterHelp} />
          </Card>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label={`${t.today} · ${t.calls}`} value={String(s1.n)} sub={`${s1.rate}% ${t.success}`} />
            <Stat label={`${t.d7} · ${t.calls}`} value={String(s7.n)} sub={`${s7.who} ${t.users}`} />
            <Stat label={`${t.d30} · ${t.cost}`} value={usd(s30.cost)} sub={`${s30.n} ${t.calls}`} />
            <Stat label={t.avgTime} value={`${s30.ms || "—"} s`} sub={`${s30.rate}% ${t.success}`} />
          </div>
          <Card title={t.spent24}>
            <p className="font-display text-3xl leading-none">{usd(spent)}</p>
            <p className="mt-2 text-sm text-black/55 dark:text-white/55">{v.dayBudget > 0 ? `${usd(Math.max(0, v.dayBudget - spent))} ${t.budgetLeft} (${usd(v.dayBudget)})` : t.noCap}</p>
            {v.dayBudget > 0 && <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"><div className="h-full bg-[#B08D57]" style={{ width: `${Math.min(100, (spent / v.dayBudget) * 100)}%` }} /></div>}
          </Card>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title={t.byModel}>
              {group("model").length ? (
                <ul className="divide-y divide-black/[0.05] text-sm dark:divide-white/10">
                  {group("model").map((r) => (
                    <li key={r.k} className="py-2.5">
                      <ModelChip id={r.k} />
                      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-black/55 dark:text-white/55">
                        <span>{r.n} {t.calls}</span><span>{r.rate}% {t.success}</span><span>{r.ms ? `${r.ms} s` : ""}</span><span>{usd(r.cost)}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-black/45 dark:text-white/45">{t.none}</p>}
            </Card>
            <Card title={t.byTool}>
              {group("kind").length ? (
                <ul className="space-y-2 text-sm">
                  {group("kind").map((r) => (
                    <li key={r.k} className="flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate">{t.toolNames[r.k as keyof typeof t.toolNames] ?? r.k}</span>
                      <span className="shrink-0 text-black/55 dark:text-white/55">{r.n} · {r.rate}%</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-black/45 dark:text-white/45">{t.none}</p>}
            </Card>
          </div>
          <Card title={t.lastErrors}>
            {errors.length ? (
              <ul className="space-y-2 text-sm">
                {errors.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-xs text-black/45 dark:text-white/45">{when(c.at)}</span>
                    {c.model ? <ModelChip id={c.model} className="min-w-0" /> : null}
                    <span className="min-w-0 break-words text-red-700 dark:text-red-300">{c.error}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-black/45 dark:text-white/45">{t.none}</p>}
          </Card>
          <Card title={t.links}>
            <ul className="grid gap-2 sm:grid-cols-2">
              {(t.linkList as [string, string][]).map(([href, label]) => (
                <li key={href}><Link href={href} className="block rounded-md border border-black/[0.06] px-3 py-2.5 text-sm hover:border-[#B08D57] dark:border-white/10">{label} →</Link></li>
              ))}
            </ul>
          </Card>
        </>
      )}

      {tab === "providers" && (
        <>
          <AiProvidersList />
          <AiKeysCard ai={aiInitial} />
          <Card title={t.keys} action={<button type="button" onClick={loadStatus} className={btnGhost}>{t.recheck}</button>}>
            <ul className="space-y-2">
              {keyRow("NANOGPT_API_KEY", status ? status.keys?.nanogpt ?? false : undefined)}
              {keyRow("ARLIAI_API_KEY_TEXT", status ? status.keys?.arliaiText ?? false : undefined)}
              {keyRow("ARLIAI_API_KEY_IMAGE", status ? status.keys?.arliaiImage ?? false : undefined)}
              {keyRow(`GEMINI_API_KEY…${status?.keys?.gemini ? ` (${status.keys.gemini})` : ""}`, status ? !!status.keys?.gemini : undefined)}
              {keyRow("OPENROUTER_API_KEY", status ? status.keys?.openrouter ?? false : undefined)}
              {keyRow("POLLINATIONS_API", status ? status.keys?.pollinations ?? false : undefined)}
              {keyRow("INWORLD_AI_LLM7_API", status ? status.keys?.llm7 ?? false : undefined)}
            </ul>
            <p className="mt-4 text-xs text-black/50 dark:text-white/50">{t.keysHelp}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={`${SUPA}/functions/secrets`} target="_blank" rel="noreferrer" className={btnGhost}>{t.openSecrets} ↗</a>
              <a href={`${SUPA}/functions/hov-vision`} target="_blank" rel="noreferrer" className={btnGhost}>{t.openFunction} ↗</a>
            </div>
          </Card>
          <div className="grid gap-6 lg:grid-cols-2">
            {[t.nano, t.arli].map((p) => (
              <Card key={p.name} title={p.name}>
                <p className="text-sm leading-relaxed text-black/70 dark:text-white/70">{p.text}</p>
                <p className="mt-3"><code className="text-xs break-all">{p.secret}</code></p>
                <a href={p.site} target="_blank" rel="noreferrer" className={cn(btnGhost, "mt-4")}>{p.siteLabel} ↗</a>
              </Card>
            ))}
          </div>
        </>
      )}

      {tab === "models" && (
        <>
          <Card title={t.chain} action={saveBar}>
            <p className="mb-4 text-xs text-black/50 dark:text-white/50">{t.chainHelp}</p>
            <ol className="space-y-2">
              {v.models.map((m, i) => {
                const pp = perPhoto(m);
                return (
                  <li key={m} className="flex flex-wrap items-center gap-2 rounded-md border border-black/[0.06] px-3 py-2 dark:border-white/10">
                    <span className="w-5 shrink-0 font-mono text-xs text-black/45 dark:text-white/45">{i + 1}</span>
                    <ModelChip id={m} className="min-w-0 flex-1 basis-48" />
                    <span className="shrink-0 text-[11px] text-black/50 dark:text-white/50">{pp === 0 ? `${m.split(":")[0]} · $0` : pp === null ? t.unknownPrice : `${usd(pp)} ${t.estimate}`}</span>
                    <span className="flex shrink-0 gap-1">
                      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="h-8 rounded border border-black/10 px-2 text-xs disabled:opacity-30 dark:border-white/15">{t.up}</button>
                      <button type="button" onClick={() => move(i, 1)} disabled={i === v.models.length - 1} className="h-8 rounded border border-black/10 px-2 text-xs disabled:opacity-30 dark:border-white/15">{t.down}</button>
                      <button type="button" onClick={() => set("models", v.models.filter((x) => x !== m))} disabled={v.models.length <= 1} className="h-8 rounded px-2 text-xs text-red-700 disabled:opacity-30 dark:text-red-300">{t.remove}</button>
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className="mt-4 flex flex-wrap gap-2">
              <input value={addName} onChange={(e) => setAddName(e.target.value)} placeholder={t.addPlaceholder} className={cn(inputClass, "min-w-0 flex-1 basis-64")} />
              <button type="button" onClick={() => { addModel(addName); setAddName(""); }} className={btnGhost}>{t.add}</button>
            </div>
          </Card>
          <Card title={t.presets}>
            <div className="grid gap-3 sm:grid-cols-2">
              {(Object.keys(VISION_PRESETS) as (keyof typeof VISION_PRESETS)[]).map((k) => (
                <button key={k} type="button" onClick={() => set("models", VISION_PRESETS[k])} className={cn("rounded-lg border p-4 text-left transition hover:border-[#B08D57]", JSON.stringify(v.models) === JSON.stringify(VISION_PRESETS[k]) ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>
                  <span className="block text-sm font-medium">{t.presetNames[k]}</span>
                  <span className="mt-1 block text-xs text-black/55 dark:text-white/55">{t.presetHelp[k]}</span>
                </button>
              ))}
            </div>
          </Card>
          <Card title={t.catalogue} action={<button type="button" onClick={loadCat} disabled={catBusy} className={btnGhost}>{catBusy ? t.loading : t.loadCat}</button>}>
            <p className="text-xs text-black/50 dark:text-white/50">{t.visionOnly}</p>
            {cat && (
              <>
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className={cn(inputClass, "mt-4")} />
                <p className="mt-2 text-xs text-black/45 dark:text-white/45">{Object.entries(cat).filter(([, c]) => c && typeof c === "object" && Array.isArray(c.models)).map(([k, c]) => `${k}: ${c.models.length}`).join(" · ")}</p>
                <ul className="mt-3 max-h-96 space-y-1 overflow-y-auto">
                  {catList.map((m) => {
                    const p = VISION_PRICES[m];
                    return (
                      <li key={m} className="flex items-center justify-between gap-3 rounded px-2 py-1.5 hover:bg-black/[0.03] dark:hover:bg-white/5">
                        <ModelChip id={m} className="min-w-0" />
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="hidden text-[11px] text-black/45 sm:inline dark:text-white/45">{m.includes(":") ? m.split(":")[0] : p ? `$${p[0]}/$${p[1]} ${t.perM}` : ""}</span>
                          <button type="button" onClick={() => addModel(m)} disabled={v.models.includes(m) || v.models.length >= 6} className="h-7 rounded border border-black/10 px-2 text-xs disabled:opacity-30 dark:border-white/15">{t.add}</button>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </Card>
        </>
      )}

      {tab === "tools" && (
        <>
          <Card action={saveBar}>
            <Switch on={v.on} onChange={(x) => set("on", x)} label={t.master} help={t.masterHelp} />
          </Card>
          <Card>
            <Switch on={v.site} onChange={(x) => set("site", x)} label={t.siteName} help={t.siteHelp} />
          </Card>
          {TOOLS.map((k) => (
            <Card key={k}>
              <Switch on={v[k]} onChange={(x) => set(k, x)} label={t.toolNames[k]} help={t.toolHelp[k]} />
              <div className="mt-3 flex flex-wrap items-center gap-3 ps-[3.75rem] text-xs text-black/55 dark:text-white/55">
                <span>{t.where}: <code>{TOOL_HREF[k]}</code></span>
                <a href={`/${locale}${TOOL_HREF[k]}`} target="_blank" rel="noreferrer" className="underline">{t.open} ↗</a>
                <span>· {calls.filter((c) => c.kind === k).length} / 30 d</span>
              </div>
            </Card>
          ))}
          <Card title={t.soon}>
            <ul className="list-disc space-y-1.5 ps-5 text-sm text-black/60 dark:text-white/60">{t.soonList.map((x) => <li key={x}>{x}</li>)}</ul>
          </Card>
        </>
      )}

      {tab === "limits" && (
        <>
          <Card action={saveBar}>
            <div className="grid gap-5 md:grid-cols-2">
              {([["guestDay", 0, 500, 1], ["userDay", 0, 2000, 1], ["minConf", 0, 1, 0.05], ["dayBudget", 0, 1000, 0.5], ["timeout", 8, 60, 1]] as const).map(([k, lo, hi, step]) => (
                <label key={k} className="block min-w-0">
                  <span className={labelClass}>{t.limits[k]}</span>
                  <NumInput type="number" min={lo} max={hi} step={step} value={v[k]} onChange={(e) => set(k, Math.max(lo, Math.min(hi, Number(e.target.value) || 0)))} className={inputClass} />
                  {k === "minConf" && <span className="mt-1 block text-xs text-black/45 dark:text-white/45">{t.limits.minConfHelp}</span>}
                  {k === "dayBudget" && <span className="mt-1 block text-xs text-black/45 dark:text-white/45">{t.limits.dayBudgetHelp}</span>}
                </label>
              ))}
            </div>
            <p className="mt-5 text-xs text-black/50 dark:text-white/50">{t.limits.staffNote}</p>
          </Card>
          <Card title={t.calc}>
            <div className="flex flex-wrap items-center gap-3">
              <NumInput type="number" min={0} max={100000} value={calcN} onChange={(e) => setCalcN(Math.max(0, Number(e.target.value) || 0))} className={cn(inputClass, "w-32")} />
              <span className="text-sm">{t.photosDay}</span>
            </div>
            <p className="mt-4 font-display text-3xl leading-none">{first === null ? "—" : usd(first * calcN * 30)}</p>
            <p className="mt-1 text-sm text-black/55 dark:text-white/55">{t.perMonth} ({v.models[0]})</p>
            <p className="mt-3 text-xs text-black/45 dark:text-white/45">{t.tokensNote}</p>
          </Card>
        </>
      )}

      {tab === "brief" && (
        <Card action={saveBar}>
          <p className="mb-5 text-sm text-black/60 dark:text-white/60">{t.brief.lead}</p>
          {(["Garment", "Face"] as const).map((k) => (
            <div key={k} className="mb-6 last:mb-0">
              <label className="block">
                <span className={labelClass}>{k === "Garment" ? t.brief.garment : t.brief.face}</span>
                <textarea rows={4} maxLength={800} value={v[`extra${k}`]} onChange={(e) => set(`extra${k}`, e.target.value)} placeholder={t.brief.ph} className={textareaClass} />
              </label>
              <details className="mt-2 text-xs text-black/50 dark:text-white/50">
                <summary className="cursor-pointer">{t.brief.fixed}</summary>
                <p className="mt-2 leading-relaxed">{k === "Garment" ? t.brief.fixedGarment : t.brief.fixedFace}</p>
              </details>
            </div>
          ))}
        </Card>
      )}

      {tab === "lab" && (
        <Card>
          <p className="mb-5 text-sm text-black/60 dark:text-white/60">{t.lab.lead}</p>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className={labelClass}>{t.lab.kind}</span>
              <select value={lab.kind} onChange={(e) => setLab({ ...lab, kind: e.target.value as VisionKind })} className={inputClass}>
                {(Object.keys(t.labX.kinds) as VisionKind[]).map((k) => <option key={k} value={k}>{t.labX.kinds[k]}</option>)}
              </select>
            </label>
            <label className="block">
              <span className={labelClass}>{t.lab.lang}</span>
              <select value={lab.lang} onChange={(e) => setLab({ ...lab, lang: e.target.value })} className={inputClass}>
                <option value="pl">Polski</option><option value="en">English</option><option value="it">Italiano</option>
              </select>
            </label>
            {lab.kind === "ask" && (
              <label className="block md:col-span-2">
                <span className={labelClass}>{t.labX.question}</span>
                <textarea rows={3} value={lab.question} onChange={(e) => setLab({ ...lab, question: e.target.value })} placeholder={t.labX.questionPh} className={textareaClass} />
              </label>
            )}
          </div>
          <div className="mt-5 rounded-lg border border-black/[0.06] p-3 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={cn(labelClass, "mb-0")}>{t.labX.all}</p>
              <span className="text-[11px] text-black/50 dark:text-white/50">{lab.pick.length ? `${lab.pick.length} ${t.labX.picked}` : t.labX.saved} {lab.pick.length > 0 && <button type="button" onClick={() => setLab({ ...lab, pick: [] })} className="ms-2 underline">{t.labX.clear}</button>}</span>
            </div>
            {lab.pick.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{lab.pick.map((m) => <button key={m} type="button" onClick={() => setLab({ ...lab, pick: lab.pick.filter((x) => x !== m) })} className="flex max-w-full items-center gap-1 rounded-full border border-[#B08D57] bg-[#B08D57]/10 px-2 py-1"><ModelChip id={m} compact /><span className="text-xs">×</span></button>)}</div>}
            <input value={lab.q} onChange={(e) => setLab({ ...lab, q: e.target.value })} placeholder={`${t.labX.filter}${allModels.length ? ` (${allModels.length})` : ""}`} className={cn(inputClass, "mt-3")} />
            {catBusy && <p className="mt-2 text-xs opacity-60">{t.loading}</p>}
            <ul className="mt-2 max-h-64 space-y-0.5 overflow-y-auto">
              {[...new Set([...v.models, ...allModels])].filter((m) => !lab.q.trim() || m.toLowerCase().includes(lab.q.trim().toLowerCase())).slice(0, 300).map((m) => {
                const on = lab.pick.includes(m);
                return (
                  <li key={m}>
                    <button type="button" onClick={() => setLab({ ...lab, pick: on ? lab.pick.filter((x) => x !== m) : [...lab.pick, m].slice(0, 6) })} className={cn("flex w-full min-w-0 items-center gap-2 rounded px-2 py-1.5 text-left", on ? "bg-[#B08D57]/15" : "hover:bg-black/[0.04] dark:hover:bg-white/5")}>
                      <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px]", on ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-black/20 dark:border-white/25")}>{on ? "✓" : ""}</span>
                      <ModelChip id={m} className="min-w-0 flex-1" />
                      {v.models.includes(m) && <span className="shrink-0 text-[10px] text-[#B08D57]">#{v.models.indexOf(m) + 1}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-[11px] text-black/45 dark:text-white/45">{t.labX.none}</p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <TakePhoto cls={cn(btnGhost, "inline-flex items-center gap-2")} onFiles={(f) => pick(f[0])} />
            <ChoosePhoto cls={cn(btnGhost, "inline-flex items-center gap-2")} onFiles={(f) => pick(f[0])} />
            <button type="button" onClick={async () => { const l = await pickMedia({ max: 1, source: "lab" }); if (l[0]) { const d = await photoData(l[0].url, 1280); if (d) setLab((o) => ({ ...o, img: d })); } }} className={btnGhost}><SIcon name="images" size={14} className="mr-1 inline-block align-[-2px]" />{t.tabs.library}</button>
            <button type="button" onClick={() => void runLab()} disabled={!lab.img || labBusy || (lab.kind === "ask" && !lab.question.trim())} className={btnPrimary}>{labBusy ? t.lab.running : lab.pick.length > 1 ? `${t.labX.compare} (${lab.pick.length})` : t.lab.run}</button>
          </div>
          {lab.img && <img src={lab.img} alt="" className="mt-5 max-h-64 rounded-lg border border-black/10 object-contain dark:border-white/15" />}
          {labOut && (
            <div className="mt-6 space-y-3">
              {labOut.ok ? (
                <>
                  <p className="text-sm"><b>{t.lab.result}</b> · <code className="text-xs">{labOut.model}</code> · {labOut.ms ? `${(labOut.ms / 1000).toFixed(1)} s` : ""} · {labOut.tokensIn ?? "?"}/{labOut.tokensOut ?? "?"} {t.tokens} · {labOut.cost != null ? usd(labOut.cost) : "—"}</p>
                  {"colors" in labOut.data && Array.isArray(labOut.data.colors) && (
                    <div className="flex flex-wrap gap-2">{labOut.data.colors.map((c) => <span key={c.hex} className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-2 py-1 text-xs dark:border-white/15"><span className="h-4 w-4 rounded-full ring-1 ring-black/10" style={{ background: c.hex }} />{c.name} {Math.round(c.share * 100)}%</span>)}</div>
                  )}
                  {"skin_hex" in labOut.data && (
                    <div className="flex flex-wrap gap-2">{(["skin_hex", "hair_hex", "eyes_hex"] as const).map((k) => { const h = (labOut.data as Record<string, unknown>)[k] as string | null; return h ? <span key={k} className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-2 py-1 text-xs dark:border-white/15"><span className="h-4 w-4 rounded-full ring-1 ring-black/10" style={{ background: h }} />{k.replace("_hex", "")} {h}</span> : null; })}</div>
                  )}
                  <LabView data={labOut.data} t={t} />
                  <details className="text-xs"><summary className="cursor-pointer text-black/55 dark:text-white/55">JSON</summary><pre className="mt-2 max-h-96 overflow-auto rounded-lg bg-black/[0.04] p-4 leading-relaxed whitespace-pre-wrap dark:bg-white/5">{JSON.stringify(labOut.data, null, 2)}</pre></details>
                  {labOut.raw && <details className="text-xs"><summary className="cursor-pointer text-black/55 dark:text-white/55">{t.lab.raw}</summary><pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-black/[0.04] p-3 whitespace-pre-wrap dark:bg-white/5">{labOut.raw}</pre></details>}
                </>
              ) : (
                <>
                  <p className="text-sm text-red-700 dark:text-red-300">{t.lab.failed}: {labOut.error}</p>
                  {labOut.tried && <ul className="space-y-1 text-xs text-black/55 dark:text-white/55">{labOut.tried.map((x) => <li key={x} className="break-words">{t.lab.tried}: {x}</li>)}</ul>}
                </>
              )}
            </div>
          )}
          {labMany.length > 0 && (
            <div className="mt-6 grid gap-3 lg:grid-cols-2">
              {labMany.map(({ model, r }) => (
                <div key={model} className="min-w-0 rounded-lg border border-black/[0.08] p-3 dark:border-white/10">
                  <ModelChip id={model} />
                  {!r ? <p className="mt-3 text-sm text-[#B08D57]">{t.lab.running}</p> : r.ok ? (
                    <div className="mt-2 space-y-2">
                      <p className="text-[11px] text-black/50 dark:text-white/50">{r.ms ? `${(r.ms / 1000).toFixed(1)} s` : ""} · {r.tokensIn ?? "?"}/{r.tokensOut ?? "?"} {t.tokens} · {r.cost != null ? usd(r.cost) : "—"}</p>
                      <LabView data={r.data} t={t} />
                    </div>
                  ) : <p className="mt-2 text-sm break-words text-red-700 dark:text-red-300">{t.lab.failed}: {r.error} {r.tried?.join(" · ")}</p>}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === "log" && (
        <Card action={<button type="button" onClick={csv} className={btnGhost}>{t.exportCsv}</button>}>
          <div className="mb-4 flex flex-wrap gap-2">
            {(["all", "ok", "fail"] as const).map((k) => (
              <button key={k} type="button" onClick={() => setLf(k)} className={cn("h-8 rounded-full border px-3 text-xs", lf === k ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{t.logFilter[k]}</button>
            ))}
            <select value={lk} onChange={(e) => setLk(e.target.value)} className="h-8 rounded-full border border-black/10 bg-transparent px-3 text-xs dark:border-white/15">
              <option value="all">{t.logFilter.all}</option>
              {TOOLS.map((k) => <option key={k} value={k}>{t.toolNames[k]}</option>)}
            </select>
          </div>
          <p className="mb-3 text-xs text-black/45 dark:text-white/45">{t.showing} {Math.min(200, logRows.length)} {t.of} {logRows.length}</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-xs">
              <thead>
                <tr className="text-left text-[10px] tracking-[0.14em] text-black/45 uppercase dark:text-white/45">
                  <th className="py-2 pr-3">{t.when}</th><th className="py-2 pr-3">{t.tool}</th><th className="py-2 pr-3">{t.model}</th><th className="py-2 pr-3">{t.who}</th><th className="py-2 pr-3 text-right">{t.ms}</th><th className="py-2 pr-3 text-right">{t.tokens}</th><th className="py-2 pr-3 text-right">{t.cost}</th><th className="py-2">{t.error}</th>
                </tr>
              </thead>
              <tbody>
                {logRows.slice(0, 200).map((c) => (
                  <tr key={c.id} className="border-t border-black/[0.05] align-top dark:border-white/10">
                    <td className="py-2 pr-3 whitespace-nowrap">{when(c.at)}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{c.kind}</td>
                    <td className="w-[15rem] min-w-[13rem] py-2 pr-3">{c.model ? <ModelChip id={c.model} /> : "—"}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{c.who.startsWith("u:") ? t.member : t.guest}</td>
                    <td className="py-2 pr-3 text-right whitespace-nowrap">{c.ms ? `${(c.ms / 1000).toFixed(1)} s` : "—"}</td>
                    <td className="py-2 pr-3 text-right whitespace-nowrap">{c.tokens_in ?? "—"}/{c.tokens_out ?? "—"}</td>
                    <td className="py-2 pr-3 text-right whitespace-nowrap">{c.cost_usd != null ? usd(c.cost_usd) : "—"}</td>
                    <td title={c.ok ? undefined : (c.error ?? "")} className={cn("min-w-[17rem] max-w-[26rem] py-2 text-xs leading-snug", c.ok ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300")}><span className="line-clamp-3 break-words">{c.ok ? t.ok : c.error}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!logRows.length && <p className="py-6 text-center text-sm text-black/45 dark:text-white/45">{t.none}</p>}
          </div>
        </Card>
      )}

      {tab === "guide" && (
        <>
          {(t.guide as [string, string][]).map(([h, p]) => (
            <Card key={h} title={h}><p className="text-sm leading-relaxed text-black/70 dark:text-white/70">{p}</p></Card>
          ))}
          <Card title={t.links}>
            <ul className="grid gap-2 sm:grid-cols-2">
              {(t.linkList as [string, string][]).map(([href, label]) => (
                <li key={href}><Link href={href} className="block rounded-md border border-black/[0.06] px-3 py-2.5 text-sm hover:border-[#B08D57] dark:border-white/10">{label} →</Link></li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}

/** Readable view of a test answer: colours, Venus signs, look, free answer. */
function LabView({ data, t }: { data: Record<string, unknown>; t: (typeof TXT)["en"] }) {
  const d = data as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const cols: { hex: string; name?: string; share?: number }[] = Array.isArray(d.colors) ? d.colors.filter((c: unknown) => c && typeof c === "object") : Array.isArray(d.palette) ? d.palette : [];
  return (
    <div className="space-y-2 text-sm">
      {typeof d.answer === "string" && <div className="rounded-lg bg-black/[0.03] p-3 whitespace-pre-wrap dark:bg-white/5">{d.answer}</div>}
      {(d.title || d.look || d.type) && <p><b>{String(d.title ?? d.look ?? d.type)}</b>{d.era ? ` · ${String(d.era)}` : ""}{d.style ? ` · ${String(d.style)}` : ""}</p>}
      {cols.length > 0 && <div className="flex flex-wrap gap-1.5">{cols.map((c, i) => <span key={i} className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-2 py-0.5 text-xs dark:border-white/15"><span className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10" style={{ background: c.hex }} />{c.name ?? c.hex}{typeof c.share === "number" ? ` ${Math.round(c.share * 100)}%` : ""}</span>)}</div>}
      {(["skin_hex", "hair_hex", "eyes_hex"] as const).some((k) => d[k]) && <div className="flex flex-wrap gap-1.5">{(["skin_hex", "hair_hex", "eyes_hex"] as const).map((k) => d[k] ? <span key={k} className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-2 py-0.5 text-xs dark:border-white/15"><span className="h-3.5 w-3.5 rounded-full" style={{ background: d[k] }} />{k.replace("_hex", "")}</span> : null)}{d.season && <span className="text-xs">· {String(d.season)} {String(d.nuance ?? "")} · {Math.round((Number(d.confidence) || 0) * 100)}%</span>}</div>}
      {Array.isArray(d.venus) && d.venus.length > 0 && (
        <div>
          <p className="text-[11px] tracking-[0.12em] text-black/45 uppercase dark:text-white/45">{t.labX.venus}</p>
          <ul className="mt-1 space-y-1">{d.venus.map((x: { sign?: string; score?: number; why?: string }, i: number) => <li key={i} className="flex gap-2"><span className="w-24 shrink-0 font-medium capitalize">♀ {x.sign}</span><span className="w-10 shrink-0 text-xs text-[#B08D57]">{Math.round((Number(x.score) || 0) * 100)}%</span><span className="min-w-0 text-xs text-black/60 dark:text-white/60">{x.why}</span></li>)}</ul>
        </div>
      )}
      {typeof d.description === "string" && <p className="text-xs text-black/65 dark:text-white/65">{d.description}</p>}
      {typeof d.summary === "string" && <p className="text-xs text-black/65 dark:text-white/65">{d.summary}</p>}
      {Array.isArray(d.works) && <p className="text-xs">✓ {d.works.join(" · ")}</p>}
      {Array.isArray(d.change) && <p className="text-xs">↻ {d.change.join(" · ")}</p>}
    </div>
  );
}
