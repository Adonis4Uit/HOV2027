/** «AI at work» (Admin › overview strip and its page): what the AI is doing right now, from `ai_live` (a row while a model answers) and `gen_orders`. */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { GenOrder } from "./gen";

export type LiveRow = { id: string; at: string; src: string; kind: string; model: string; provider: string | null; max_tokens: number | null; prompt_chars: number | null; wait_s: number | null; user_id: string | null; order_id: string | null };
export type CallRow = { id: number; at: string; kind: string | null; model: string | null; provider: string | null; real_model: string | null; ok: boolean | null; ms: number | null; tokens_in: number | null; tokens_out: number | null; cost_usd: number | null; error: string | null; user_id: string | null };

export async function readAiLive(db: SupabaseClient): Promise<{ rows: LiveRow[]; orders: GenOrder[] }> {
  const since = new Date(Date.now() - 5 * 60_000).toISOString(), day = new Date(Date.now() - 864e5).toISOString();
  const [a, b] = await Promise.all([
    db.from("ai_live").select("*").gte("at", since).order("at"),
    db.from("gen_orders").select("*").in("status", ["paid", "generating", "retry"]).gte("updated_at", day).order("updated_at", { ascending: false }).limit(20),
  ]);
  return { rows: (a.data as LiveRow[] | null) ?? [], orders: (b.data as GenOrder[] | null) ?? [] };
}

type L = "pl" | "en" | "it";
const KIND: Record<string, Record<L, string>> = {
  report: { pl: "Raport HOV", en: "HOV report", it: "Report di HOV" }, explain: { pl: "„Wyjaśnij prosto” w raporcie", en: "«Explain it simply» in a report", it: "«Spiegamelo semplice» in un report" },
  reportask: { pl: "Pytanie do raportu", en: "Question about a report", it: "Domanda su un report" },
  deep: { pl: "Głęboki odczyt w aplikacji", en: "Deep reading in the app", it: "Lettura profonda nell'app" }, garment: { pl: "Skaner ubrania", en: "Garment scanner", it: "Scanner di un capo" },
  face: { pl: "Skaner kolorów twarzy", en: "Face colour scanner", it: "Scanner dei colori del viso" }, outfit: { pl: "Skaner stylizacji", en: "Outfit scanner", it: "Scanner di un look" },
  venus: { pl: "Znak Wenus ubrania", en: "Venus sign of a piece", it: "Segno di Venere di un capo" }, ask: { pl: "Pytanie do zdjęcia", en: "Question about a photo", it: "Domanda su una foto" },
  image: { pl: "Tworzenie obrazu", en: "Making a picture", it: "Creazione di un'immagine" }, "image+img": { pl: "Zmiana obrazu", en: "Changing a picture", it: "Modifica di un'immagine" },
  agent: { pl: "Czat w AI Venus Studio", en: "Chat in AI Venus Studio", it: "Chat in AI Venus Studio" }, write: { pl: "Pisanie tekstu", en: "Writing a text", it: "Scrittura di un testo" },
  translate: { pl: "Tłumaczenie", en: "Translation", it: "Traduzione" }, summary: { pl: "Streszczenie", en: "Summary", it: "Riassunto" }, uncensored: { pl: "Czat swobodny (zespół)", en: "Free chat (team)", it: "Chat libera (team)" }, ping: { pl: "Test modelu", en: "Model test", it: "Prova di un modello" },
};
/** The job in plain words. `titles` = the names of the report products. */
export function kindName(kind: string | null, l: L, titles: Record<string, string> = {}): string {
  const k = kind ?? "", [a, b, c] = k.split(":");
  if (a === "gen") return c === "explain" ? KIND.explain![l] : c === "ask" ? KIND.reportask![l] : `${KIND.report![l]}${b && titles[b] ? `: ${titles[b]}` : ""}`;
  if (a === "deep") return KIND.deep![l];
  return KIND[k]?.[l] ?? KIND[k.replace(/\+img$/, "")]?.[l] ?? (k || "AI");
}

export const LIVE_TEXT = {
  it: {
    title: "AI al lavoro", lead: "Tutto quello che l'AI sta facendo in questo momento, sul sito, nell'app e qui in Admin. Si aggiorna da sola ogni 3 secondi.",
    strip: "L'AI sta lavorando", open: "Apri", now: "In corso adesso", none: "In questo momento l'AI non sta facendo nulla.", noneL: "Quando un cliente chiede un report, usa lo scanner o tu usi la chat, la vedi comparire qui.",
    orders: "Report in lavorazione", last: "Ultime chiamate finite", for: "da", wait: "al massimo", service: "servizio", max: "token massimi in risposta", sent: "token inviati (stima)", who: "per", fn: "funzione", model: "modello", step: "modello n. {n}", round: "giro {n}",
    st: { paid: "sta per partire", generating: "in scrittura", retry: "aspetta di riprovare" } as Record<string, string>, next: "riprova alle", details: "Dettagli tecnici, terminale e token", hide: "Chiudi i dettagli", all: "Tutti i report", log: "Registro completo delle chiamate", ok: "riuscita", ko: "non riuscita", tok: "token inviati / ricevuti", cost: "costo", fail: "Non riesco a leggere lo stato. Riprovo da sola.",
  },
  en: {
    title: "AI at work", lead: "Everything the AI is doing right now, on the site, in the app and here in Admin. It refreshes by itself every 3 seconds.",
    strip: "The AI is working", open: "Open", now: "Running now", none: "The AI is not doing anything right now.", noneL: "When a client asks for a report, uses the scanner or you use the chat, it shows up here.",
    orders: "Reports in progress", last: "Last finished calls", for: "for", wait: "at most", service: "service", max: "most tokens in the answer", sent: "tokens sent (estimate)", who: "for", fn: "function", model: "model", step: "model no. {n}", round: "round {n}",
    st: { paid: "about to start", generating: "being written", retry: "waiting to try again" } as Record<string, string>, next: "tries again at", details: "Technical details, terminal and tokens", hide: "Close the details", all: "All reports", log: "Full call log", ok: "done", ko: "failed", tok: "tokens sent / received", cost: "cost", fail: "The state cannot be read. Trying again by itself.",
  },
  pl: {
    title: "AI przy pracy", lead: "Wszystko, co AI robi w tej chwili: na stronie, w aplikacji i tutaj w panelu. Odświeża się samo co 3 sekundy.",
    strip: "AI pracuje", open: "Otwórz", now: "Trwa teraz", none: "W tej chwili AI nic nie robi.", noneL: "Gdy klientka zamówi raport, użyje skanera albo Ty użyjesz czatu, pojawi się tutaj.",
    orders: "Raporty w toku", last: "Ostatnie zakończone wywołania", for: "od", wait: "najwyżej", service: "usługa", max: "maks. tokenów odpowiedzi", sent: "tokeny wysłane (szac.)", who: "dla", fn: "funkcja", model: "model", step: "model nr {n}", round: "runda {n}",
    st: { paid: "zaraz ruszy", generating: "w trakcie pisania", retry: "czeka na kolejną próbę" } as Record<string, string>, next: "kolejna próba o", details: "Szczegóły techniczne, terminal i tokeny", hide: "Zamknij szczegóły", all: "Wszystkie raporty", log: "Pełny rejestr wywołań", ok: "udane", ko: "nieudane", tok: "tokeny wysłane / otrzymane", cost: "koszt", fail: "Nie można odczytać stanu. Spróbuję ponownie.",
  },
} as const;
