"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * Venus AI Chat — the complete chatbot of AI Venus Studio (the simple «Chat» stays next to it).
 * Chats live in the table ai_chats (each team member sees only their own): projects, pins, search, per-chat settings.
 * Model picker by service with cost tags, favourites and the whole catalogue of a service; Venus + AI / Pure AI / no filters;
 * assistants (ready and your own), instructions, answer length and tone, study and deep modes; «/» commands; photos, dictation,
 * listening; on every answer: copy, redo, redo with another model, rewrite, translate, star, vote, fork, image, save as prompt;
 * compare up to three models; images made in the chat (also private, see Vault.tsx); export; numbers of the chat.
 * Photos are not kept in the saved chat (too big): only a mark that there were some.
 */
import { TakePhoto } from "@/components/ui/PhotoButtons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { Md } from "@/components/admin/AiAssistant";
import { aiImage, aiModels, askAi, photoData, type AiMsg } from "@/lib/ai-client";
import { groupModels } from "@/lib/ai-bill";
import { libUpload, pickMedia, pickPrompt, promptQuick } from "@/lib/ai-library";
import { modeOf, type AiMode, type AiSettings } from "@/lib/ai-settings";
import { supabaseBrowser } from "@/lib/supabase/client";
import { BillTag, provName } from "./BillTag";
import { Icon, type IconName } from "./Icon";
import { PrivateNote, PrivateToggle } from "./Vault";

type Lang = "en" | "it" | "pl";
type Meta = { model: string; real?: string; mode?: AiMode; ms: number; tin: number; tout: number };
type VMsg = { role: "user" | "assistant"; content: string; images?: string[]; nimg?: number; img?: { url: string; private?: boolean; prompt: string }; meta?: Meta; at: number; star?: boolean; vote?: 1 | -1; cmp?: { model: string; text: string; ms: number }[] };
type ChatSet = { model?: string; mode?: AiMode; free?: boolean; assistant?: string; instructions?: string; len?: "short" | "normal" | "long"; tone?: string; study?: boolean; deep?: boolean; temp?: number };
type VChat = { id: string; title: string; folder: string; pinned: boolean; settings: ChatSet; messages: VMsg[]; updated_at: string; temp?: boolean };
type Assistant = { k: string; icon: IconName; name: string; sys: string; own?: boolean };
type Prefs = { font: number; enter: boolean; favs: string[]; about: string; own: Assistant[]; imgModel: string };

const PREFS: Prefs = { font: 14, enter: true, favs: [], about: "", own: [], imgModel: "" };
const PK = "hov.vchat.prefs";
const TONES = ["", "warm", "pro", "direct", "ironic", "poetic"] as const;

const T = {
  en: {
    newChat: "New chat", temp: "Temporary chat", tempH: "Not saved: it disappears when you leave.", search: "Search in every chat", pinned: "Pinned", all: "All chats", none: "No chats yet.", project: "Project", noProject: "No project", projects: "Projects", rename: "Rename", del: "Delete", delQ: "Delete this chat?", pin: "Pin", unpin: "Unpin", move: "Move to a project (name; empty = none)",
    auto: "Automatic", autoH: "The models chosen in Settings, tried in order.", pick: "Choose the model", pickH: "By service, with what it costs. The star keeps a model among your favourites.", favs: "Favourites", inUse: "Models in use (Settings)", whole: "Whole catalogue of", load: "Load every model", loading: "Loading…", find: "Search a model",
    venus: "Venus + AI", pure: "Pure AI", free: "No filters", freeH: "Uses the uncensored models (private tool of the team).", assistant: "Assistant", noAssistant: "No assistant", assistants: "Assistants", mine: "Your assistants", addA: "New assistant", aName: "Name", aSys: "What it must do (instructions)", save: "Save", cancel: "Cancel",
    settings: "Chat settings", instr: "Instructions for this chat", instrPh: "e.g. always answer as a stylist of the 70s; write for Instagram…", len: "Length of the answers", lens: { short: "Short", normal: "Normal", long: "Long" }, tone: "Tone", tones: { "": "As House of Venus", warm: "Warm", pro: "Professional", direct: "Direct", ironic: "Ironic", poetic: "Poetic" } as Record<string, string>, study: "Study mode", studyH: "Explains step by step and checks that it is clear.", deep: "Think it through", deepH: "Reasons more before answering (slower).", temp2: "Creativity", about: "About you (for every chat)", aboutPh: "e.g. I am Adonis, the owner; write to me in Italian, short.", font: "Text size", enter: "Enter sends (Shift+Enter = new line)", reset: "Back to default",
    ph: "Write a message… ( / for the commands )", send: "Send", stop: "Stop", thinking: "Thinking", attach: "Photo", lib: "From the library", prompts: "Prompt archive", mic: "Dictate", improve: "Improve my question", image: "Create an image", imgPh: "Describe the image…", imgModel: "Image model", imgBusy: "Creating the image", make: "Create",
    copy: "Copy", copied: "Copied", redo: "Redo", redoWith: "Redo with another model", shorter: "Shorter", longer: "Longer", simpler: "Simpler", translate: "Translate", listen: "Listen", star: "Star", good: "Good", bad: "Bad", fork: "New chat from here", toImage: "Image from this", savePrompt: "Save as prompt", saved: "Saved", edit: "Edit and send again", remove: "Remove",
    compare: "Compare models", compareH: "The last question goes to up to three models: keep the answer you prefer.", run: "Compare", keep: "Keep this one", export: "Export", stats: "Numbers of the chat", msgs: "messages", words: "words", tokens: "tokens", sum: "Summarise and continue", sumQ: "Summarise this whole conversation in a few points, so that we can go on from here in a new chat.", findIn: "Find in this chat", starred: "Starred answers", empty: "Ask anything: the shop, a text, a translation, a photo, an idea. Choose a model or leave Automatic.",
    cmds: "Commands", you: "You", lockedImg: "Private image (see it in the Private vault)", err: "It did not answer", tried: "tried", more: "More", history: "Chats", close: "Close", rw: { shorter: "Rewrite your last answer shorter, keeping what matters.", longer: "Rewrite your last answer longer and more complete.", simpler: "Rewrite your last answer in simpler words.", translate: "Translate your last answer into" },
    sugg: ["Write 3 Instagram captions for a 70s silk dress", "What sold best this month?", "Explain Venus in Libra in 5 lines", "Translate the last product description into Polish"],
  },
  it: {
    newChat: "Nuova chat", temp: "Chat temporanea", tempH: "Non viene salvata: sparisce quando esci.", search: "Cerca in tutte le chat", pinned: "Fissate", all: "Tutte le chat", none: "Ancora nessuna chat.", project: "Progetto", noProject: "Nessun progetto", projects: "Progetti", rename: "Rinomina", del: "Elimina", delQ: "Eliminare questa chat?", pin: "Fissa", unpin: "Togli", move: "Sposta in un progetto (nome; vuoto = nessuno)",
    auto: "Automatico", autoH: "I modelli scelti nelle Impostazioni, provati in ordine.", pick: "Scegli il modello", pickH: "Per servizio, con quanto costa. La stella tiene un modello tra i preferiti.", favs: "Preferiti", inUse: "Modelli in uso (Impostazioni)", whole: "Tutto il catalogo di", load: "Carica tutti i modelli", loading: "Carico…", find: "Cerca un modello",
    venus: "Venus + IA", pure: "IA pura", free: "Senza filtri", freeH: "Usa i modelli senza censura (strumento privato del team).", assistant: "Assistente", noAssistant: "Nessun assistente", assistants: "Assistenti", mine: "I tuoi assistenti", addA: "Nuovo assistente", aName: "Nome", aSys: "Cosa deve fare (istruzioni)", save: "Salva", cancel: "Annulla",
    settings: "Impostazioni della chat", instr: "Istruzioni per questa chat", instrPh: "es. rispondi sempre come una stylist anni '70; scrivi per Instagram…", len: "Lunghezza delle risposte", lens: { short: "Brevi", normal: "Normali", long: "Lunghe" }, tone: "Tono", tones: { "": "Come House of Venus", warm: "Caldo", pro: "Professionale", direct: "Diretto", ironic: "Ironico", poetic: "Poetico" } as Record<string, string>, study: "Modalità studio", studyH: "Spiega passo per passo e controlla che sia chiaro.", deep: "Pensa a fondo", deepH: "Ragiona di più prima di rispondere (più lenta).", temp2: "Creatività", about: "Su di te (per tutte le chat)", aboutPh: "es. sono Adonis, il titolare; scrivimi in italiano, breve.", font: "Grandezza del testo", enter: "Invio manda il messaggio (Maiusc+Invio = a capo)", reset: "Torna al predefinito",
    ph: "Scrivi un messaggio… ( / per i comandi )", send: "Invia", stop: "Ferma", thinking: "Sto pensando", attach: "Foto", lib: "Dalla libreria", prompts: "Archivio prompt", mic: "Detta", improve: "Migliora la domanda", image: "Crea un'immagine", imgPh: "Descrivi l'immagine…", imgModel: "Modello immagini", imgBusy: "Creo l'immagine", make: "Crea",
    copy: "Copia", copied: "Copiato", redo: "Rifai", redoWith: "Rifai con un altro modello", shorter: "Più breve", longer: "Più lunga", simpler: "Più semplice", translate: "Traduci", listen: "Ascolta", star: "Stella", good: "Buona", bad: "Non va", fork: "Nuova chat da qui", toImage: "Immagine da questa", savePrompt: "Salva come prompt", saved: "Salvato", edit: "Modifica e rimanda", remove: "Togli",
    compare: "Confronta modelli", compareH: "L'ultima domanda va a un massimo di tre modelli: tieni la risposta che preferisci.", run: "Confronta", keep: "Tieni questa", export: "Esporta", stats: "Numeri della chat", msgs: "messaggi", words: "parole", tokens: "token", sum: "Riassumi e continua", sumQ: "Riassumi tutta questa conversazione in pochi punti, così possiamo continuare da qui in una chat nuova.", findIn: "Cerca in questa chat", starred: "Risposte con la stella", empty: "Chiedi qualsiasi cosa: il negozio, un testo, una traduzione, una foto, un'idea. Scegli un modello o lascia Automatico.",
    cmds: "Comandi", you: "Tu", lockedImg: "Immagine privata (la vedi nella Cartella privata)", err: "Non ha risposto", tried: "provati", more: "Altro", history: "Chat", close: "Chiudi", rw: { shorter: "Riscrivi la tua ultima risposta più breve, tenendo quello che conta.", longer: "Riscrivi la tua ultima risposta più lunga e completa.", simpler: "Riscrivi la tua ultima risposta con parole più semplici.", translate: "Traduci la tua ultima risposta in" },
    sugg: ["Scrivi 3 didascalie Instagram per un abito di seta anni '70", "Cosa si è venduto di più questo mese?", "Spiega Venere in Bilancia in 5 righe", "Traduci in polacco l'ultima descrizione prodotto"],
  },
  pl: {
    newChat: "Nowy czat", temp: "Czat tymczasowy", tempH: "Nie jest zapisywany: znika po wyjściu.", search: "Szukaj we wszystkich czatach", pinned: "Przypięte", all: "Wszystkie czaty", none: "Brak czatów.", project: "Projekt", noProject: "Bez projektu", projects: "Projekty", rename: "Zmień nazwę", del: "Usuń", delQ: "Usunąć ten czat?", pin: "Przypnij", unpin: "Odepnij", move: "Przenieś do projektu (nazwa; puste = brak)",
    auto: "Automatycznie", autoH: "Modele wybrane w Ustawieniach, próbowane po kolei.", pick: "Wybierz model", pickH: "Według usługi, z kosztem. Gwiazdka zapisuje model w ulubionych.", favs: "Ulubione", inUse: "Modele w użyciu (Ustawienia)", whole: "Cały katalog", load: "Wczytaj wszystkie modele", loading: "Wczytuję…", find: "Szukaj modelu",
    venus: "Venus + AI", pure: "Czyste AI", free: "Bez filtrów", freeH: "Używa modeli bez cenzury (prywatne narzędzie zespołu).", assistant: "Asystent", noAssistant: "Bez asystenta", assistants: "Asystenci", mine: "Twoi asystenci", addA: "Nowy asystent", aName: "Nazwa", aSys: "Co ma robić (instrukcje)", save: "Zapisz", cancel: "Anuluj",
    settings: "Ustawienia czatu", instr: "Instrukcje dla tego czatu", instrPh: "np. odpowiadaj zawsze jak stylistka lat 70.; pisz na Instagram…", len: "Długość odpowiedzi", lens: { short: "Krótkie", normal: "Zwykłe", long: "Długie" }, tone: "Ton", tones: { "": "Jak dom", warm: "Ciepły", pro: "Profesjonalny", direct: "Bezpośredni", ironic: "Ironiczny", poetic: "Poetycki" } as Record<string, string>, study: "Tryb nauki", studyH: "Tłumaczy krok po kroku i sprawdza, czy jasne.", deep: "Przemyśl dokładnie", deepH: "Więcej rozumowania przed odpowiedzią (wolniej).", temp2: "Kreatywność", about: "O Tobie (dla każdego czatu)", aboutPh: "np. jestem Adonis, właściciel; pisz krótko.", font: "Rozmiar tekstu", enter: "Enter wysyła (Shift+Enter = nowa linia)", reset: "Przywróć domyślne",
    ph: "Napisz wiadomość… ( / komendy )", send: "Wyślij", stop: "Stop", thinking: "Myślę", attach: "Zdjęcie", lib: "Z biblioteki", prompts: "Archiwum opisów", mic: "Dyktuj", improve: "Popraw pytanie", image: "Utwórz obraz", imgPh: "Opisz obraz…", imgModel: "Model obrazów", imgBusy: "Tworzę obraz", make: "Utwórz",
    copy: "Kopiuj", copied: "Skopiowano", redo: "Ponów", redoWith: "Ponów innym modelem", shorter: "Krócej", longer: "Dłużej", simpler: "Prościej", translate: "Tłumacz", listen: "Posłuchaj", star: "Gwiazdka", good: "Dobra", bad: "Zła", fork: "Nowy czat stąd", toImage: "Obraz z tego", savePrompt: "Zapisz jako opis", saved: "Zapisano", edit: "Edytuj i wyślij ponownie", remove: "Usuń",
    compare: "Porównaj modele", compareH: "Ostatnie pytanie trafia do maks. trzech modeli: zostaw odpowiedź, którą wolisz.", run: "Porównaj", keep: "Zostaw tę", export: "Eksport", stats: "Liczby czatu", msgs: "wiadomości", words: "słów", tokens: "tokenów", sum: "Streść i kontynuuj", sumQ: "Streść całą tę rozmowę w kilku punktach, abyśmy mogli kontynuować w nowym czacie.", findIn: "Szukaj w tym czacie", starred: "Odpowiedzi z gwiazdką", empty: "Zapytaj o cokolwiek: sklep, tekst, tłumaczenie, zdjęcie, pomysł. Wybierz model lub zostaw Automatycznie.",
    cmds: "Komendy", you: "Ty", lockedImg: "Prywatny obraz (zobacz w Prywatnym sejfie)", err: "Brak odpowiedzi", tried: "próbowano", more: "Więcej", history: "Czaty", close: "Zamknij", rw: { shorter: "Napisz ostatnią odpowiedź krócej, zachowując to, co ważne.", longer: "Napisz ostatnią odpowiedź dłużej i pełniej.", simpler: "Napisz ostatnią odpowiedź prostszymi słowami.", translate: "Przetłumacz ostatnią odpowiedź na" },
    sugg: ["Napisz 3 opisy na Instagram do jedwabnej sukni z lat 70.", "Co sprzedało się najlepiej w tym miesiącu?", "Wyjaśnij Wenus w Wadze w 5 linijkach", "Przetłumacz ostatni opis produktu na włoski"],
  },
};

/** Ready assistants (the instructions are in English: every model follows them best). */
const ASSISTANTS: (Omit<Assistant, "name"> & { name: Record<Lang, string> })[] = [
  { k: "stylist", icon: "venus", name: { en: "Stylist", it: "Stylist", pl: "Stylistka" }, sys: "You are a senior fashion stylist of a vintage boutique. Give concrete outfit advice: pieces, colours, fabrics, eras, how to combine them, for which occasion. Never invent brands, measurements or prices." },
  { k: "copy", icon: "edit", name: { en: "Copywriter", it: "Copywriter", pl: "Copywriter" }, sys: "You are the copywriter of House of Venus: elegant, warm, precise, a little mystical, never pushy, no clichés. Write ready-to-publish texts with a clear structure; offer two variants when it helps." },
  { k: "social", icon: "share", name: { en: "Social media", it: "Social media", pl: "Social media" }, sys: "You are a social media manager for Instagram, TikTok and Facebook of a vintage fashion and astrology brand. Give hooks, captions, hashtags (max 8, relevant) and a call to action; keep every caption short." },
  { k: "astro", icon: "star", name: { en: "Astrologer", it: "Astrologa", pl: "Astrolożka" }, sys: "You are a professional astrologer who explains clearly: planets, signs, houses, aspects, Venus in the chart and what it says about beauty, love and style. Never promise events; speak of tendencies." },
  { k: "translator", icon: "globe", name: { en: "Translator PL · EN · IT", it: "Traduttrice PL · EN · IT", pl: "Tłumaczka PL · EN · IT" }, sys: "You are a professional translator between Polish, English and Italian for a fashion boutique. Translate naturally, keep the tone and the formatting; give only the translation unless asked for notes." },
  { k: "seo", icon: "search", name: { en: "SEO", it: "SEO", pl: "SEO" }, sys: "You are an SEO specialist for a fashion e-commerce: titles under 60 characters, meta descriptions under 155, keywords, clean headings, internal link ideas. Be concrete, give the final texts." },
  { k: "care", icon: "heart", name: { en: "Customer care", it: "Assistenza clienti", pl: "Obsługa klienta" }, sys: "You write replies to customers of a vintage boutique: kind, clear, short, with the next step. Never promise what is not certain (delivery dates, refunds) without saying it must be checked." },
  { k: "analyst", icon: "chart", name: { en: "Analyst", it: "Analista", pl: "Analityk" }, sys: "You are a business analyst of an online boutique. Read the numbers you are given or can read with your tools, say what they mean, what to watch and three concrete actions. Use tables when they help." },
  { k: "teacher", icon: "book", name: { en: "Teacher", it: "Insegnante", pl: "Nauczyciel" }, sys: "You are a patient teacher: explain from zero with simple words and one example, then check understanding with one short question." },
  { k: "coder", icon: "terminal", name: { en: "Developer", it: "Sviluppatore", pl: "Programista" }, sys: "You are a senior developer (TypeScript, Next.js, Supabase, SQL). Give working code in fenced blocks, explain briefly what it does and what can go wrong." },
  { k: "prompt", icon: "sparkles", name: { en: "Prompt engineer", it: "Prompt engineer", pl: "Prompt engineer" }, sys: "You write prompts for image and video models. Ask nothing: give the final prompt in English, with subject, setting, light, lens, style and what to avoid; then one shorter variant." },
];

/** «/» commands: text typed after the command (or the last answer when empty) goes in {x}. */
const CMDS: { k: string; alias: string[]; d: Record<Lang, string>; p?: string }[] = [
  { k: "summary", alias: ["riassumi", "streszcz"], d: { en: "Summarise", it: "Riassumi", pl: "Streść" }, p: "Summarise in a few clear points:\n\n{x}" },
  { k: "translate", alias: ["traduci", "tlumacz"], d: { en: "Translate (say the language first)", it: "Traduci (scrivi prima la lingua)", pl: "Przetłumacz (najpierw język)" }, p: "Translate, keeping tone and formatting. Language and text:\n\n{x}" },
  { k: "table", alias: ["tabella", "tabela"], d: { en: "Turn into a table", it: "Trasforma in tabella", pl: "Zamień w tabelę" }, p: "Turn this into a clear markdown table:\n\n{x}" },
  { k: "proscons", alias: ["procontro", "zaprzeciw"], d: { en: "Pros and cons", it: "Pro e contro", pl: "Za i przeciw" }, p: "List pros and cons, then a short verdict:\n\n{x}" },
  { k: "outline", alias: ["scaletta", "plan"], d: { en: "Outline", it: "Scaletta", pl: "Konspekt" }, p: "Write a clear outline with sections and points for:\n\n{x}" },
  { k: "titles", alias: ["titoli", "tytuly"], d: { en: "10 titles", it: "10 titoli", pl: "10 tytułów" }, p: "Write 10 different titles for:\n\n{x}" },
  { k: "formal", alias: ["formale", "formalnie"], d: { en: "More formal", it: "Più formale", pl: "Bardziej formalnie" }, p: "Rewrite in a formal, professional tone:\n\n{x}" },
  { k: "friendly", alias: ["informale", "luzno"], d: { en: "More friendly", it: "Più amichevole", pl: "Bardziej przyjaźnie" }, p: "Rewrite in a warm, friendly tone:\n\n{x}" },
  { k: "fix", alias: ["correggi", "popraw"], d: { en: "Fix grammar and style", it: "Correggi grammatica e stile", pl: "Popraw gramatykę i styl" }, p: "Correct grammar, spelling and style without changing the meaning; give only the corrected text:\n\n{x}" },
  { k: "email", alias: ["mail"], d: { en: "Write an e-mail", it: "Scrivi un'e-mail", pl: "Napisz e-mail" }, p: "Write a short, kind e-mail (subject + body) about:\n\n{x}" },
  { k: "instagram", alias: ["ig"], d: { en: "Instagram post", it: "Post Instagram", pl: "Post na Instagram" }, p: "Write an Instagram caption with a hook, 3 short lines, a call to action and up to 8 hashtags about:\n\n{x}" },
  { k: "product", alias: ["prodotto", "produkt"], d: { en: "Product description", it: "Descrizione prodotto", pl: "Opis produktu" }, p: "Write a product description for a one-of-a-kind vintage piece (story, fabric, fit, how to wear it), never inventing measurements or brand. The piece:\n\n{x}" },
  { k: "seo", alias: [], d: { en: "SEO title and description", it: "Titolo e descrizione SEO", pl: "Tytuł i opis SEO" }, p: "Write an SEO title (max 60 characters) and a meta description (max 155) for:\n\n{x}" },
  { k: "explain", alias: ["spiega", "wyjasnij"], d: { en: "Explain simply", it: "Spiega in modo semplice", pl: "Wyjaśnij prosto" }, p: "Explain simply, with one example:\n\n{x}" },
  { k: "ideas", alias: ["idee", "pomysly"], d: { en: "10 ideas", it: "10 idee", pl: "10 pomysłów" }, p: "Give 10 concrete, different ideas for:\n\n{x}" },
  { k: "img", alias: ["immagine", "obraz"], d: { en: "Create an image", it: "Crea un'immagine", pl: "Utwórz obraz" } },
  { k: "new", alias: ["nuova", "nowy"], d: { en: "New chat", it: "Nuova chat", pl: "Nowy czat" } },
  { k: "export", alias: ["esporta", "eksport"], d: { en: "Export this chat", it: "Esporta questa chat", pl: "Eksportuj czat" } },
];

const db = () => supabaseBrowser().from("ai_chats");
const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
/** What is saved: no photos (data URLs), private images only as a mark. */
const lean = (m: VMsg[]): VMsg[] => m.map(({ images, img, ...x }) => ({ ...x, ...(images?.length ? { nimg: images.length } : {}), ...(img ? { img: img.private ? { url: "", private: true, prompt: img.prompt } : img } : {}) }));
const btn = "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-black/10 px-3 text-xs whitespace-nowrap transition hover:border-[#B08D57] disabled:opacity-40 dark:border-white/15";
const ico = "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-black/55 transition hover:bg-black/[0.06] hover:text-black disabled:opacity-40 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white";
const sheet = "max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-4 text-[#17151A] shadow-2xl sm:rounded-2xl sm:p-5 dark:bg-[#231a2b] dark:text-white";
const field = "w-full rounded-lg border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-[#B08D57] dark:border-white/20";

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 sm:items-center sm:p-6" onClick={onClose} role="dialog" aria-modal aria-label={title}>
      <div className={`${sheet} ${wide ? "sm:max-w-4xl" : ""}`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between gap-3"><h3 className="min-w-0 font-display text-xl leading-tight break-words">{title}</h3><button type="button" onClick={onClose} aria-label="×" className={ico}><Icon name="x" /></button></div>
        {children}
      </div>
    </div>
  );
}
function Toggle({ on, label, help, onChange }: { on: boolean; label: string; help?: string; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full min-w-0 items-center gap-3 rounded-xl border border-black/10 p-2.5 text-left dark:border-white/15">
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition ${on ? "bg-[#B08D57]" : "bg-black/20 dark:bg-white/20"}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${on ? "left-[18px]" : "left-0.5"}`} /></span>
      <span className="min-w-0"><span className="block text-sm break-words">{label}</span>{help && <span className="block text-[11px] leading-snug break-words opacity-60">{help}</span>}</span>
    </button>
  );
}

/** Model picker: Automatic, favourites, the models in use by service, and the whole catalogue of a service on request. */
function ModelPicker({ settings, value, favs, onFav, onPick, onClose, t, multi, chosen }: { settings: AiSettings; value: string; favs: string[]; onFav: (id: string) => void; onPick: (id: string) => void; onClose: () => void; t: (typeof T)["en"]; multi?: boolean; chosen?: string[] }) {
  const locale = useLocale();
  const [q, setQ] = useState("");
  const [extra, setExtra] = useState<Record<string, string[] | "busy">>({});
  const base = useMemo(() => [...new Set([...settings.models.agent, ...settings.models.write, ...settings.models.vision, ...settings.models.summary, ...settings.models.translate, ...settings.models.uncensored])], [settings]);
  const groups = useMemo(() => groupModels(base, locale), [base, locale]);
  const s = q.trim().toLowerCase();
  const hit = (id: string) => !s || id.toLowerCase().includes(s);
  const row = (id: string) => {
    const on = multi ? chosen?.includes(id) : value === id;
    return (
      <li key={id} className={`flex min-w-0 items-center gap-2 rounded-lg border px-2.5 py-1.5 ${on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/10"}`}>
        <button type="button" onClick={() => onPick(id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          {on && <Icon name="check" size={15} className="text-[#B08D57]" />}
          <span className="min-w-0 flex-1 truncate font-mono text-[12px]">{id.slice(id.indexOf(":") + 1)}</span>
          <BillTag model={id} />
        </button>
        <button type="button" onClick={() => onFav(id)} aria-label={t.star} className={`${ico} h-7 w-7 ${favs.includes(id) ? "text-[#B08D57] dark:text-[#E8D4A8]" : ""}`}><Icon name="star" size={15} /></button>
      </li>
    );
  };
  const loadAll = (p: string) => { setExtra((x) => ({ ...x, [p]: "busy" })); void aiModels(p).then((r) => setExtra((x) => ({ ...x, [p]: "models" in r && r.models ? r.models.map((m) => (m.includes(":") && m.startsWith(`${p}:`) ? m : `${p}:${m}`)) : [] }))); };
  return (
    <Modal title={multi ? t.compare : t.pick} onClose={onClose}>
      <p className="text-xs opacity-65">{multi ? t.compareH : t.pickH}</p>
      <label className="relative mt-3 block"><Icon name="search" size={16} className="absolute top-1/2 left-3 -translate-y-1/2 opacity-50" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.find} className={`${field} h-10 pl-9`} /></label>
      {!multi && (
        <button type="button" onClick={() => onPick("")} className={`mt-3 flex w-full items-center gap-3 rounded-xl border p-3 text-left ${!value ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/10"}`}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#B08D57]/15 text-[#8a6a35] dark:text-[#E8D4A8]"><Icon name="bolt" /></span>
          <span className="min-w-0"><span className="block text-sm font-medium">{t.auto}</span><span className="block text-[11px] opacity-60">{t.autoH}</span></span>
        </button>
      )}
      {favs.filter(hit).length > 0 && <><p className="mt-4 mb-1.5 text-[10px] tracking-[0.16em] uppercase opacity-55">{t.favs}</p><ul className="grid gap-1.5 sm:grid-cols-2">{favs.filter(hit).map(row)}</ul></>}
      <p className="mt-4 text-[10px] tracking-[0.16em] uppercase opacity-55">{t.inUse}</p>
      {groups.map(([p, , list]) => {
        const more = extra[p];
        const ids = [...new Set([...list.map(([id]) => id), ...(Array.isArray(more) ? more : [])])].filter(hit);
        if (!ids.length && s) return null;
        return (
          <section key={p} className="mt-3">
            <p className="mb-1.5 flex flex-wrap items-center gap-2 text-sm font-medium">{provName(p)} <BillTag provider={p} /><span className="text-[11px] font-normal opacity-50">{ids.length}</span>
              {!more && <button type="button" onClick={() => loadAll(p)} className="ml-auto text-[11px] font-normal underline opacity-70">{t.load}</button>}
              {more === "busy" && <span className="ml-auto text-[11px] font-normal opacity-60">{t.loading}</span>}
            </p>
            <ul className="grid gap-1.5 sm:grid-cols-2">{ids.slice(0, 300).map(row)}</ul>
          </section>
        );
      })}
    </Modal>
  );
}

export function VenusChat({ ai, onMakeImage }: { ai: AiSettings; onMakeImage?: (prompt: string) => void }) {
  const locale = useLocale();
  const L = (locale === "it" || locale === "pl" ? locale : "en") as Lang;
  const t = T[L];
  const [chats, setChats] = useState<VChat[]>([]);
  const [cur, setCur] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"" | "text" | "image">("");
  const [since, setSince] = useState(0);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [folder, setFolder] = useState<string | null>(null);
  const [inq, setInq] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [prefs, setPrefs] = useState<Prefs>(PREFS);
  const [panel, setPanel] = useState<"" | "model" | "redo" | "compare" | "settings" | "assistants" | "stats" | "starred">("");
  const [redoAt, setRedoAt] = useState(-1);
  const [cmpPick, setCmpPick] = useState<string[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [imgMode, setImgMode] = useState(false);
  const [flash, setFlash] = useState("");
  const [rec, setRec] = useState(false);
  const [menu, setMenu] = useState(-1);
  const [newA, setNewA] = useState<{ name: string; sys: string } | null>(null);
  const [draft, setDraft] = useState<VChat | null>(null);
  const run = useRef(0);
  const file = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const recRef = useRef<{ stop: () => void } | null>(null);
  const brain = ai.brain;

  // ——— data ———
  useEffect(() => {
    try { setPrefs({ ...PREFS, ...(JSON.parse(localStorage.getItem(PK) ?? "{}") as Partial<Prefs>) }); } catch { /* first time */ }
    void db().select("id,title,folder,pinned,settings,messages,updated_at").order("updated_at", { ascending: false }).limit(300).then(({ data }) => setChats(((data ?? []) as VChat[]).map((c) => ({ ...c, settings: c.settings ?? {}, messages: Array.isArray(c.messages) ? c.messages : [] }))));
  }, []);
  const savePrefs = (p: Partial<Prefs>) => setPrefs((x) => { const n = { ...x, ...p }; try { localStorage.setItem(PK, JSON.stringify(n)); } catch { /* blocked */ } return n; });
  const chat = draft && draft.id === cur ? draft : chats.find((c) => c.id === cur) ?? null;
  const set: ChatSet = chat?.settings ?? draft?.settings ?? {};
  const mode: AiMode = set.mode ?? modeOf(brain, "chat");
  const model = set.model ?? "";
  const assistants: Assistant[] = useMemo(() => [...ASSISTANTS.map((a) => ({ ...a, name: a.name[L] })), ...prefs.own.map((a) => ({ ...a, own: true }))], [L, prefs.own]);
  const assistant = assistants.find((a) => a.k === set.assistant) ?? null;
  const imgModels = ai.models.image;

  /** Writes a chat in the list and, unless temporary, in the database. */
  const put = useCallback((c: VChat) => {
    const n = { ...c, updated_at: new Date().toISOString() };
    if (n.temp) { setDraft(n); return n; }
    setDraft(null);
    setChats((l) => [n, ...l.filter((x) => x.id !== n.id)]);
    void db().upsert({ id: n.id, title: n.title, folder: n.folder, pinned: n.pinned, settings: n.settings, messages: lean(n.messages), updated_at: n.updated_at });
    return n;
  }, []);
  const blank = (temp = false): VChat => ({ id: uid(), title: "", folder: folder ?? "", pinned: false, settings: { ...(chat ? { model: set.model, mode: set.mode } : {}) }, messages: [], updated_at: new Date().toISOString(), temp });
  const start = (temp = false) => { const c = blank(temp); setDraft(c); setCur(c.id); setErr(""); setDrawer(false); setText(""); };
  const patchSet = (p: Partial<ChatSet>) => { const c = chat ?? blank(); const n = { ...c, settings: { ...c.settings, ...p } }; if (!chat) setCur(n.id); if (n.messages.length || !n.temp) { if (n.messages.length) put(n); else setDraft(n); } else setDraft(n); };
  const remove = (id: string) => { setChats((l) => l.filter((x) => x.id !== id)); if (cur === id) { setCur(""); setDraft(null); } void db().delete().eq("id", id); };
  const meta = (id: string, p: Partial<VChat>) => { const c = chats.find((x) => x.id === id); if (!c) return; const n = { ...c, ...p }; setChats((l) => l.map((x) => (x.id === id ? n : x))); void db().update(p).eq("id", id); };

  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [chat?.messages.length, busy]);

  // ——— asking ———
  const system = (st: ChatSet) => {
    const parts: string[] = [];
    const a = assistants.find((x) => x.k === st.assistant);
    if (a) parts.push(a.sys);
    if (prefs.about.trim()) parts.push(`About the person you talk to: ${prefs.about.trim()}`);
    if (st.instructions?.trim()) parts.push(st.instructions.trim());
    if (st.len === "short") parts.push("Answer briefly: at most four sentences or five short points.");
    if (st.len === "long") parts.push("Answer in depth: sections, details and examples.");
    const tone = { warm: "warm and close", pro: "professional and precise", direct: "direct, no frills", ironic: "light and a little ironic", poetic: "poetic and evocative" }[st.tone ?? ""];
    if (tone) parts.push(`Tone: ${tone}.`);
    if (st.study) parts.push("Study mode: explain step by step with simple words and one example; end with one short question to check understanding. For exercises, guide instead of giving the result at once.");
    if (st.deep) parts.push("Think carefully, step by step, before answering; check your reasoning, then give a well-argued final answer.");
    return parts.join("\n\n");
  };
  const call = (c: VChat, m?: string, plain?: boolean) => {
    const st = c.settings;
    const msgs: AiMsg[] = c.messages.filter((x) => !x.img && !x.cmp).slice(-30).map(({ role, content, images }) => ({ role, content, images }));
    return askAi(st.free ? "uncensored" : "agent", msgs, locale, (m ?? st.model) || undefined, { place: st.free ? "uncensored" : "chat", mode: st.mode ?? modeOf(brain, "chat"), system: system(st) || undefined, temperature: st.temp, maxTokens: st.len === "long" ? 4000 : st.deep ? 3000 : undefined, plain });
  };
  const ask = async (c: VChat, m?: string) => {
    const id = ++run.current;
    setBusy("text"); setSince(Date.now()); setErr("");
    const r = await call(c, m);
    if (id !== run.current) return;
    setBusy("");
    if (!r.ok) { const tr = "tried" in r ? r.tried : undefined; setErr(`${t.err}: ${r.error}${tr?.length ? ` · ${t.tried}: ${tr.join(" | ")}` : ""}`); return; }
    put({ ...c, messages: [...c.messages, { role: "assistant", content: r.reply, at: Date.now(), meta: { model: r.model, real: r.real, mode: r.mode, ms: r.ms, tin: r.tokensIn, tout: r.tokensOut } }] });
  };
  const makeImage = async (prompt: string) => {
    const p = prompt.trim();
    if (!p || busy) return;
    const base = chat ?? blank();
    const c = put({ ...base, title: base.title || p.slice(0, 50), messages: [...base.messages, { role: "user", content: p, at: Date.now() }] });
    setCur(c.id); setText(""); setImgMode(false);
    const id = ++run.current;
    setBusy("image"); setSince(Date.now()); setErr("");
    const r = await aiImage({ prompt: p, model: prefs.imgModel || undefined, source: "chat", mode: c.settings.mode });
    if (id !== run.current) return;
    setBusy("");
    if (!r.ok) { setErr(`${t.err}: ${r.error}`); return; }
    const im = r.images?.[0];
    put({ ...c, messages: [...c.messages, { role: "assistant", content: "", img: { url: im?.url ?? r.url, private: !!im?.private, prompt: p }, at: Date.now(), meta: { model: r.model, real: r.real, ms: r.ms, tin: 0, tout: 0 } }] });
  };
  const exportMd = (c = chat) => {
    if (!c) return;
    const md = `# ${c.title || "Venus AI Chat"}\n\n${c.messages.map((m) => `**${m.role === "user" ? t.you : "Venus AI"}**${m.meta ? ` _(${m.meta.model})_` : ""}\n\n${m.img ? `![image](${m.img.url})` : m.content}`).join("\n\n---\n\n")}\n`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    a.download = `venus-ai-chat-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
  };
  const send = async (raw = text) => {
    let msg = raw.trim();
    if ((!msg && !photos.length) || busy) return;
    if (imgMode) return void makeImage(msg);
    // «/» commands
    const cm = msg.match(/^\/(\S+)\s*([\s\S]*)$/);
    if (cm) {
      const c = CMDS.find((x) => x.k === cm[1]!.toLowerCase() || x.alias.includes(cm[1]!.toLowerCase()));
      if (c) {
        const arg = cm[2]!.trim();
        if (c.k === "new") return start();
        if (c.k === "export") { setText(""); return exportMd(); }
        if (c.k === "img") return void makeImage(arg || [...(chat?.messages ?? [])].reverse().find((m) => m.role === "assistant" && m.content)?.content.slice(0, 600) || "");
        const last = [...(chat?.messages ?? [])].reverse().find((m) => m.role === "assistant" && m.content)?.content ?? "";
        if (!arg && !last) return;
        msg = c.p!.replace("{x}", arg || last);
      }
    }
    setText("");
    const base = chat ?? blank();
    const c = put({ ...base, title: base.title || (msg || t.attach).slice(0, 50), messages: [...base.messages, { role: "user", content: msg, images: photos.length ? photos : undefined, at: Date.now() }] });
    setPhotos([]);
    setCur(c.id);
    await ask(c);
  };
  const redo = (i: number, m?: string) => {
    if (!chat || busy) return;
    const u = chat.messages.slice(0, i + 1).map((x) => x.role).lastIndexOf("user");
    if (u < 0) return;
    const c = put({ ...chat, messages: chat.messages.slice(0, u + 1) });
    void ask(c, m);
  };
  const follow = (line: string) => void send(line);
  const patchMsg = (i: number, p: Partial<VMsg>) => chat && put({ ...chat, messages: chat.messages.map((m, j) => (j === i ? { ...m, ...p } : m)) });
  const fork = (i: number) => { if (!chat) return; const c = put({ ...blank(), title: `${chat.title} ⑂`, settings: { ...chat.settings }, messages: chat.messages.slice(0, i + 1) }); setCur(c.id); };
  const compare = async () => {
    if (!chat || cmpPick.length < 2 || busy) return;
    setPanel("");
    const u = chat.messages.map((x) => x.role).lastIndexOf("user");
    if (u < 0) return;
    const base = { ...chat, messages: chat.messages.slice(0, u + 1) };
    const id = ++run.current;
    setBusy("text"); setSince(Date.now()); setErr("");
    const rs = await Promise.all(cmpPick.map(async (m) => { const r = await call(base, m, true); return { model: m, text: r.ok ? r.reply : `✗ ${r.error}`, ms: r.ok ? r.ms : 0 }; }));
    if (id !== run.current) return;
    setBusy("");
    put({ ...base, messages: [...base.messages, { role: "assistant", content: "", cmp: rs, at: Date.now() }] });
  };
  const improve = async () => {
    const q0 = text.trim();
    if (!q0 || busy) return;
    setBusy("text"); setSince(Date.now());
    const r = await askAi("write", [{ role: "user", content: `Rewrite this request so that an AI assistant understands it perfectly: clearer, complete, with the goal and the format wanted. Keep the language of the request. Give only the new request.\n\n${q0}` }], locale, undefined, { place: "text", plain: true, mode: "pure" });
    setBusy("");
    if (r.ok) setText(r.reply.trim());
  };
  const addPhotos = async (files: FileList | File[] | null) => {
    if (!files) return;
    const out: string[] = [];
    for (const f of Array.from(files).slice(0, 4)) if (f.type.startsWith("image/")) { const d = await photoData(f, 1100); if (d) { out.push(d); void libUpload(d, { source: "chat", name: f.name }); } }
    setPhotos((x) => [...x, ...out].slice(0, 4));
  };
  const fromLib = async () => { const l = await pickMedia({ max: 4, source: "chat" }); const out: string[] = []; for (const x of l) { const d = await photoData(x.url, 1100); if (d) out.push(d); } setPhotos((x) => [...x, ...out].slice(0, 4)); };
  const dictate = () => {
    if (rec) { recRef.current?.stop(); return; }
    const W = window as unknown as Record<string, new () => { lang: string; interimResults: boolean; continuous: boolean; onresult: (e: { results: { 0: { transcript: string }; isFinal: boolean }[] }) => void; onend: () => void; start: () => void; stop: () => void }>;
    const R = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!R) return;
    const r = new R();
    r.lang = { en: "en-GB", it: "it-IT", pl: "pl-PL" }[L];
    r.interimResults = false; r.continuous = true;
    r.onresult = (e) => { const last = e.results[e.results.length - 1]; if (last?.isFinal) setText((x) => `${x}${x && !x.endsWith(" ") ? " " : ""}${last[0].transcript.trim()}`); };
    r.onend = () => setRec(false);
    recRef.current = r; setRec(true); r.start();
  };
  const listen = (s: string) => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s.replace(/[*#`|_>]/g, "")); u.lang = { en: "en-GB", it: "it-IT", pl: "pl-PL" }[L]; speechSynthesis.speak(u); } catch { /* no voice */ } };
  const note = (k: string) => { setFlash(k); window.setTimeout(() => setFlash(""), 1500); };

  // ——— lists ———
  const folders = useMemo(() => [...new Set(chats.map((c) => c.folder).filter(Boolean))].sort(), [chats]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return chats.filter((c) => (folder === null || c.folder === folder) && (!s || (c.title + " " + c.messages.map((m) => m.content).join(" ")).toLowerCase().includes(s)));
  }, [chats, q, folder]);
  const cmds = text.startsWith("/") && !text.includes(" ") ? CMDS.filter((c) => (c.k + " " + c.alias.join(" ")).includes(text.slice(1).toLowerCase())) : [];
  const stats = useMemo(() => {
    const m = chat?.messages ?? [];
    return { n: m.length, words: m.reduce((a, x) => a + x.content.split(/\s+/).filter(Boolean).length, 0), tin: m.reduce((a, x) => a + (x.meta?.tin ?? 0), 0), tout: m.reduce((a, x) => a + (x.meta?.tout ?? 0), 0), models: [...new Set(m.map((x) => x.meta?.model).filter(Boolean))] as string[] };
  }, [chat]);
  const starred = useMemo(() => chats.flatMap((c) => c.messages.filter((m) => m.star).map((m) => ({ c, m }))), [chats]);
  const visible = (chat?.messages ?? []).map((m, i) => ({ m, i })).filter(({ m }) => !inq.trim() || m.content.toLowerCase().includes(inq.trim().toLowerCase()));

  const chatRow = (c: VChat) => (
    <li key={c.id} className="group flex items-center gap-0.5">
      <button type="button" onClick={() => { setCur(c.id); setDraft(null); setErr(""); setDrawer(false); }} className={`min-w-0 flex-1 rounded-lg px-2.5 py-2 text-left ${c.id === cur ? "bg-[#B08D57]/15" : "hover:bg-black/[0.04] dark:hover:bg-white/5"}`}>
        <span className="flex items-center gap-1.5 text-sm">{c.pinned && <Icon name="pin" size={13} className="text-[#B08D57]" />}<span className="min-w-0 truncate">{c.title || t.newChat}</span></span>
        <span className="block truncate text-[10px] opacity-50">{c.messages.length} {t.msgs} · {new Date(c.updated_at).toLocaleDateString(locale)}{c.folder ? ` · ${c.folder}` : ""}</span>
      </button>
      <button type="button" title={c.pinned ? t.unpin : t.pin} aria-label={c.pinned ? t.unpin : t.pin} onClick={() => meta(c.id, { pinned: !c.pinned })} className={`${ico} h-7 w-7`}><Icon name="pin" size={14} /></button>
      <button type="button" title={t.rename} aria-label={t.rename} onClick={() => { const n = window.prompt(t.rename, c.title); if (n !== null) meta(c.id, { title: n.trim().slice(0, 80) }); }} className={`${ico} h-7 w-7`}><Icon name="edit" size={14} /></button>
      <button type="button" title={t.project} aria-label={t.project} onClick={() => { const n = window.prompt(t.move, c.folder); if (n !== null) meta(c.id, { folder: n.trim().slice(0, 40) }); }} className={`${ico} h-7 w-7`}><Icon name="folder" size={14} /></button>
      <button type="button" title={t.del} aria-label={t.del} onClick={() => { if (window.confirm(t.delQ)) remove(c.id); }} className={`${ico} h-7 w-7 hover:text-red-600`}><Icon name="trash" size={14} /></button>
    </li>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]" style={{ fontSize: prefs.font }}>
      {/* ——— chats ——— */}
      <aside className={`min-w-0 space-y-2 ${drawer ? "fixed inset-0 z-[70] overflow-y-auto bg-white p-4 dark:bg-[#1c1424]" : "hidden lg:block"}`}>
        <div className="flex items-center gap-2 lg:hidden"><p className="flex-1 font-display text-xl">{t.history}</p><button type="button" onClick={() => setDrawer(false)} aria-label={t.close} className={ico}><Icon name="x" /></button></div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <button type="button" onClick={() => start()} className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#17151A] px-4 text-sm text-white dark:bg-[#E8D4A8] dark:text-[#1c1424]"><Icon name="plus" size={16} />{t.newChat}</button>
          <button type="button" onClick={() => start(true)} title={`${t.temp}: ${t.tempH}`} aria-label={t.temp} className={`${btn} h-10 w-10 px-0`}><Icon name="clock" size={16} /></button>
        </div>
        <label className="relative block"><Icon name="search" size={15} className="absolute top-1/2 left-3 -translate-y-1/2 opacity-50" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className={`${field} h-10 rounded-full pl-9`} /></label>
        {folders.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button type="button" onClick={() => setFolder(null)} className={`${btn} h-8 ${folder === null ? "border-[#B08D57] bg-[#B08D57]/15" : ""}`}>{t.all}</button>
            {folders.map((f) => <button key={f} type="button" onClick={() => setFolder(f)} className={`${btn} h-8 ${folder === f ? "border-[#B08D57] bg-[#B08D57]/15" : ""}`}><Icon name="folder" size={13} />{f}</button>)}
          </div>
        )}
        {shown.some((c) => c.pinned) && <><p className="pt-1 text-[10px] tracking-[0.16em] uppercase opacity-50">{t.pinned}</p><ul className="space-y-0.5">{shown.filter((c) => c.pinned).map(chatRow)}</ul></>}
        <p className="pt-1 text-[10px] tracking-[0.16em] uppercase opacity-50">{t.all} · {shown.length}</p>
        <ul className="max-h-[56vh] space-y-0.5 overflow-y-auto">{shown.filter((c) => !c.pinned).map(chatRow)}</ul>
        {!chats.length && <p className="text-xs opacity-55">{t.none}</p>}
        {starred.length > 0 && <button type="button" onClick={() => setPanel("starred")} className={`${btn} w-full justify-start`}><Icon name="star" size={14} className="text-[#B08D57]" />{t.starred} · {starred.length}</button>}
      </aside>

      {/* ——— conversation ——— */}
      <section className="flex min-h-[72vh] min-w-0 flex-col rounded-2xl border border-black/10 bg-white dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center gap-2 border-b border-black/10 px-3 py-2.5 dark:border-white/10">
          <button type="button" onClick={() => setDrawer(true)} aria-label={t.history} className={`${ico} lg:hidden`}><Icon name="menu" /></button>
          <button type="button" onClick={() => setPanel("model")} className={`${btn} max-w-full min-w-0`}>
            <Icon name={model ? "cpu" : "bolt"} size={15} className="text-[#B08D57]" />
            <span className="min-w-0 truncate">{model ? model.slice(model.indexOf(":") + 1) : t.auto}</span>
            {model && <BillTag model={model} />}
            <Icon name="down" size={14} />
          </button>
          {brain.on && brain.toggle && !set.free && (
            <span className="inline-flex h-9 shrink-0 overflow-hidden rounded-full border border-black/10 text-xs dark:border-white/15">
              {(["venus", "pure"] as const).map((m) => <button key={m} type="button" onClick={() => patchSet({ mode: m })} className={`px-3 whitespace-nowrap ${mode === m ? "bg-[#B08D57] text-white" : ""}`}>{m === "venus" ? t.venus : t.pure}</button>)}
            </span>
          )}
          <button type="button" onClick={() => setPanel("assistants")} className={`${btn} min-w-0 ${assistant ? "border-[#B08D57] bg-[#B08D57]/10" : ""}`}><Icon name={assistant?.icon ?? "bot"} size={15} /><span className="min-w-0 truncate">{assistant?.name ?? t.assistant}</span></button>
          {chat?.temp && <span className="inline-flex h-7 items-center gap-1 rounded-full bg-amber-500/15 px-2 text-[10px] text-amber-700 dark:text-amber-200"><Icon name="clock" size={12} />{t.temp}</span>}
          <span className="ml-auto flex items-center gap-0.5">
            {chat && chat.messages.length > 1 && <button type="button" onClick={() => { setCmpPick([]); setPanel("compare"); }} title={t.compare} aria-label={t.compare} className={ico}><Icon name="columns" /></button>}
            {chat && chat.messages.length > 0 && <button type="button" onClick={() => exportMd()} title={t.export} aria-label={t.export} className={ico}><Icon name="download" /></button>}
            {chat && chat.messages.length > 0 && <button type="button" onClick={() => setPanel("stats")} title={t.stats} aria-label={t.stats} className={ico}><Icon name="chart" /></button>}
            <button type="button" onClick={() => setPanel("settings")} title={t.settings} aria-label={t.settings} className={ico}><Icon name="sliders" /></button>
          </span>
        </div>
        {chat && chat.messages.length > 6 && (
          <label className="relative mx-3 mt-2 block"><Icon name="search" size={14} className="absolute top-1/2 left-3 -translate-y-1/2 opacity-45" /><input value={inq} onChange={(e) => setInq(e.target.value)} placeholder={t.findIn} className={`${field} h-8 rounded-full pl-8 text-xs`} /></label>
        )}

        <div className="flex-1 space-y-4 overflow-y-auto p-3 sm:p-4" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void addPhotos(e.dataTransfer.files); }}>
          {!chat?.messages.length && (
            <div className="mx-auto max-w-xl py-6 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#B08D57,#6B4E7A)] text-white"><Icon name="sparkles" size={26} /></span>
              <p className="mt-3 font-display text-2xl">Venus AI Chat</p>
              <p className="mt-1 text-sm opacity-65">{t.empty}</p>
              <div className="mt-4 grid gap-2 text-left sm:grid-cols-2">
                {t.sugg.map((s) => <button key={s} type="button" onClick={() => void send(s)} className="rounded-xl border border-black/10 px-3 py-2.5 text-xs leading-snug transition hover:border-[#B08D57] dark:border-white/15">{s}</button>)}
              </div>
            </div>
          )}
          {visible.map(({ m, i }) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`min-w-0 ${m.cmp ? "w-full" : "max-w-[92%]"}`}>
                <div className={`rounded-2xl px-4 py-3 ${m.role === "user" ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-[#111014]" : "bg-black/[0.04] dark:bg-white/[0.06]"}`}>
                  {m.images?.length ? <div className="mb-2 flex flex-wrap gap-2">{m.images.map((s, j) => <img key={j} src={s} alt="" className="h-20 w-20 rounded-lg object-cover" />)}</div> : m.nimg ? <p className="mb-1 flex items-center gap-1 text-[11px] opacity-70"><Icon name="image" size={13} />× {m.nimg}</p> : null}
                  {m.img ? (m.img.url ? <a href={m.img.url} target="_blank" rel="noreferrer"><img src={m.img.url} alt="" className="max-h-[420px] w-auto max-w-full rounded-xl" /></a> : <p className="flex items-center gap-2 text-xs opacity-70"><Icon name="lock" size={15} />{t.lockedImg}</p>)
                    : m.cmp ? (
                      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {m.cmp.map((x) => (
                          <div key={x.model} className="min-w-0 rounded-xl border border-black/10 bg-white p-3 dark:border-white/10 dark:bg-white/[0.04]">
                            <p className="mb-2 flex flex-wrap items-center gap-1.5 text-[11px]"><span className="min-w-0 truncate font-mono">{x.model}</span><BillTag model={x.model} />{x.ms > 0 && <span className="opacity-50">{(x.ms / 1000).toFixed(1)} s</span>}</p>
                            <Md text={x.text} />
                            <button type="button" onClick={() => patchMsg(i, { content: x.text, cmp: undefined, meta: { model: x.model, ms: x.ms, tin: 0, tout: 0 } })} className={`${btn} mt-2 h-8`}><Icon name="check" size={14} />{t.keep}</button>
                          </div>
                        ))}
                      </div>
                    ) : m.role === "user" ? <p className="whitespace-pre-wrap break-words">{m.content}</p> : <Md text={m.content} />}
                </div>
                {m.meta && <p className="mt-1 flex flex-wrap items-center gap-x-2 px-1 text-[10px] opacity-50"><span>{m.meta.mode === "pure" ? t.pure : m.meta.mode === "venus" ? t.venus : ""}</span><span className="font-mono">{m.meta.model}</span><span>{(m.meta.ms / 1000).toFixed(1)} s</span>{m.meta.tin + m.meta.tout > 0 && <span>{m.meta.tin + m.meta.tout} {t.tokens}</span>}<span>{new Date(m.at).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}</span></p>}
                {!m.cmp && (
                  <div className={`mt-0.5 flex flex-wrap items-center gap-0.5 ${m.role === "user" ? "justify-end" : ""}`}>
                    {(m.content || m.img) && <button type="button" title={t.copy} aria-label={t.copy} onClick={() => { void navigator.clipboard?.writeText(m.content || m.img?.url || ""); note(`c${i}`); }} className={`${ico} h-7 w-7`}><Icon name={flash === `c${i}` ? "check" : "copy"} size={14} /></button>}
                    {m.role === "user" && m.content && <button type="button" title={t.edit} aria-label={t.edit} onClick={() => { setText(m.content); if (chat) put({ ...chat, messages: chat.messages.slice(0, i) }); }} className={`${ico} h-7 w-7`}><Icon name="edit" size={14} /></button>}
                    {m.role === "user" && m.content.length > 8 && <button type="button" title={t.savePrompt} aria-label={t.savePrompt} onClick={async () => { await promptQuick({ prompt: m.content, kind: "chat", model, params: { mode }, source: "chat" }).catch(() => null); note(`s${i}`); }} className={`${ico} h-7 w-7`}><Icon name={flash === `s${i}` ? "check" : "file"} size={14} /></button>}
                    {m.role === "assistant" && m.content && (
                      <>
                        <button type="button" title={t.redo} aria-label={t.redo} onClick={() => redo(i)} disabled={!!busy} className={`${ico} h-7 w-7`}><Icon name="refresh" size={14} /></button>
                        <button type="button" title={t.redoWith} aria-label={t.redoWith} onClick={() => { setRedoAt(i); setPanel("redo"); }} disabled={!!busy} className={`${ico} h-7 w-7`}><Icon name="cpu" size={14} /></button>
                        <button type="button" title={t.listen} aria-label={t.listen} onClick={() => listen(m.content)} className={`${ico} h-7 w-7`}><Icon name="volume" size={14} /></button>
                        <button type="button" title={t.star} aria-label={t.star} onClick={() => patchMsg(i, { star: !m.star })} className={`${ico} h-7 w-7 ${m.star ? "text-[#B08D57] dark:text-[#E8D4A8]" : ""}`}><Icon name="star" size={14} /></button>
                        <button type="button" title={t.good} aria-label={t.good} onClick={() => patchMsg(i, { vote: m.vote === 1 ? undefined : 1 })} className={`${ico} h-7 w-7 ${m.vote === 1 ? "text-emerald-600" : ""}`}><Icon name="up" size={14} /></button>
                        <button type="button" title={t.bad} aria-label={t.bad} onClick={() => patchMsg(i, { vote: m.vote === -1 ? undefined : -1 })} className={`${ico} h-7 w-7 ${m.vote === -1 ? "text-red-600" : ""}`}><Icon name="up" size={14} flip /></button>
                        <span className="relative">
                          <button type="button" title={t.more} aria-label={t.more} onClick={() => setMenu(menu === i ? -1 : i)} className={`${ico} h-7 w-7`}><Icon name="more" size={15} /></button>
                          {menu === i && (
                            <span className="absolute bottom-8 left-0 z-20 flex w-56 flex-col rounded-xl border border-black/10 bg-white p-1 text-xs shadow-xl dark:border-white/15 dark:bg-[#231a2b]" onClick={() => setMenu(-1)}>
                              {([["shorter", "text"], ["longer", "text"], ["simpler", "text"]] as const).map(([k, ic]) => <button key={k} type="button" onClick={() => follow(t.rw[k])} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10"><Icon name={ic} size={14} />{t[k]}</button>)}
                              {(["pl", "en", "it"] as const).filter((x) => x !== L).map((x) => <button key={x} type="button" onClick={() => follow(`${t.rw.translate} ${{ pl: "Polish", en: "English", it: "Italian" }[x]}.`)} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10"><Icon name="globe" size={14} />{t.translate} → {x.toUpperCase()}</button>)}
                              <button type="button" onClick={() => fork(i)} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10"><Icon name="fork" size={14} />{t.fork}</button>
                              <button type="button" onClick={() => void makeImage(m.content.slice(0, 600))} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10"><Icon name="image" size={14} />{t.toImage}</button>
                              {onMakeImage && <button type="button" onClick={() => onMakeImage(m.content.slice(0, 600))} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10"><Icon name="layers" size={14} />{t.toImage} → Studio</button>}
                              <button type="button" onClick={() => chat && put({ ...chat, messages: chat.messages.filter((_, j) => j !== i) })} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-red-600 hover:bg-black/5 dark:hover:bg-white/10"><Icon name="trash" size={14} />{t.remove}</button>
                            </span>
                          )}
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && <Waiting key={since} label={busy === "image" ? t.imgBusy : `${t.thinking}${model ? ` · ${model.slice(model.indexOf(":") + 1)}` : ""}`} stop={t.stop} onStop={() => { run.current++; setBusy(""); }} />}
          {err && <p className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/[0.06] p-3 text-sm break-words text-red-700 dark:text-red-300"><Icon name="info" size={16} className="mt-0.5" />{err}</p>}
          <div ref={end} />
        </div>

        {/* ——— writing ——— */}
        <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="relative space-y-2 border-t border-black/10 p-3 dark:border-white/10">
          {cmds.length > 0 && (
            <ul className="absolute right-3 bottom-full left-3 z-10 mb-1 max-h-64 overflow-y-auto rounded-xl border border-black/10 bg-white p-1 text-sm shadow-xl dark:border-white/15 dark:bg-[#231a2b]">
              {cmds.map((c) => <li key={c.k}><button type="button" onClick={() => (c.p || c.k === "img" ? setText(`/${c.k} `) : void send(`/${c.k}`))} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left hover:bg-black/5 dark:hover:bg-white/10"><span className="font-mono text-xs text-[#8a6a35] dark:text-[#E8D4A8]">/{c.k}</span><span className="min-w-0 truncate text-xs opacity-70">{c.d[L]}</span></button></li>)}
            </ul>
          )}
          {photos.length > 0 && <div className="flex flex-wrap gap-2">{photos.map((s, i) => <span key={i} className="relative"><img src={s} alt="" className="h-16 w-16 rounded-lg object-cover" /><button type="button" onClick={() => setPhotos((x) => x.filter((_, j) => j !== i))} aria-label="×" className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black text-white"><Icon name="x" size={12} /></button></span>)}</div>}
          {imgMode && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#B08D57]/10 p-2 text-xs">
              <Icon name="image" size={15} className="text-[#B08D57]" /><span>{t.imgModel}</span>
              <select value={prefs.imgModel} onChange={(e) => savePrefs({ imgModel: e.target.value })} className="h-8 max-w-[220px] min-w-0 rounded-full border border-black/15 bg-transparent px-2 dark:border-white/20">
                <option value="">{t.auto}</option>
                {groupModels(imgModels, locale, { image: true }).map(([k, label, list]) => <optgroup key={k} label={label}>{list.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</optgroup>)}
              </select>
              <PrivateToggle className="h-8" />
            </div>
          )}
          <PrivateNote />
          <textarea
            value={text} onChange={(e) => setText(e.target.value)} rows={Math.min(8, Math.max(2, text.split("\n").length))}
            onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); void addPhotos(e.clipboardData.files); } }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && prefs.enter) { e.preventDefault(); void send(); } }}
            placeholder={imgMode ? t.imgPh : t.ph} className={`${field} resize-none rounded-2xl`} style={{ fontSize: prefs.font }}
          />
          <div className="flex flex-wrap items-center gap-1">
            <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { void addPhotos(e.target.files); e.target.value = ""; }} />
            <TakePhoto icon cls={ico} onFiles={(f) => void addPhotos(f)} />
            <button type="button" onClick={() => file.current?.click()} title={t.attach} aria-label={t.attach} className={ico}><Icon name="clip" /></button>
            <button type="button" onClick={() => void fromLib()} title={t.lib} aria-label={t.lib} className={ico}><Icon name="images" /></button>
            <button type="button" onClick={async () => { const p = await pickPrompt(); if (p) setText((x) => (x ? `${x}\n${p.prompt}` : p.prompt)); }} title={t.prompts} aria-label={t.prompts} className={ico}><Icon name="file" /></button>
            <button type="button" onClick={dictate} title={t.mic} aria-label={t.mic} className={`${ico} ${rec ? "bg-red-500/15 text-red-600" : ""}`}><Icon name="mic" /></button>
            <button type="button" onClick={() => setImgMode(!imgMode)} title={t.image} aria-label={t.image} className={`${ico} ${imgMode ? "bg-[#B08D57]/20 text-[#8a6a35] dark:text-[#E8D4A8]" : ""}`}><Icon name="image" /></button>
            <button type="button" onClick={() => void improve()} disabled={!!busy || text.trim().length < 8} title={t.improve} aria-label={t.improve} className={ico}><Icon name="sparkles" /></button>
            <button type="button" onClick={() => setText("/")} title={t.cmds} aria-label={t.cmds} className={ico}><Icon name="terminal" /></button>
            <button type="button" onClick={() => patchSet({ free: !set.free })} title={`${t.free}: ${t.freeH}`} className={`${btn} h-8 ${set.free ? "border-[#8a2b4b] bg-[#8a2b4b]/10 text-[#8a2b4b] dark:text-[#f0b6c8]" : ""}`}><Icon name={set.free ? "unlock" : "shield"} size={14} />{t.free}</button>
            <button type="submit" disabled={!!busy || (!text.trim() && !photos.length)} className="ml-auto inline-flex h-10 items-center gap-2 rounded-full bg-[#B08D57] px-5 text-sm font-medium text-white disabled:opacity-40"><Icon name={imgMode ? "image" : "send"} size={16} />{imgMode ? t.make : t.send}</button>
          </div>
        </form>
      </section>

      {/* ——— panels ——— */}
      {panel === "model" && <ModelPicker settings={ai} value={model} favs={prefs.favs} onFav={(id) => savePrefs({ favs: prefs.favs.includes(id) ? prefs.favs.filter((x) => x !== id) : [...prefs.favs, id] })} onPick={(id) => { patchSet({ model: id || undefined }); setPanel(""); }} onClose={() => setPanel("")} t={t} />}
      {panel === "redo" && <ModelPicker settings={ai} value="" favs={prefs.favs} onFav={(id) => savePrefs({ favs: prefs.favs.includes(id) ? prefs.favs.filter((x) => x !== id) : [...prefs.favs, id] })} onPick={(id) => { setPanel(""); redo(redoAt, id || undefined); }} onClose={() => setPanel("")} t={t} />}
      {panel === "compare" && (
        <>
          <ModelPicker multi chosen={cmpPick} settings={ai} value="" favs={prefs.favs} onFav={() => {}} onPick={(id) => setCmpPick((x) => (x.includes(id) ? x.filter((y) => y !== id) : x.length < 3 ? [...x, id] : x))} onClose={() => setPanel("")} t={t} />
          <div className="fixed inset-x-0 bottom-4 z-[85] flex justify-center px-4"><button type="button" disabled={cmpPick.length < 2} onClick={() => void compare()} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#B08D57] px-6 text-sm font-medium text-white shadow-xl disabled:opacity-50"><Icon name="columns" size={16} />{t.run} · {cmpPick.length}/3</button></div>
        </>
      )}
      {panel === "assistants" && (
        <Modal title={t.assistants} onClose={() => { setPanel(""); setNewA(null); }}>
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => { patchSet({ assistant: undefined }); setPanel(""); }} className={`flex items-center gap-3 rounded-xl border p-3 text-left ${!assistant ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/10"}`}><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-black/5 dark:bg-white/10"><Icon name="bot" /></span><span className="text-sm">{t.noAssistant}</span></button>
            {assistants.map((a) => (
              <div key={a.k} className={`flex min-w-0 items-center gap-1 rounded-xl border ${set.assistant === a.k ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/10"}`}>
                <button type="button" onClick={() => { patchSet({ assistant: a.k }); setPanel(""); }} className="flex min-w-0 flex-1 items-center gap-3 p-3 text-left">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#B08D57]/15 text-[#8a6a35] dark:text-[#E8D4A8]"><Icon name={a.icon} /></span>
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{a.name}</span><span className="line-clamp-2 block text-[11px] leading-snug opacity-55">{a.sys}</span></span>
                </button>
                {a.own && <button type="button" aria-label={t.del} onClick={() => savePrefs({ own: prefs.own.filter((x) => x.k !== a.k) })} className={`${ico} mr-1 h-7 w-7`}><Icon name="trash" size={14} /></button>}
              </div>
            ))}
          </div>
          {newA ? (
            <div className="mt-4 space-y-2 rounded-xl border border-black/10 p-3 dark:border-white/10">
              <input value={newA.name} maxLength={40} onChange={(e) => setNewA({ ...newA, name: e.target.value })} placeholder={t.aName} className={field} />
              <textarea rows={4} value={newA.sys} maxLength={2000} onChange={(e) => setNewA({ ...newA, sys: e.target.value })} placeholder={t.aSys} className={field} />
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setNewA(null)} className={btn}>{t.cancel}</button><button type="button" disabled={!newA.name.trim() || !newA.sys.trim()} onClick={() => { savePrefs({ own: [...prefs.own, { k: `own-${Date.now()}`, icon: "bot", name: newA.name.trim(), sys: newA.sys.trim() }] }); setNewA(null); }} className={`${btn} border-[#B08D57] bg-[#B08D57] text-white`}>{t.save}</button></div>
            </div>
          ) : <button type="button" onClick={() => setNewA({ name: "", sys: "" })} className={`${btn} mt-4`}><Icon name="plus" size={14} />{t.addA}</button>}
        </Modal>
      )}
      {panel === "settings" && (
        <Modal title={t.settings} onClose={() => setPanel("")}>
          <div className="space-y-4">
            <label className="block text-xs">{t.instr}<textarea rows={3} maxLength={3000} value={set.instructions ?? ""} onChange={(e) => patchSet({ instructions: e.target.value })} placeholder={t.instrPh} className={`${field} mt-1`} /></label>
            <div><p className="text-xs">{t.len}</p><div className="mt-1 flex flex-wrap gap-1.5">{(["short", "normal", "long"] as const).map((k) => <button key={k} type="button" onClick={() => patchSet({ len: k })} className={`${btn} ${(set.len ?? "normal") === k ? "border-[#B08D57] bg-[#B08D57]/15" : ""}`}>{t.lens[k]}</button>)}</div></div>
            <div><p className="text-xs">{t.tone}</p><div className="mt-1 flex flex-wrap gap-1.5">{TONES.map((k) => <button key={k} type="button" onClick={() => patchSet({ tone: k || undefined })} className={`${btn} ${(set.tone ?? "") === k ? "border-[#B08D57] bg-[#B08D57]/15" : ""}`}>{t.tones[k]}</button>)}</div></div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Toggle on={!!set.study} label={t.study} help={t.studyH} onChange={(v) => patchSet({ study: v })} />
              <Toggle on={!!set.deep} label={t.deep} help={t.deepH} onChange={(v) => patchSet({ deep: v })} />
              <Toggle on={!!set.free} label={t.free} help={t.freeH} onChange={(v) => patchSet({ free: v })} />
              <Toggle on={prefs.enter} label={t.enter} onChange={(v) => savePrefs({ enter: v })} />
            </div>
            <label className="block text-xs">{t.temp2} · {(set.temp ?? ai.temperature).toFixed(1)}<input type="range" min={0} max={1.5} step={0.1} value={set.temp ?? ai.temperature} onChange={(e) => patchSet({ temp: Number(e.target.value) })} className="mt-1 w-full accent-[#B08D57]" /></label>
            <label className="block text-xs">{t.font} · {prefs.font}px<input type="range" min={12} max={19} step={1} value={prefs.font} onChange={(e) => savePrefs({ font: Number(e.target.value) })} className="mt-1 w-full accent-[#B08D57]" /></label>
            <label className="block text-xs">{t.about}<textarea rows={2} maxLength={600} value={prefs.about} onChange={(e) => savePrefs({ about: e.target.value })} placeholder={t.aboutPh} className={`${field} mt-1`} /></label>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { patchSet({ instructions: undefined, len: undefined, tone: undefined, study: undefined, deep: undefined, free: undefined, temp: undefined, assistant: undefined, model: undefined, mode: undefined }); savePrefs({ font: PREFS.font, enter: true }); }} className={btn}><Icon name="refresh" size={14} />{t.reset}</button>
              {chat && chat.messages.length > 2 && <button type="button" onClick={() => { setPanel(""); follow(t.sumQ); }} className={btn}><Icon name="text" size={14} />{t.sum}</button>}
            </div>
          </div>
        </Modal>
      )}
      {panel === "stats" && (
        <Modal title={t.stats} onClose={() => setPanel("")}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {([[stats.n, t.msgs], [stats.words, t.words], [stats.tin, `${t.tokens} in`], [stats.tout, `${t.tokens} out`]] as const).map(([n, l]) => <div key={l} className="rounded-xl border border-black/10 p-3 text-center dark:border-white/10"><p className="font-display text-2xl">{n.toLocaleString(locale)}</p><p className="text-[11px] opacity-60">{l}</p></div>)}
          </div>
          {stats.models.length > 0 && <ul className="mt-3 space-y-1">{stats.models.map((m) => <li key={m} className="flex items-center gap-2 text-xs"><span className="min-w-0 truncate font-mono">{m}</span><BillTag model={m} /></li>)}</ul>}
        </Modal>
      )}
      {panel === "starred" && (
        <Modal title={t.starred} onClose={() => setPanel("")} wide>
          <ul className="space-y-3">{starred.map(({ c, m }, i) => <li key={i} className="rounded-xl border border-black/10 p-3 dark:border-white/10"><button type="button" onClick={() => { setCur(c.id); setDraft(null); setPanel(""); setDrawer(false); }} className="mb-1 text-[11px] underline opacity-60">{c.title}</button><Md text={m.content} /></li>)}</ul>
        </Modal>
      )}
    </div>
  );
}

/** The waiting line: seconds going by and a soft bar, so a slow model never looks stuck. */
function Waiting({ label, stop, onStop }: { label: string; stop: string; onStop: () => void }) {
  const [s, setS] = useState(0);
  useEffect(() => { const t0 = Date.now(); const id = window.setInterval(() => setS((Date.now() - t0) / 1000), 200); return () => window.clearInterval(id); }, []);
  return (
    <div className="flex max-w-md items-center gap-3 rounded-2xl bg-black/[0.04] px-4 py-3 dark:bg-white/[0.06]">
      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center"><span className="absolute inset-0 animate-spin rounded-full border-2 border-[#B08D57]/25 border-t-[#B08D57]" /><Icon name="sparkles" size={14} className="text-[#B08D57]" /></span>
      <span className="min-w-0 flex-1"><span className="block truncate text-sm">{label}…</span><span className="block font-mono text-[11px] opacity-55">{s.toFixed(1)} s</span></span>
      <button type="button" onClick={onStop} className={btn}><Icon name="stop" size={13} />{stop}</button>
    </div>
  );
}
