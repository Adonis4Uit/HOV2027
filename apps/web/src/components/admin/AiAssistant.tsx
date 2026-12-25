"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * Admin › AI, the text and image side (Edge Function `hov-ai`):
 * AiChat = Venus Assistant (agentic chat: reads live shop data through read-only tools, looks at attached photos);
 * AiStudio = quick text tools; AiImages = image studio + gallery (saved in Storage media/ai/…);
 * AiTextSettings = models of every task with live tests, house style, image look, tools; AiProvidersList = every provider,
 * which keys are set (names only) and how to add more.
 */
import { TakePhoto } from "@/components/ui/PhotoButtons";
import { useLocale } from "next-intl";
import { Icon as SIcon } from "@/components/aistudio/Icon";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { NumInput } from "@/components/ui/NumInput";
import { useRouter } from "@/i18n/navigation";
import { aiGallery, aiImage, aiModels, aiPing, aiProviders, askAi, photoData, type AiMsg, type AiProv } from "@/lib/ai-client";
import { AI_DEFAULT, AI_IMAGE_SIZES, AI_PROVIDERS, AI_TASKS, AI_TOOLS, modeOf, type AiMode, type AiSettings, type AiTask } from "@/lib/ai-settings";
import { libUpload, pickMedia, pickPrompt, promptQuick } from "@/lib/ai-library";
import { saveAi } from "@/components/aistudio/AiControl";
import { PrivateNote, PrivateSwitches } from "@/components/aistudio/Vault";
import { cn } from "@/lib/cn";
import { groupModels } from "@/lib/ai-bill";
import { useToast } from "./Toaster";
import { HX, ModelPicker } from "./GenPolicyEditor";
import { btnGhost, btnPrimary, Card, inputClass, labelClass, textareaClass } from "./ui";

type Lang = "en" | "it" | "pl";
const T = {
  en: {
    hello: "Hi, I'm Venus Assistant. Ask me about orders, pieces, members, readings, the HOV APP or the AI: I read the live data (I can't change anything). Attach photos and I'll look at them. I also write, translate and plan.",
    ph: "Ask, or ask for a text… (Enter sends, Shift+Enter new line, paste a photo)", send: "Send", newChat: "New chat", thinking: "Thinking and reading the data…", used: "Data read", auto: "Automatic (saved order)", copy: "Copy", copied: "Copied", err: "No answer", tried: "Tried", history: "Chats", search: "Search chats", attach: "Photo", remove: "Remove", regen: "Answer again", exportMd: "Export", clearAll: "Delete all chats", clearAsk: "Delete every chat kept in this browser?", stop: "Stop", tokens: "tokens", toImage: "Make an image of this", lib: "Library", savePrompt: "Save as prompt", savedP: "Saved in the prompts", prompts: "Prompts", venus: "Venus + AI", pure: "Pure AI", modeHelp: "Venus + AI knows House of Venus and reads the shop; Pure AI is a plain AI, not linked to House of Venus.",
    sugg: ["How did the last 30 days go?", "Which orders are still pending?", "The shop in numbers", "Latest pieces added", "How many people use the HOV APP?", "How much did the AI cost this week?", "Write an Instagram post for a 70s silk blouse", "Who was Elsa Schiaparelli? (Wikipedia)", "Plan a Venus-in-Libra week of posts"],
    studio: { lead: "Quick text tools with the models of each task. Attach a photo to describe it.", tasks: { write: "Write", translate: "Translate", summary: "Summarise", agent: "Ask the assistant" }, input: "Text or request", go: "Go", out: "Result", useIt: "Use as new input", presets: [["write", "Description of a vintage piece: 70s silk blouse, ivory, size M, perfect condition. 60 words, elegant, mention the Venus sign that fits it."], ["write", "Newsletter: the new pieces of the week, warm tone, 120 words, with a call to visit the shop."], ["write", "Instagram caption for a 1980s wool coat in camel, with 5 hashtags."], ["write", "Polite reply to a customer whose parcel is late: apologise, give the tracking, offer help."], ["write", "SEO title (max 60 characters) and meta description (max 155) for the page of a 90s slip dress."], ["write", "Five names for a capsule collection of autumn pieces, with one line each."], ["summary", "Paste a long text here to summarise it in 5 points."], ["translate", "Paste a text to translate into Polish, English or Italian."]] },
    img: { title: "Image studio", lead: "Creates editorial images, moods, backgrounds, emblems. Saved in the media library (media/ai). Product photos stay real photos: don't use AI for the pieces themselves.", prompt: "Describe the image", promptPh: "e.g. a vintage boutique window in Warsaw at dusk, warm light, silk dresses, film photo", size: "Format", model: "Model", go: "Create", busy: "Creating… (up to a minute)", gallery: "Created images", copyUrl: "Copy link", open: "Open", reload: "Reload", styles: [["Editorial", "editorial fashion photograph, soft natural light, 35mm film grain, muted vintage palette"], ["Flat-lay", "flat lay on linen, top view, soft shadows, minimal, warm neutral tones"], ["Tarot", "art nouveau tarot card illustration, gold line work, deep plum and ivory, ornamental border"], ["Emblem", "minimal gold emblem on dark plum background, centered, elegant, vector style"], ["Moodboard", "collage moodboard of fabrics, photos and colour swatches, editorial layout"], ["Night sky", "starry night sky over an old European city, dreamy, deep blue and gold"]], improve: "Improve the prompt", empty: "No images yet." },
    set: { title: "Models for each task", help: "Written provider:model. The first is tried, then the next if it fails (max 6). “Test” sends a short question and shows the time.", tasks: { agent: "Assistant (agentic chat)", write: "Writing", translate: "Translations", summary: "Summaries", vision: "Photos (models that see images)", uncensored: "Uncensored (18+, private use only)", image: "Image creation" }, persona: "House style (added to every brief)", personaPh: "e.g. We use 'you' informally; no emoji; we call pieces 'treasures'; Polish as first language.", temperature: "Creativity (0 = precise, 1.5 = free)", maxTokens: "Longest answer (tokens)", timeout: "Seconds per model", imageSize: "Image format", imageStyle: "House look of the images (added to every image prompt)", imageStylePh: "e.g. warm film colours, plum and gold accents, no text in the image", tools: "What the assistant may read", toolNames: { stats: "Statistics (orders, revenue, members)", orders: "Orders", products: "Pieces of the shop", catalog: "The shop in numbers", members: "Members", readings: "Astrology readings", app: "HOV APP (members, credits, purchases)", ai: "Use and cost of the AI", wiki: "Wikipedia (history, designers, fabrics)" }, on: "Text AI switched on", add: "Add", remove: "Remove", up: "Up", test: "Test", testAll: "Test all", catalogue: "Load the models of", onlyFree: "free only", onlyVision: "sees images", save: "Save", reset: "Default settings", resetAsk: "Put back the default AI settings?", saved: "Saved" },
    prov: { title: "Providers and keys", help: "Free without a key: OVHcloud, Pollinations, Kilo and LLM7 (lower limits). For the others create a key on their site and add it in Supabase › Edge Functions › Secrets with the name shown. More keys for the same provider: same name + _ + anything (e.g. GEMINI_API_KEY_ADO2): when one runs out the next is used.", ready: "ready", missing: "add the key", nokey: "no key needed", sub: "subscription", free: "free plan", paid: "paid", trial: "trial", keys: "Keys found", images: "images", secrets: "Open Supabase secrets", more: "Other free options worth adding" },
  },
  it: {
    hello: "Ciao, sono Venus Assistant. Chiedimi di ordini, capi, iscritti, letture, HOV APP o IA: leggo i dati dal vivo (non posso cambiare niente). Allega delle foto e le guardo. Scrivo, traduco e pianifico.",
    ph: "Chiedi o fatti scrivere un testo… (Invio manda, Maiusc+Invio a capo, incolla una foto)", send: "Invia", newChat: "Nuova chat", thinking: "Penso e leggo i dati…", used: "Dati letti", auto: "Automatico (ordine salvato)", copy: "Copia", copied: "Copiato", err: "Nessuna risposta", tried: "Provati", history: "Chat", search: "Cerca nelle chat", attach: "Foto", remove: "Togli", regen: "Rispondi di nuovo", exportMd: "Esporta", clearAll: "Cancella tutte le chat", clearAsk: "Cancellare tutte le chat salvate in questo browser?", stop: "Ferma", tokens: "token", toImage: "Crea un'immagine da qui", lib: "Libreria", savePrompt: "Salva come prompt", savedP: "Salvato nei prompt", prompts: "Prompt", venus: "Venus + IA", pure: "IA pura", modeHelp: "Venus + IA conosce House of Venus e legge il negozio; IA pura è un'IA semplice, scollegata da House of Venus.",
    sugg: ["Come sono andati gli ultimi 30 giorni?", "Quali ordini sono ancora in attesa?", "Il negozio in numeri", "Gli ultimi capi aggiunti", "Quante persone usano la HOV APP?", "Quanto è costata l'IA questa settimana?", "Scrivi un post Instagram per una camicetta di seta anni '70", "Chi era Elsa Schiaparelli? (Wikipedia)", "Pianifica una settimana di post per Venere in Bilancia"],
    studio: { lead: "Strumenti rapidi per i testi, con i modelli di ogni compito. Allega una foto per descriverla.", tasks: { write: "Scrivi", translate: "Traduci", summary: "Riassumi", agent: "Chiedi all'assistente" }, input: "Testo o richiesta", go: "Vai", out: "Risultato", useIt: "Usalo come nuovo testo", presets: [["write", "Descrizione di un capo vintage: camicetta di seta anni '70, avorio, taglia M, condizioni perfette. 60 parole, elegante, cita il segno di Venere adatto."], ["write", "Newsletter: i nuovi capi della settimana, tono caldo, 120 parole, con invito a visitare il negozio."], ["write", "Didascalia Instagram per un cappotto di lana anni '80 color cammello, con 5 hashtag."], ["write", "Risposta cortese a una cliente il cui pacco è in ritardo: scuse, tracking, offerta di aiuto."], ["write", "Titolo SEO (max 60 caratteri) e meta description (max 155) per la pagina di una sottoveste anni '90."], ["write", "Cinque nomi per una capsule collection autunnale, con una riga ciascuno."], ["summary", "Incolla qui un testo lungo per riassumerlo in 5 punti."], ["translate", "Incolla un testo da tradurre in polacco, inglese o italiano."]] },
    img: { title: "Studio immagini", lead: "Crea immagini editoriali, atmosfere, sfondi, emblemi. Vengono salvate nella libreria media (media/ai). Le foto dei capi restano foto vere: non usare l'IA per i capi stessi.", prompt: "Descrivi l'immagine", promptPh: "es. vetrina di una boutique vintage a Varsavia al tramonto, luce calda, abiti di seta, foto su pellicola", size: "Formato", model: "Modello", go: "Crea", busy: "Sto creando… (fino a un minuto)", gallery: "Immagini create", copyUrl: "Copia link", open: "Apri", reload: "Aggiorna", styles: [["Editoriale", "editorial fashion photograph, soft natural light, 35mm film grain, muted vintage palette"], ["Flat-lay", "flat lay on linen, top view, soft shadows, minimal, warm neutral tones"], ["Tarocco", "art nouveau tarot card illustration, gold line work, deep plum and ivory, ornamental border"], ["Emblema", "minimal gold emblem on dark plum background, centered, elegant, vector style"], ["Moodboard", "collage moodboard of fabrics, photos and colour swatches, editorial layout"], ["Cielo notturno", "starry night sky over an old European city, dreamy, deep blue and gold"]], improve: "Migliora la descrizione", empty: "Ancora nessuna immagine." },
    set: { title: "Modelli per ogni compito", help: "Scritti fornitore:modello. Si prova il primo, poi il successivo se fallisce (massimo 6). «Prova» manda una domanda breve e mostra il tempo.", tasks: { agent: "Assistente (chat agentica)", write: "Scrittura", translate: "Traduzioni", summary: "Riassunti", vision: "Foto (modelli che vedono le immagini)", uncensored: "Senza filtri (18+, solo uso privato)", image: "Creazione di immagini" }, persona: "Stile di House of Venus (aggiunto a ogni richiesta)", personaPh: "es. Diamo del tu; niente emoji; chiamiamo i capi 'tesori'; il polacco è la prima lingua.", temperature: "Creatività (0 = preciso, 1,5 = libero)", maxTokens: "Risposta più lunga (token)", timeout: "Secondi per modello", imageSize: "Formato delle immagini", imageStyle: "Look di House of Venus per le immagini (aggiunto a ogni richiesta)", imageStylePh: "es. colori caldi da pellicola, tocchi prugna e oro, nessuna scritta nell'immagine", tools: "Cosa può leggere l'assistente", toolNames: { stats: "Statistiche (ordini, incassi, iscritti)", orders: "Ordini", products: "Capi del negozio", catalog: "Il negozio in numeri", members: "Iscritti", readings: "Letture astrologiche", app: "HOV APP (iscritti, crediti, acquisti)", ai: "Uso e costo dell'IA", wiki: "Wikipedia (storia, stilisti, tessuti)" }, on: "IA per i testi accesa", add: "Aggiungi", remove: "Togli", up: "Su", test: "Prova", testAll: "Prova tutti", catalogue: "Carica i modelli di", onlyFree: "solo gratis", onlyVision: "vede le immagini", save: "Salva", reset: "Impostazioni predefinite", resetAsk: "Rimettere le impostazioni predefinite dell'IA?", saved: "Salvato" },
    prov: { title: "Fornitori e chiavi", help: "Gratis senza chiave: OVHcloud, Pollinations, Kilo e LLM7 (con limiti più bassi). Per gli altri crea una chiave sul loro sito e aggiungila in Supabase › Edge Functions › Secrets con il nome indicato. Più chiavi per lo stesso fornitore: stesso nome + _ + qualcosa (es. GEMINI_API_KEY_ADO2): quando una finisce si usa la successiva.", ready: "pronto", missing: "aggiungi la chiave", nokey: "senza chiave", sub: "abbonamento", free: "piano gratuito", paid: "a pagamento", trial: "prova", keys: "Chiavi trovate", images: "immagini", secrets: "Apri i secret di Supabase", more: "Altre opzioni gratuite da aggiungere" },
  },
  pl: {
    hello: "Cześć, jestem Venus Assistant. Pytaj o zamówienia, rzeczy, użytkowników, odczyty, HOV APP lub AI: czytam dane na żywo (nic nie mogę zmienić). Załącz zdjęcia, a je obejrzę. Piszę, tłumaczę i planuję.",
    ph: "Zapytaj lub poproś o tekst… (Enter wysyła, Shift+Enter nowa linia, wklej zdjęcie)", send: "Wyślij", newChat: "Nowy czat", thinking: "Myślę i czytam dane…", used: "Odczytane dane", auto: "Automatycznie (zapisana kolejność)", copy: "Kopiuj", copied: "Skopiowano", err: "Brak odpowiedzi", tried: "Próbowane", history: "Czaty", search: "Szukaj w czatach", attach: "Zdjęcie", remove: "Usuń", regen: "Odpowiedz ponownie", exportMd: "Eksportuj", clearAll: "Usuń wszystkie czaty", clearAsk: "Usunąć wszystkie czaty zapisane w tej przeglądarce?", stop: "Zatrzymaj", tokens: "tokenów", toImage: "Zrób z tego obraz", lib: "Biblioteka", savePrompt: "Zapisz jako opis", savedP: "Zapisano w opisach", prompts: "Opisy", venus: "Venus + AI", pure: "Czyste AI", modeHelp: "Venus + AI zna House of Venus i czyta sklep; czyste AI to zwykłe AI, niepowiązane z House of Venus.",
    sugg: ["Jak poszło ostatnie 30 dni?", "Które zamówienia jeszcze czekają?", "Sklep w liczbach", "Ostatnio dodane rzeczy", "Ile osób korzysta z HOV APP?", "Ile kosztowało AI w tym tygodniu?", "Napisz post na Instagram o jedwabnej bluzce z lat 70.", "Kim była Elsa Schiaparelli? (Wikipedia)", "Zaplanuj tydzień postów na Wenus w Wadze"],
    studio: { lead: "Szybkie narzędzia do tekstów, z modelami każdego zadania. Załącz zdjęcie, aby je opisać.", tasks: { write: "Pisz", translate: "Tłumacz", summary: "Streść", agent: "Zapytaj asystenta" }, input: "Tekst lub prośba", go: "Start", out: "Wynik", useIt: "Użyj jako nowego tekstu", presets: [["write", "Opis rzeczy vintage: jedwabna bluzka z lat 70., kość słoniowa, rozmiar M, idealny stan. 60 słów, elegancko, wspomnij pasujący znak Wenus."], ["write", "Newsletter: nowe rzeczy tygodnia, ciepły ton, 120 słów, z zaproszeniem do sklepu."], ["write", "Podpis na Instagram do wełnianego płaszcza z lat 80. w kolorze camel, z 5 hashtagami."], ["write", "Uprzejma odpowiedź klientce, której paczka się spóźnia: przeprosiny, numer śledzenia, oferta pomocy."], ["write", "Tytuł SEO (maks. 60 znaków) i meta opis (maks. 155) dla strony halki z lat 90."], ["write", "Pięć nazw dla jesiennej kolekcji kapsułowej, po jednym zdaniu."], ["summary", "Wklej tu długi tekst, aby streścić go w 5 punktach."], ["translate", "Wklej tekst do przetłumaczenia na polski, angielski lub włoski."]] },
    img: { title: "Studio obrazów", lead: "Tworzy obrazy redakcyjne, nastroje, tła, emblematy. Zapisywane w bibliotece mediów (media/ai). Zdjęcia rzeczy pozostają prawdziwymi zdjęciami: nie używaj AI do samych rzeczy.", prompt: "Opisz obraz", promptPh: "np. witryna butiku vintage w Warszawie o zmierzchu, ciepłe światło, jedwabne suknie, zdjęcie na kliszy", size: "Format", model: "Model", go: "Utwórz", busy: "Tworzę… (do minuty)", gallery: "Utworzone obrazy", copyUrl: "Kopiuj link", open: "Otwórz", reload: "Odśwież", styles: [["Redakcyjny", "editorial fashion photograph, soft natural light, 35mm film grain, muted vintage palette"], ["Flat-lay", "flat lay on linen, top view, soft shadows, minimal, warm neutral tones"], ["Tarot", "art nouveau tarot card illustration, gold line work, deep plum and ivory, ornamental border"], ["Emblemat", "minimal gold emblem on dark plum background, centered, elegant, vector style"], ["Moodboard", "collage moodboard of fabrics, photos and colour swatches, editorial layout"], ["Nocne niebo", "starry night sky over an old European city, dreamy, deep blue and gold"]], improve: "Popraw opis", empty: "Jeszcze brak obrazów." },
    set: { title: "Modele dla każdego zadania", help: "Zapisywane dostawca:model. Najpierw pierwszy, potem następny, jeśli zawiedzie (maks. 6). „Test” wysyła krótkie pytanie i pokazuje czas.", tasks: { agent: "Asystent (czat agentowy)", write: "Pisanie", translate: "Tłumaczenia", summary: "Streszczenia", vision: "Zdjęcia (modele, które widzą obrazy)", uncensored: "Bez cenzury (18+, tylko do użytku prywatnego)", image: "Tworzenie obrazów" }, persona: "Styl House of Venus (dodawany do każdego zapytania)", personaPh: "np. Mówimy na ty; bez emoji; rzeczy nazywamy 'skarbami'; polski jest pierwszym językiem.", temperature: "Kreatywność (0 = dokładnie, 1,5 = swobodnie)", maxTokens: "Najdłuższa odpowiedź (tokeny)", timeout: "Sekund na model", imageSize: "Format obrazów", imageStyle: "Styl House of Venus dla obrazów (dodawany do każdego opisu)", imageStylePh: "np. ciepłe kolory kliszy, akcenty śliwki i złota, bez napisów na obrazie", tools: "Co asystent może czytać", toolNames: { stats: "Statystyki (zamówienia, przychód, użytkownicy)", orders: "Zamówienia", products: "Rzeczy sklepu", catalog: "Sklep w liczbach", members: "Użytkownicy", readings: "Odczyty astrologiczne", app: "HOV APP (użytkownicy, kredyty, zakupy)", ai: "Użycie i koszt AI", wiki: "Wikipedia (historia, projektanci, tkaniny)" }, on: "AI do tekstów włączone", add: "Dodaj", remove: "Usuń", up: "W górę", test: "Test", testAll: "Testuj wszystkie", catalogue: "Wczytaj modele", onlyFree: "tylko darmowe", onlyVision: "widzi obrazy", save: "Zapisz", reset: "Ustawienia domyślne", resetAsk: "Przywrócić domyślne ustawienia AI?", saved: "Zapisano" },
    prov: { title: "Dostawcy i klucze", help: "Za darmo bez klucza: OVHcloud, Pollinations, Kilo i LLM7 (niższe limity). Dla pozostałych utwórz klucz na ich stronie i dodaj go w Supabase › Edge Functions › Secrets pod podaną nazwą. Więcej kluczy dla tego samego dostawcy: ta sama nazwa + _ + cokolwiek (np. GEMINI_API_KEY_ADO2): gdy jeden się wyczerpie, używany jest następny.", ready: "gotowy", missing: "dodaj klucz", nokey: "bez klucza", sub: "abonament", free: "plan darmowy", paid: "płatny", trial: "próbny", keys: "Znalezione klucze", images: "obrazy", secrets: "Otwórz sekrety Supabase", more: "Inne darmowe opcje do dodania" },
  },
};
const useT = () => {
  const l = useLocale();
  return { t: T[(l in T ? l : "en") as Lang], locale: l };
};

const SECRETS_URL = "https://supabase.com/dashboard/project/kwtphyuywrnlxulanqsd/functions/secrets";

/** Light markdown: headings, lists, tables, **bold**, *italic*, `code`, links; everything escaped first. */
export function Md({ text }: { text: string }) {
  const html = useMemo(() => {
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const inline = (s: string) =>
      esc(s)
        .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
        .replace(/(^|[\s(])\*(?!\s)(.+?)\*(?=[\s).,;:!?]|$)/g, "$1<i>$2</i>")
        .replace(/`([^`]+)`/g, "<code class='rounded bg-black/5 px-1 dark:bg-white/10'>$1</code>")
        .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, "<a class='underline' target='_blank' rel='noreferrer' href='$2'>$1</a>");
    const out: string[] = [];
    let list: string[] = [];
    let table: string[][] = [];
    const flushList = () => {
      if (list.length) out.push(`<ul class="my-2 list-disc space-y-1 ps-5">${list.map((x) => `<li>${inline(x)}</li>`).join("")}</ul>`);
      list = [];
    };
    const flushTable = () => {
      if (table.length) {
        const [head, ...rows] = table;
        out.push(`<div class="my-2 overflow-x-auto"><table class="w-full text-left text-[13px]"><thead><tr>${head!.map((c) => `<th class="border-b border-black/10 px-2 py-1 font-medium dark:border-white/15">${inline(c)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td class="border-b border-black/5 px-2 py-1 dark:border-white/10">${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
      }
      table = [];
    };
    text.split("\n").forEach((l) => {
      if (/^\s*\|.*\|\s*$/.test(l)) {
        flushList();
        if (/^\s*\|[\s:|-]+\|\s*$/.test(l)) return;
        table.push(l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
        return;
      }
      flushTable();
      const m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
      if (m) return void list.push(m[1]!);
      flushList();
      const h = l.match(/^#{1,4}\s+(.*)$/);
      if (h) return void out.push(`<p class="mt-3 font-medium">${inline(h[1]!)}</p>`);
      if (l.trim()) out.push(`<p class="my-1.5">${inline(l)}</p>`);
    });
    flushList();
    flushTable();
    return out.join("");
  }, [text]);
  return <div className="text-sm leading-relaxed break-words" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Small photo picker: data URLs from paste, file choice or drop. */
function usePhotos(max = 4, source = "chat") {
  const [list, setList] = useState<string[]>([]);
  const add = async (files: FileList | File[] | null) => {
    if (!files) return;
    const out: string[] = [];
    for (const f of Array.from(files).slice(0, max)) if (f.type.startsWith("image/")) { const d = await photoData(f, 1100); if (d) { out.push(d); void libUpload(d, { source, name: f.name }); } }
    setList((x) => [...x, ...out].slice(0, max));
  };
  /** Photos chosen in the library (already saved). */
  const fromLib = async () => {
    const l = await pickMedia({ max, source });
    const out: string[] = [];
    for (const x of l) { const d = await photoData(x.url, 1100); if (d) out.push(d); }
    setList((x) => [...x, ...out].slice(0, max));
  };
  return { list, setList, add, fromLib, clear: () => setList([]) };
}

function Thumbs({ list, onRemove }: { list: string[]; onRemove?: (i: number) => void }) {
  if (!list.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {list.map((src, i) => (
        <span key={i} className="relative">
          <img src={src} alt="" className="h-16 w-16 rounded-md object-cover" />
          {onRemove && <button type="button" onClick={() => onRemove(i)} aria-label="×" className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black text-[11px] text-white">×</button>}
        </span>
      ))}
    </div>
  );
}

type Msg = AiMsg & { meta?: string; steps?: string[] };
type Chat = { id: string; title: string; msgs: Msg[]; at: number };
const KEY = "hov.admin.ai.chats";

export function AiChat({ settings, onMakeImage, seed }: { settings: AiSettings; onMakeImage?: (prompt: string) => void; seed?: string }) {
  const { t, locale } = useT();
  const [chats, setChats] = useState<Chat[]>([]);
  const [cur, setCur] = useState<string>("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [model, setModel] = useState("");
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [copied, setCopied] = useState(-1);
  const photos = usePhotos(4, "chat");
  const file = useRef<HTMLInputElement>(null);
  const run = useRef(0);
  const brain = settings.brain;
  const [mode, setMode] = useState<AiMode>(modeOf(brain, "chat"));
  const [savedI, setSavedI] = useState(-1);
  useEffect(() => { if (seed) setText(seed); }, [seed]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      const c = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Chat[];
      setChats(c);
      setCur(c[0]?.id ?? "");
    } catch { /* */ }
  }, []);
  // Photos are not kept in the browser history (too big): only a mark that there were some.
  const persist = (c: Chat[]) => {
    setChats(c);
    try { localStorage.setItem(KEY, JSON.stringify(c.slice(0, 40).map((x) => ({ ...x, msgs: x.msgs.map(({ images, ...m }) => (images?.length ? { ...m, content: `${m.content}\n[📷 ×${images.length}]` } : m)) })))); } catch { /* */ }
  };
  const chat = chats.find((c) => c.id === cur);
  const models = useMemo(() => [...new Set([...settings.models.agent, ...settings.models.write, ...settings.models.vision])], [settings]);
  const shown = useMemo(() => (q.trim() ? chats.filter((c) => (c.title + c.msgs.map((m) => m.content).join(" ")).toLowerCase().includes(q.trim().toLowerCase())) : chats), [chats, q]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [chat?.msgs.length, busy]);

  const ask = async (base: Chat, list: Chat[]) => {
    const id = ++run.current;
    setBusy(true);
    setErr("");
    const r = await askAi("agent", base.msgs.map(({ role, content, images }) => ({ role, content, images })), locale, model || undefined, { place: "chat", mode });
    if (id !== run.current) return;
    setBusy(false);
    if (!r.ok) { const tr = "tried" in r ? r.tried : undefined; setErr(`${t.err}: ${r.error}${tr?.length ? ` · ${t.tried}: ${tr.join(" | ")}` : ""}`); return; }
    const done: Chat = { ...base, msgs: [...base.msgs, { role: "assistant", content: r.reply, meta: `${(r.mode ?? mode) === "pure" ? t.pure : t.venus} · ${r.model} · ${(r.ms / 1000).toFixed(1)} s${r.tokensIn + r.tokensOut ? ` · ${r.tokensIn + r.tokensOut} ${t.tokens}` : ""}`, steps: r.steps.map((s) => `${s.ok ? "✓" : "✗"} ${s.tool}`) }] };
    persist([done, ...list.filter((x) => x.id !== done.id)]);
  };

  const send = async (qq = text) => {
    const msg = qq.trim();
    if ((!msg && !photos.list.length) || busy) return;
    setText("");
    const c = chat ?? { id: String(Date.now()), title: (msg || "📷").slice(0, 50), msgs: [], at: Date.now() };
    const next: Chat = { ...c, msgs: [...c.msgs, { role: "user", content: msg, images: photos.list.length ? photos.list : undefined }], at: Date.now() };
    photos.clear();
    const list = [next, ...chats.filter((x) => x.id !== next.id)];
    persist(list);
    setCur(next.id);
    await ask(next, list);
  };
  const regen = () => {
    if (!chat || busy) return;
    const i = chat.msgs.map((m) => m.role).lastIndexOf("user");
    if (i < 0) return;
    const base = { ...chat, msgs: chat.msgs.slice(0, i + 1) };
    const list = [base, ...chats.filter((x) => x.id !== base.id)];
    persist(list);
    void ask(base, list);
  };
  const exportMd = () => {
    if (!chat) return;
    const md = `# ${chat.title}\n\n${chat.msgs.map((m) => `**${m.role === "user" ? "Me" : "Venus Assistant"}**${m.meta ? ` _(${m.meta})_` : ""}\n\n${m.content}`).join("\n\n---\n\n")}\n`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    a.download = `venus-assistant-${new Date(chat.at).toISOString().slice(0, 10)}.md`;
    a.click();
  };
  const copy = (s: string, i: number) => { void navigator.clipboard?.writeText(s); setCopied(i); setTimeout(() => setCopied(-1), 1500); };

  return (
    <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
      <aside className="min-w-0 space-y-2">
        <button type="button" onClick={() => { setCur(""); setErr(""); }} className={cn(btnPrimary, "w-full")}>{t.newChat}</button>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className={inputClass} />
        <p className="pt-2 text-[10px] tracking-[0.16em] text-black/45 uppercase dark:text-white/45">{t.history} · {chats.length}</p>
        <ul className="max-h-[52vh] space-y-1 overflow-y-auto">
          {shown.map((c) => (
            <li key={c.id} className="group flex items-center gap-1">
              <button type="button" onClick={() => setCur(c.id)} className={cn("min-w-0 flex-1 rounded px-2 py-1.5 text-left", c.id === cur ? "bg-[#B08D57]/15" : "hover:bg-black/[0.04] dark:hover:bg-white/5")}>
                <span className="block truncate text-sm">{c.title}</span>
                <span className="block text-[10px] text-black/40 dark:text-white/40">{new Date(c.at).toLocaleDateString(locale)} · {c.msgs.length}</span>
              </button>
              <button type="button" aria-label="×" onClick={() => persist(chats.filter((x) => x.id !== c.id))} className="h-7 w-7 shrink-0 rounded text-black/40 opacity-60 group-hover:opacity-100 hover:text-red-600 dark:text-white/40">×</button>
            </li>
          ))}
        </ul>
        {chats.length > 0 && <button type="button" onClick={() => { if (window.confirm(t.clearAsk)) { persist([]); setCur(""); } }} className="text-[11px] text-red-700 underline dark:text-red-300">{t.clearAll}</button>}
      </aside>
      <section className="flex min-h-[64vh] min-w-0 flex-col rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center gap-2 border-b border-black/[0.06] px-4 py-3 dark:border-white/10">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#B08D57,#6B4E7A)] text-sm text-white">♀</span>
          <span className="font-display text-lg leading-none">Venus Assistant</span>
          <div className="ms-auto flex min-w-0 flex-wrap items-center gap-2">
            {chat && chat.msgs.length > 0 && <>
              <button type="button" onClick={regen} disabled={busy} className="h-8 rounded-md border border-black/10 px-2.5 text-xs disabled:opacity-40 dark:border-white/15">↻ {t.regen}</button>
              <button type="button" onClick={exportMd} className="h-8 rounded-md border border-black/10 px-2.5 text-xs dark:border-white/15">⤓ {t.exportMd}</button>
            </>}
            {brain.on && brain.toggle && (
              <span title={t.modeHelp} className="inline-flex h-8 shrink-0 overflow-hidden rounded-md border border-black/10 text-xs dark:border-white/15">
                {(["venus", "pure"] as const).map((m) => <button key={m} type="button" onClick={() => setMode(m)} className={cn("px-2.5 whitespace-nowrap", mode === m ? "bg-[#B08D57] text-white" : "")}>{m === "venus" ? `♀ ${t.venus}` : t.pure}</button>)}
              </span>
            )}
            <select value={model} onChange={(e) => setModel(e.target.value)} className="h-8 max-w-[240px] min-w-0 rounded-md border border-black/10 bg-transparent px-2 text-xs dark:border-white/15">
              <option value="">{t.auto}</option>
              {groupModels(models, locale).map(([k, label, list]) => <optgroup key={k} label={label}>{list.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</optgroup>)}
            </select>
          </div>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void photos.add(e.dataTransfer.files); }}>
          {!chat?.msgs.length && (
            <div>
              <p className="text-sm text-black/65 dark:text-white/65">{t.hello}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {t.sugg.map((s) => <button key={s} type="button" onClick={() => void send(s)} className="rounded-full border border-black/10 px-3 py-1.5 text-left text-xs hover:border-[#B08D57] dark:border-white/15">{s}</button>)}
              </div>
            </div>
          )}
          {chat?.msgs.map((m, i) => (
            <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[90%] min-w-0 rounded-2xl px-4 py-3", m.role === "user" ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-[#111014]" : "bg-black/[0.04] dark:bg-white/[0.06]")}>
                {m.images?.length ? <div className="mb-2"><Thumbs list={m.images} /></div> : null}
                {m.role === "user" ? <p className="text-sm whitespace-pre-wrap">{m.content}</p> : <Md text={m.content} />}
                {m.role === "user" && m.content.trim().length > 8 && (
                  <button type="button" onClick={async () => { await promptQuick({ prompt: m.content.replace(/\n\[📷 ×\d+\]$/, ""), kind: "chat", model, params: { mode }, source: "chat" }).catch(() => null); setSavedI(i); setTimeout(() => setSavedI(-1), 1800); }} className="mt-1 text-[10px] underline opacity-70">{savedI === i ? `✓ ${t.savedP}` : `✎ ${t.savePrompt}`}</button>
                )}
                {m.role === "assistant" && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-black/45 dark:text-white/45">
                    {m.steps?.length ? <span>{t.used}: {m.steps.join(" · ")}</span> : null}
                    {m.meta && <span>{m.meta}</span>}
                    <button type="button" onClick={() => copy(m.content, i)} className="underline">{copied === i ? t.copied : t.copy}</button>
                    {onMakeImage && <button type="button" onClick={() => onMakeImage(m.content.slice(0, 600))} className="underline">{t.toImage}</button>}
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && (
            <p className="flex items-center gap-2 text-sm text-[#B08D57]">
              <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />{t.thinking}
              <button type="button" onClick={() => { run.current++; setBusy(false); }} className="text-xs underline">{t.stop}</button>
            </p>
          )}
          {err && <p className="text-sm break-words text-red-700 dark:text-red-300">{err}</p>}
          <div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="space-y-2 border-t border-black/[0.06] p-3 dark:border-white/10">
          <Thumbs list={photos.list} onRemove={(i) => photos.setList((x) => x.filter((_, j) => j !== i))} />
          <div className="flex gap-2">
            <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { void photos.add(e.target.files); e.target.value = ""; }} />
            <div className="flex shrink-0 flex-col gap-1">
              <TakePhoto icon cls="flex h-8 items-center justify-center rounded-md border border-black/10 px-2.5 dark:border-white/15" onFiles={(f) => void photos.add(f)} />
              <button type="button" onClick={() => file.current?.click()} title={t.attach} aria-label={t.attach} className="h-8 rounded-md border border-black/10 px-2.5 text-sm dark:border-white/15"><SIcon name="clip" size={14} className="inline-block align-[-2px]" /></button>
              <button type="button" onClick={() => void photos.fromLib()} title={t.lib} aria-label={t.lib} className="h-8 rounded-md border border-black/10 px-2.5 text-sm dark:border-white/15"><SIcon name="images" size={14} className="inline-block align-[-2px]" /></button>
              <button type="button" onClick={async () => { const p = await pickPrompt(); if (p) setText((x) => (x ? `${x}\n${p.prompt}` : p.prompt)); }} title={t.prompts} aria-label={t.prompts} className="h-8 rounded-md border border-black/10 px-2.5 text-sm dark:border-white/15">✎</button>
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); void photos.add(e.clipboardData.files); } }}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
              rows={2}
              placeholder={t.ph}
              className={cn(textareaClass, "min-w-0 flex-1 resize-none")}
            />
            <button type="submit" disabled={busy || (!text.trim() && !photos.list.length)} className={cn(btnPrimary, "h-auto shrink-0 self-stretch")}>{t.send}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

export function AiStudio() {
  const { t, locale } = useT();
  const [task, setTask] = useState<"write" | "translate" | "summary" | "agent">("write");
  const [input, setInput] = useState("");
  const [to, setTo] = useState(locale === "pl" ? "en" : "pl");
  const [out, setOut] = useState("");
  const [meta, setMeta] = useState("");
  const [busy, setBusy] = useState(false);
  const photos = usePhotos(3, "studio");
  const file = useRef<HTMLInputElement>(null);
  const go = async () => {
    if (!input.trim() && !photos.list.length) return;
    setBusy(true);
    setOut("");
    const content = task === "translate" ? `Translate into ${{ pl: "Polish", en: "English", it: "Italian" }[to]}:\n\n${input}` : input || "Describe this piece for the shop.";
    const r = await askAi(task, [{ role: "user", content, images: photos.list.length ? photos.list : undefined }], locale, undefined, { place: "text" });
    setBusy(false);
    if (r.ok) { setOut(r.reply); setMeta(`${r.model} · ${(r.ms / 1000).toFixed(1)} s`); } else setOut(`${t.err}: ${r.error}${"tried" in r && r.tried?.length ? `\n${r.tried.join("\n")}` : ""}`);
  };
  return (
    <Card>
      <p className="mb-4 text-sm text-black/60 dark:text-white/60">{t.studio.lead}</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {(["write", "translate", "summary", "agent"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setTask(k)} className={cn("h-9 rounded-full border px-4 text-sm", task === k ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{t.studio.tasks[k]}</button>
        ))}
        {task === "translate" && (
          <select value={to} onChange={(e) => setTo(e.target.value)} className="h-9 rounded-full border border-black/10 bg-transparent px-3 text-sm dark:border-white/15">
            <option value="pl">→ Polski</option><option value="en">→ English</option><option value="it">→ Italiano</option>
          </select>
        )}
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {(t.studio.presets as ["write" | "translate" | "summary", string][]).map(([k, p]) => <button key={p} type="button" title={p} onClick={() => { setTask(k); setInput(p); }} className="max-w-full truncate rounded-full border border-dashed border-black/15 px-3 py-1 text-xs hover:border-[#B08D57] sm:max-w-[48%] dark:border-white/20">{p.slice(0, 52)}…</button>)}
      </div>
      <label className="block"><span className={labelClass}>{t.studio.input}</span><textarea rows={6} value={input} onChange={(e) => setInput(e.target.value)} onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); void photos.add(e.clipboardData.files); } }} className={textareaClass} /></label>
      <div className="mt-2"><Thumbs list={photos.list} onRemove={(i) => photos.setList((x) => x.filter((_, j) => j !== i))} /></div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => void go()} disabled={busy || (!input.trim() && !photos.list.length)} className={btnPrimary}>{busy ? "…" : t.studio.go}</button>
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { void photos.add(e.target.files); e.target.value = ""; }} />
        <TakePhoto cls={`${btnGhost} inline-flex items-center gap-2`} onFiles={(f) => void photos.add(f)} />
        <button type="button" onClick={() => file.current?.click()} className={btnGhost}><SIcon name="clip" size={14} className="mr-1 inline-block align-[-2px]" />{t.attach}</button>
        <button type="button" onClick={() => void photos.fromLib()} className={btnGhost}><SIcon name="images" size={14} className="mr-1 inline-block align-[-2px]" />{t.lib}</button>
        <button type="button" onClick={async () => { const p = await pickPrompt("text"); if (p) setInput(p.prompt); }} className={btnGhost}>✎ {t.prompts}</button>
      </div>
      {out && (
        <div className="mt-5 rounded-lg border border-black/[0.06] p-4 dark:border-white/10">
          <p className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-black/45 dark:text-white/45">
            <span>{t.studio.out} · {meta}</span>
            <span className="flex gap-3"><button type="button" onClick={() => setInput(out)} className="underline">{t.studio.useIt}</button><button type="button" onClick={() => void navigator.clipboard?.writeText(out)} className="underline">{t.copy}</button></span>
          </p>
          <Md text={out} />
        </div>
      )}
    </Card>
  );
}

export function AiImages({ settings, seed }: { settings: AiSettings; seed?: string }) {
  const { t, locale } = useT();
  const toast = useToast();
  const [prompt, setPrompt] = useState(seed ?? "");
  const [style, setStyle] = useState("");
  const [size, setSize] = useState(settings.imageSize);
  const [model, setModel] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [last, setLast] = useState<{ url: string; model: string; ms: number } | null>(null);
  const [gal, setGal] = useState<{ url: string; path: string; at?: string }[] | null>(null);
  const load = () => void aiGallery().then((r) => setGal("images" in r && r.images ? r.images : []));
  useEffect(load, []);
  useEffect(() => { if (seed) setPrompt(seed); }, [seed]);
  const go = async () => {
    if (!prompt.trim()) return;
    setBusy(true);
    setErr("");
    const r = await aiImage(style ? `${prompt.trim()}. ${style}` : prompt.trim(), size, model || undefined);
    setBusy(false);
    if (r.ok) { setLast({ url: r.url, model: r.model, ms: r.ms }); load(); } else setErr(`${t.err}: ${r.error}${"tried" in r && r.tried?.length ? ` · ${r.tried.join(" | ")}` : ""}`);
  };
  const improve = async () => {
    if (!prompt.trim()) return;
    setBusy(true);
    const r = await askAi("write", [{ role: "user", content: `Rewrite this as one rich English prompt for an image generator (subject, setting, light, lens, palette, mood), max 70 words, no quotes:\n${prompt}` }], locale);
    setBusy(false);
    if (r.ok) setPrompt(r.reply.replace(/^["']|["']$/g, "").trim());
  };
  return (
    <>
      <Card title={t.img.title}>
        <p className="mb-4 text-sm text-black/60 dark:text-white/60">{t.img.lead}</p>
        <label className="block"><span className={labelClass}>{t.img.prompt}</span><textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={t.img.promptPh} className={textareaClass} /></label>
        <div className="mt-3 flex flex-wrap gap-2">
          {t.img.styles.map(([n, s]) => <button key={n} type="button" onClick={() => setStyle(style === s ? "" : s!)} className={cn("h-8 rounded-full border px-3 text-xs", style === s ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{n}</button>)}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block min-w-0"><span className={labelClass}>{t.img.size}</span>
            <select value={size} onChange={(e) => setSize(e.target.value)} className={inputClass}>{AI_IMAGE_SIZES.map(([v, n]) => <option key={v} value={v}>{n} · {v}</option>)}</select>
          </label>
          <label className="block min-w-0"><span className={labelClass}>{t.img.model}</span>
            <select value={model} onChange={(e) => setModel(e.target.value)} className={inputClass}><option value="">{t.auto}</option>{groupModels(settings.models.image, locale, { image: true, unprefixed: "pollinations" }).map(([k, label, list]) => <optgroup key={k} label={label}>{list.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</optgroup>)}</select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => void go()} disabled={busy || !prompt.trim()} className={btnPrimary}>{busy ? t.img.busy : t.img.go}</button>
          <button type="button" onClick={() => void improve()} disabled={busy || !prompt.trim()} className={btnGhost}>✦ {t.img.improve}</button>
        </div>
        <div className="mt-3 space-y-2"><PrivateSwitches /><PrivateNote /></div>
        {err && <p className="mt-3 text-sm break-words text-red-700 dark:text-red-300">{err}</p>}
        {last && (
          <figure className="mt-5">
            <img src={last.url} alt="" className="max-h-[70vh] w-auto max-w-full rounded-lg" />
            <figcaption className="mt-2 flex flex-wrap gap-3 text-[11px] text-black/50 dark:text-white/50">
              <span>{last.model} · {(last.ms / 1000).toFixed(1)} s</span>
              <button type="button" onClick={() => { void navigator.clipboard?.writeText(last.url); toast(t.copied); }} className="underline">{t.img.copyUrl}</button>
              <a href={last.url} target="_blank" rel="noreferrer" className="underline">{t.img.open} ↗</a>
            </figcaption>
          </figure>
        )}
      </Card>
      <Card title={`${t.img.gallery}${gal ? ` · ${gal.length}` : ""}`} action={<button type="button" onClick={load} className={btnGhost}>{t.img.reload}</button>}>
        {gal === null ? <p className="text-sm opacity-60">…</p> : !gal.length ? <p className="text-sm opacity-60">{t.img.empty}</p> : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {gal.map((g) => (
              <div key={g.path} className="group relative overflow-hidden rounded-md bg-black/5 dark:bg-white/5">
                <img src={g.url} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-black/60 p-1.5 text-[10px] text-white opacity-0 transition group-hover:opacity-100 max-md:opacity-100">
                  <button type="button" onClick={() => { void navigator.clipboard?.writeText(g.url); toast(t.copied); }} className="underline">{t.img.copyUrl}</button>
                  <a href={g.url} target="_blank" rel="noreferrer" className="underline">↗</a>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}

type Test = { ok: boolean; ms?: number; note?: string } | "busy";

export function AiTextSettings({ initial }: { initial: AiSettings }) {
  const { t } = useT();
  const s = t.set;
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState(initial);
  const [add, setAdd] = useState<Record<string, string>>({});
  const [pickK, setPickK] = useState<string | null>(null);
  const locale = useLocale();
  const [cat, setCat] = useState<{ id: string; vision?: boolean; free?: boolean }[]>([]);
  const [catP, setCatP] = useState("ovh");
  const [catBusy, setCatBusy] = useState(false);
  const [fFree, setFFree] = useState(false);
  const [fVis, setFVis] = useState(false);
  const [tests, setTests] = useState<Record<string, Test>>({});
  // Subscriptions, switches and Venus + AI are saved by their own panels: keep their fresh values.
  const save = (next = v) => start(async () => { const { subs: _s, brain: _b, adminSite: _a, adminApp: _p, off: _o, ...mine } = next; void _s; void _b; void _a; void _p; void _o; const r = await saveAi(mine, next); toast(r.ok ? s.saved : `Error (${r.ok ? "" : r.error})`, r.ok ? "ok" : "error"); if (r.ok) router.refresh(); });
  const setList = (k: AiTask, l: string[]) => setV({ ...v, models: { ...v.models, [k]: l.slice(0, 6) } });
  const test = async (m: string) => {
    setTests((x) => ({ ...x, [m]: "busy" }));
    const r = await aiPing(m);
    setTests((x) => ({ ...x, [m]: { ok: !!r.ok, ms: "ms" in r ? r.ms : undefined, note: r.ok ? ("reply" in r ? r.reply : "") : "error" in r ? r.error : "" } }));
  };
  const testAll = async (k: AiTask) => { for (const m of v.models[k]) await test(m); };
  const shown = cat.filter((m) => (!fFree || m.free) && (!fVis || m.vision));
  const badge = (m: string) => {
    const r = tests[m];
    if (!r) return null;
    if (r === "busy") return <span className="shrink-0 text-[11px] text-[#B08D57]">…</span>;
    return <span title={r.note} className={cn("shrink-0 rounded-full px-1.5 py-0.5 text-[10px] whitespace-nowrap", r.ok ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300")}>{r.ok ? `✓ ${((r.ms ?? 0) / 1000).toFixed(1)} s` : "✗"}</span>;
  };
  return (
    <>
      <Card action={<div className="flex flex-wrap gap-2"><button type="button" disabled={pending} onClick={() => save()} className={btnPrimary}>{s.save}</button><button type="button" disabled={pending} onClick={() => { if (window.confirm(s.resetAsk)) { setV(AI_DEFAULT); save(AI_DEFAULT); } }} className={btnGhost}>{s.reset}</button></div>}>
        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium"><input type="checkbox" checked={v.on} onChange={(e) => setV({ ...v, on: e.target.checked })} className="h-4 w-4 accent-[#B08D57]" />{s.on}</label>
      </Card>
      <Card title={s.title}>
        <p className="mb-4 text-xs text-black/50 dark:text-white/50">{s.help}</p>
        <div className="grid gap-6 lg:grid-cols-2">
          {AI_TASKS.map((k) => (
            <div key={k} className="min-w-0">
              <div className="mb-1.5 flex items-center justify-between gap-2"><p className={cn(labelClass, "mb-0")}>{s.tasks[k]}</p>{k !== "image" && <button type="button" onClick={() => void testAll(k)} className="shrink-0 text-[11px] underline">{s.testAll}</button>}</div>
              <ol className="space-y-1.5">
                {v.models[k].map((m, i) => (
                  <li key={m} className="flex items-center gap-1.5 rounded border border-black/[0.06] px-2 py-1.5 dark:border-white/10">
                    <span className="w-4 shrink-0 font-mono text-[11px] opacity-50">{i + 1}</span>
                    <span className="min-w-0 flex-1 font-mono text-[11px] break-all">{m}</span>
                    {badge(m)}
                    {k !== "image" && <button type="button" onClick={() => void test(m)} className="h-7 shrink-0 rounded border border-black/10 px-1.5 text-[11px] dark:border-white/15">{s.test}</button>}
                    <button type="button" aria-label={s.up} disabled={i === 0} onClick={() => { const l = [...v.models[k]]; [l[i - 1], l[i]] = [l[i]!, l[i - 1]!]; setList(k, l); }} className="h-7 shrink-0 rounded border border-black/10 px-1.5 text-[11px] disabled:opacity-30 dark:border-white/15">↑</button>
                    <button type="button" aria-label={s.remove} disabled={v.models[k].length <= 1} onClick={() => setList(k, v.models[k].filter((x) => x !== m))} className="h-7 shrink-0 rounded px-1.5 text-[11px] text-red-700 disabled:opacity-30 dark:text-red-300">×</button>
                  </li>
                ))}
              </ol>
              <div className="mt-2 flex gap-2">
                <input list="ai-text-models" value={add[k] ?? ""} onChange={(e) => setAdd({ ...add, [k]: e.target.value })} placeholder="gemini:… / ovh:… / pollinations:…" className={cn(inputClass, "min-w-0 flex-1")} />
                <button type="button" onClick={() => { const x = (add[k] ?? "").trim(); if (x && !v.models[k].includes(x)) setList(k, [...v.models[k], x]); setAdd({ ...add, [k]: "" }); }} className={btnGhost}>{s.add}</button>
                <button type="button" onClick={() => setPickK(k)} className={btnGhost}>⌕ {HX[(["pl", "en", "it"].includes(locale) ? locale : "en") as keyof typeof HX].search}</button>
              </div>
              {pickK === k && <ModelPicker prov0={(v.models[k][0] ?? "ovh").split(":")[0] || "ovh"} x={HX[(["pl", "en", "it"].includes(locale) ? locale : "en") as keyof typeof HX]} onClose={() => setPickK(null)} onPick={(m) => { if (!v.models[k].includes(m)) setList(k, [...v.models[k], m]); }} />}
            </div>
          ))}
        </div>
        <datalist id="ai-text-models">{shown.map((m) => <option key={m.id} value={m.id} />)}</datalist>
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-4 dark:border-white/10">
          <select value={catP} onChange={(e) => setCatP(e.target.value)} className="h-10 min-w-0 rounded-md border border-black/10 bg-transparent px-3 text-sm dark:border-white/15">{AI_PROVIDERS.map((p) => <option key={p.k} value={p.k}>{p.name}</option>)}</select>
          <button type="button" disabled={catBusy} onClick={() => { setCatBusy(true); void aiModels(catP).then((r) => { setCat(r.ok && "info" in r && r.info ? r.info : []); setCatBusy(false); if (!r.ok) toast(String(r.error ?? "—"), "error"); }); }} className={btnGhost}>{catBusy ? "…" : s.catalogue}</button>
          <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={fFree} onChange={(e) => setFFree(e.target.checked)} className="accent-[#B08D57]" />{s.onlyFree}</label>
          <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={fVis} onChange={(e) => setFVis(e.target.checked)} className="accent-[#B08D57]" />{s.onlyVision}</label>
          {cat.length > 0 && <span className="text-xs text-black/50 dark:text-white/50">{shown.length} / {cat.length}</span>}
        </div>
        {shown.length > 0 && (
          <ul className="mt-3 grid max-h-72 gap-1 overflow-y-auto sm:grid-cols-2">
            {shown.map((m) => (
              <li key={m.id} className="flex min-w-0 items-center gap-2 rounded px-2 py-1 text-[11px] hover:bg-black/[0.03] dark:hover:bg-white/5">
                <span className="min-w-0 flex-1 font-mono break-all" title={m.id}>{m.id}</span>
                {m.vision && <span title={s.onlyVision}><SIcon name="eye" size={14} className="inline-block align-[-2px]" /></span>}
                {m.free && <span className="text-emerald-700 dark:text-emerald-300">free</span>}
                <button type="button" onClick={() => void navigator.clipboard?.writeText(m.id)} className="shrink-0 underline">{t.copy}</button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card>
        <label className="block"><span className={labelClass}>{s.persona}</span><textarea rows={4} maxLength={1500} value={v.persona} onChange={(e) => setV({ ...v, persona: e.target.value })} placeholder={s.personaPh} className={textareaClass} /></label>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {([["temperature", 0, 1.5, 0.1], ["maxTokens", 256, 8000, 100], ["timeout", 10, 90, 1]] as const).map(([k, lo, hi, st]) => (
            <label key={k} className="block min-w-0"><span className={labelClass}>{s[k]}</span><NumInput type="number" min={lo} max={hi} step={st} value={v[k]} onChange={(e) => setV({ ...v, [k]: Math.max(lo, Math.min(hi, Number(e.target.value) || 0)) })} className={inputClass} /></label>
          ))}
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-[220px_1fr]">
          <label className="block min-w-0"><span className={labelClass}>{s.imageSize}</span><select value={v.imageSize} onChange={(e) => setV({ ...v, imageSize: e.target.value })} className={inputClass}>{AI_IMAGE_SIZES.map(([x, n]) => <option key={x} value={x}>{n} · {x}</option>)}</select></label>
          <label className="block min-w-0"><span className={labelClass}>{s.imageStyle}</span><input value={v.imageStyle} maxLength={500} onChange={(e) => setV({ ...v, imageStyle: e.target.value })} placeholder={s.imageStylePh} className={inputClass} /></label>
        </div>
      </Card>
      <Card title={s.tools}>
        <div className="grid gap-3 sm:grid-cols-2">
          {AI_TOOLS.map((k) => (
            <label key={k} className="flex cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={v.tools[k]} onChange={(e) => setV({ ...v, tools: { ...v.tools, [k]: e.target.checked } })} className="h-4 w-4 accent-[#B08D57]" />{s.toolNames[k]}</label>
          ))}
        </div>
      </Card>
    </>
  );
}

/** More free sources (not wired yet): what they give and where to get a key. Names and notes stay in English. */
const MORE_FREE: [string, string, string][] = [
  ["AI Horde", "https://aihorde.net", "community GPUs, images and text, anonymous key 0000000000"],
  ["GitHub Models", "https://github.com/marketplace/models", "free with a GitHub account"],
  ["Google Cloud Vertex AI", "https://cloud.google.com/vertex-ai", "300 USD credit for new accounts"],
  ["Novita AI", "https://novita.ai", "small free credit, open models and images"],
  ["Hyperbolic", "https://app.hyperbolic.xyz", "small free credit, open models"],
  ["Chutes", "https://chutes.ai", "open models, some free"],
];

export function AiProvidersList() {
  const { t } = useT();
  const [st, setSt] = useState<Record<string, AiProv> | null>(null);
  useEffect(() => { void aiProviders().then((r) => setSt("providers" in r && r.providers ? r.providers : {})); }, []);
  return (
    <Card title={t.prov.title} action={<a href={SECRETS_URL} target="_blank" rel="noreferrer" className={btnGhost}>{t.prov.secrets} ↗</a>}>
      <p className="mb-4 text-xs text-black/50 dark:text-white/50">{t.prov.help}</p>
      <ul className="grid gap-2 md:grid-cols-2">
        {AI_PROVIDERS.map((p) => {
          const live = st?.[p.k];
          const ok = live?.ready;
          return (
            <li key={p.k} className="flex min-w-0 items-start gap-3 rounded-md border border-black/[0.06] p-3 dark:border-white/10">
              <img src={`https://icons.duckduckgo.com/ip3/${new URL(p.site).hostname}.ico`} alt="" className="mt-0.5 h-5 w-5 shrink-0 rounded" />
              <div className="min-w-0 flex-1">
                <a href={p.site} target="_blank" rel="noreferrer" className="block truncate text-sm font-medium hover:underline">{p.name}</a>
                <p className="mt-0.5 text-[11px] break-words text-black/50 dark:text-white/50"><code>{p.k}:</code> · {t.prov[p.kind]}{p.image ? ` · ${t.prov.images}` : ""}{p.secret ? <> · <code>{p.secret}{p.multi ? "_…" : ""}</code></> : null}</p>
                {live?.keys?.length ? <p className="mt-1 text-[11px] break-words text-emerald-700 dark:text-emerald-300">{t.prov.keys}: {live.keys.join(", ")}</p> : null}
              </div>
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] whitespace-nowrap", st === null ? "bg-black/5 dark:bg-white/10" : ok ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300")}>
                {st === null ? "…" : ok ? (live?.keys?.length ? t.prov.ready : t.prov.nokey) : t.prov.missing}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 mb-2 text-[11px] font-medium tracking-[0.12em] text-black/45 uppercase dark:text-white/45">{t.prov.more}</p>
      <ul className="grid gap-1 text-xs sm:grid-cols-2">
        {MORE_FREE.map(([n, u, d]) => <li key={n} className="min-w-0"><a href={u} target="_blank" rel="noreferrer" className="font-medium underline">{n}</a> — <span className="text-black/55 dark:text-white/55">{d}</span></li>)}
      </ul>
    </Card>
  );
}
