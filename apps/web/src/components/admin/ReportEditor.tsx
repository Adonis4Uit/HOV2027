"use client";
/**
 * The house's writing desk for reports and readings: a small «Word» on the house Markdown (## titles, **bold**,
 * *italic*, > quotes, - lists, --- separators, ![caption](url) pictures). Toolbar, pictures (upload or address),
 * live preview the way the client sees it, word count, and AI help on the selection or the whole text: correct,
 * improve, expand, shorten, warmer, simpler, translate (pl/en/it). The AI proposes; you accept or discard.
 * Used by Admin › HOV reports (edit a report) and Admin › Readings (write a reading by hand).
 */
import { useLocale } from "next-intl";
import { useRef, useState } from "react";
import { ReportBody } from "@/components/reports/ReportView";
import { askAi } from "@/lib/ai-client";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { openPhrases, PHRASES_NAME } from "./AdminPhrases";
import { ImageUploader } from "./ImageUploader";
import { btnGhost, btnPrimary, inputClass } from "./ui";

type Lang = "pl" | "en" | "it";
const TX = {
  it: { write: "Scrivi", preview: "Anteprima", h2: "Titolo", b: "Grassetto", i: "Corsivo", q: "Citazione", li: "Elenco", hr: "Separatore", img: "Immagine", ai: "Aiuto IA", sel: "sulla selezione", all: "su tutto il testo", words: "parole", chars: "caratteri", accept: "Usa questo testo", discard: "Scarta", busy: "L’IA sta scrivendo…", fail: "L’IA non ha risposto", url: "Indirizzo dell’immagine", caption: "Didascalia (facoltativa)", insert: "Inserisci", upload: "Carica", uploading: "Carico…", help: "JPG, PNG o WebP", proposal: "Proposta dell’IA", close: "Chiudi",
    acts: { fix: "Correggi errori", improve: "Migliora lo stile", expand: "Espandi", shorten: "Accorcia", warm: "Più calda", simple: "Più semplice", it: "Traduci in italiano", en: "Traduci in inglese", pl: "Traduci in polacco", titles: "Aggiungi i titoli" } },
  en: { write: "Write", preview: "Preview", h2: "Title", b: "Bold", i: "Italic", q: "Quote", li: "List", hr: "Separator", img: "Picture", ai: "AI help", sel: "on the selection", all: "on the whole text", words: "words", chars: "characters", accept: "Use this text", discard: "Discard", busy: "The AI is writing…", fail: "The AI did not answer", url: "Picture address", caption: "Caption (optional)", insert: "Insert", upload: "Upload", uploading: "Uploading…", help: "JPG, PNG or WebP", proposal: "The AI's proposal", close: "Close",
    acts: { fix: "Fix mistakes", improve: "Improve the style", expand: "Expand", shorten: "Shorten", warm: "Warmer", simple: "Simpler", it: "Translate into Italian", en: "Translate into English", pl: "Translate into Polish", titles: "Add titles" } },
  pl: { write: "Pisz", preview: "Podgląd", h2: "Tytuł", b: "Pogrubienie", i: "Kursywa", q: "Cytat", li: "Lista", hr: "Separator", img: "Obraz", ai: "Pomoc AI", sel: "na zaznaczeniu", all: "na całym tekście", words: "słów", chars: "znaków", accept: "Użyj tego tekstu", discard: "Odrzuć", busy: "AI pisze…", fail: "AI nie odpowiedziała", url: "Adres obrazu", caption: "Podpis (opcjonalnie)", insert: "Wstaw", upload: "Prześlij", uploading: "Przesyłam…", help: "JPG, PNG lub WebP", proposal: "Propozycja AI", close: "Zamknij",
    acts: { fix: "Popraw błędy", improve: "Popraw styl", expand: "Rozwiń", shorten: "Skróć", warm: "Cieplej", simple: "Prościej", it: "Przetłumacz na włoski", en: "Przetłumacz na angielski", pl: "Przetłumacz na polski", titles: "Dodaj tytuły" } },
} as const;

const RULE = "Keep the house Markdown exactly: lines starting with \"## \" are titles, **bold**, *italic*, \"> \" quotes, \"- \" lists, \"---\" separators, ![caption](url) pictures (keep them where they are). Answer with the text only: no notes, no greeting, no code fences.";
const ASK: Record<string, string> = {
  fix: "Correct spelling, grammar and punctuation. Change nothing else.",
  improve: "Improve the style: elegant, warm and clear, like a couture astrology magazine. Keep the meaning, the facts and the length.",
  expand: "Expand the text with more depth, examples and advice for style and wardrobe, about 50% longer. Keep the facts.",
  shorten: "Make the text about 40% shorter, keeping the most important points.",
  warm: "Rewrite it warmer and closer, like a trusted friend who knows astrology. Keep the facts.",
  simple: "Rewrite it in simpler words for a beginner; explain any technical term. Keep the facts.",
  titles: "Split the text into sections with short, evocative titles (lines starting with \"## \"). Keep every sentence.",
  it: "Translate everything into Italian.", en: "Translate everything into English.", pl: "Translate everything into Polish.",
};

export function ReportEditor({ value, onChange, lang = "it", rows = 22, folder = "reports", put: hand, narrow }: { /** Filled with a function that puts a piece of text where the cursor is. */ put?: { current: ((md: string) => void) | null }; /** Something stands beside the desk: text and preview one under the other. */ narrow?: boolean; value: string; onChange: (v: string) => void; lang?: string; rows?: number; folder?: string }) {
  const lc = useLocale(), phrases = useFeature("adminPhrases");
  const L = (["pl", "en", "it"].includes(lc) ? lc : "en") as Lang;
  const t = TX[L];
  const ta = useRef<HTMLTextAreaElement>(null), /** Where the cursor was when the sheet was left. */ spot = useRef<number | null>(null);
  const [view, setView] = useState<"write" | "preview" | "both">("both");
  const [aiOpen, setAiOpen] = useState(false);
  const [imgOpen, setImgOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [prop, setProp] = useState<{ text: string; from: number; to: number } | null>(null);
  const [err, setErr] = useState("");
  const [url, setUrl] = useState("");
  const [cap, setCap] = useState("");

  const sel = () => { const e = ta.current; return e ? { a: e.selectionStart, b: e.selectionEnd } : { a: value.length, b: value.length }; };
  const put = (next: string, caret?: number) => { onChange(next); requestAnimationFrame(() => { const e = ta.current; if (e && caret != null) { e.focus(); e.setSelectionRange(caret, caret); } }); };
  const wrap = (l: string, r = l) => { const { a, b } = sel(); const mid = value.slice(a, b) || "testo"; put(value.slice(0, a) + l + mid + r + value.slice(b), a + l.length + mid.length + r.length); };
  const line = (prefix: string) => {
    const { a, b } = sel();
    const s = value.lastIndexOf("\n", a - 1) + 1;
    const block = value.slice(s, b).split("\n").map((x) => (x.startsWith(prefix) ? x.slice(prefix.length) : prefix + x)).join("\n");
    put(value.slice(0, s) + block + value.slice(b), s + block.length);
  };
  const block = (txt: string) => { const { a } = sel(); const before = value.slice(0, a).replace(/\s*$/, ""); const after = value.slice(a).replace(/^\s*/, ""); const next = `${before}${before ? "\n\n" : ""}${txt}\n\n${after}`; put(next, before.length + txt.length + 4); };

  if (hand) hand.current = (md) => { const e = ta.current, at = e && document.activeElement === e ? e.selectionStart : spot.current ?? value.length, before = value.slice(0, at).replace(/\s*$/, ""), after = value.slice(at).replace(/^\s*/, ""), next = `${before}${before ? "\n\n" : ""}${md}\n\n${after}`; spot.current = before.length + (before ? 2 : 0) + md.length + 2; onChange(next); };

  const runAi = async (k: string) => {
    const { a, b } = sel();
    const part = b > a ? value.slice(a, b) : value;
    const from = b > a ? a : 0, to = b > a ? b : value.length;
    if (!part.trim()) return;
    setBusy(true); setErr(""); setAiOpen(false);
    const r = await askAi("write", [{ role: "user", content: `${ASK[k]}\n${RULE}\n\nTEXT:\n${part}` }], lang, undefined, { plain: true, mode: "pure", maxTokens: 8000, temperature: k === "fix" ? 0.2 : 0.6 });
    setBusy(false);
    if (!r.ok) { setErr(`${t.fail}: ${r.error}`); return; }
    setProp({ text: r.reply.replace(/^```[a-z]*\n?|```$/g, "").trim(), from, to });
  };

  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  const tb = "inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-black/10 px-2 text-[13px] hover:border-[#B08D57] dark:border-white/15";
  return (
    <div className="overflow-hidden rounded-xl border border-black/10 dark:border-white/10">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-black/10 bg-black/[0.02] p-2 dark:border-white/10 dark:bg-white/[0.03]">
        <button type="button" title={t.h2} className={cn(tb, "font-display")} onClick={() => line("## ")}>H</button>
        <button type="button" title={t.b} className={cn(tb, "font-bold")} onClick={() => wrap("**")}>B</button>
        <button type="button" title={t.i} className={cn(tb, "italic")} onClick={() => wrap("*")}>I</button>
        <button type="button" title={t.q} className={tb} onClick={() => line("> ")}>❝</button>
        <button type="button" title={t.li} className={tb} onClick={() => line("- ")}>•</button>
        <button type="button" title={t.hr} className={tb} onClick={() => block("---")}>—</button>
        <button type="button" title={t.img} className={tb} onClick={() => setImgOpen(!imgOpen)}>Img</button>
        <span className="mx-1 h-6 w-px bg-black/10 dark:bg-white/15" />
        <div className="relative">
          <button type="button" disabled={busy} className={cn(tb, "gap-1 border-[#B08D57]/50 text-[#8A6A33] dark:text-[#e6c98c]")} onClick={() => setAiOpen(!aiOpen)}>✦ {busy ? t.busy : t.ai}</button>
          {aiOpen && (
            <div className="absolute top-10 left-0 z-30 w-64 rounded-xl border border-black/10 bg-white p-2 shadow-xl dark:border-white/15 dark:bg-[#17151A]">
              <p className="px-2 pb-1 text-[10px] text-black/50 uppercase dark:text-white/50">{sel().b > sel().a ? t.sel : t.all}</p>
              {(Object.keys(t.acts) as (keyof typeof t.acts)[]).map((k) => <button key={k} type="button" className="block w-full rounded-lg px-2 py-2 text-left text-sm hover:bg-black/[0.04] dark:hover:bg-white/5" onClick={() => void runAi(k)}>{t.acts[k]}</button>)}
            </div>
          )}
        </div>
        {phrases && <button type="button" className={cn(tb, "px-3")} onClick={openPhrases}>{PHRASES_NAME[L]}</button>}
        <span className="ml-auto flex gap-1">
          {(["write", "both", "preview"] as const).map((v) => <button key={v} type="button" onClick={() => setView(v)} className={cn("h-8 rounded-full px-3 text-[11px]", view === v ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "border border-black/10 dark:border-white/15", v === "both" && "hidden lg:inline-flex lg:items-center")}>{v === "write" ? t.write : v === "preview" ? t.preview : `${t.write} + ${t.preview}`}</button>)}
        </span>
      </div>
      {imgOpen && (
        <div className="grid gap-2 border-b border-black/10 p-3 sm:grid-cols-[1fr_1fr_auto] dark:border-white/10">
          <input className={inputClass} placeholder={t.url} value={url} onChange={(e) => setUrl(e.target.value)} />
          <input className={inputClass} placeholder={t.caption} value={cap} onChange={(e) => setCap(e.target.value)} />
          <button type="button" className={btnPrimary} disabled={!/^https?:\/\/|^\//.test(url)} onClick={() => { block(`![${cap.replace(/[\]\n]/g, "")}](${url.trim()})`); setUrl(""); setCap(""); setImgOpen(false); }}>{t.insert}</button>
          <div className="sm:col-span-3"><ImageUploader value={[]} max={1} folder={folder} labels={{ upload: t.upload, uploading: t.uploading, help: t.help }} onChange={(v) => { if (v[0]) { block(`![${cap.replace(/[\]\n]/g, "")}](${v[0]})`); setCap(""); setImgOpen(false); } }} /></div>
        </div>
      )}
      {err && <p className="border-b border-black/10 bg-red-500/5 p-2 text-xs text-red-700 dark:border-white/10 dark:text-red-300">{err}</p>}
      {prop && (
        <div className="border-b border-[#B08D57]/40 bg-[#B08D57]/[0.06] p-3">
          <p className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-[#8A6A33] uppercase dark:text-[#e6c98c]">{t.proposal}</p>
          <div className="max-h-72 overflow-auto rounded-lg bg-white p-3 dark:bg-black/20"><ReportBody text={prop.text} /></div>
          <div className="mt-2 flex gap-2">
            <button type="button" className={btnPrimary} onClick={() => { const next = value.slice(0, prop.from) + prop.text + value.slice(prop.to); put(next, prop.from + prop.text.length); setProp(null); }}>{t.accept}</button>
            <button type="button" className={btnGhost} onClick={() => setProp(null)}>{t.discard}</button>
          </div>
        </div>
      )}
      <div className={cn("grid", view === "both" && !narrow && "lg:grid-cols-2")}>
        {view !== "preview" && <textarea ref={ta} lang={lang} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} onBlur={(e) => { spot.current = e.target.selectionStart; }} className="w-full resize-y bg-transparent p-4 font-mono text-[13px] leading-relaxed focus:outline-none" spellCheck />}
        {view !== "write" && <div className={cn("max-h-[70vh] overflow-auto p-4", view === "both" && "border-t border-black/10 lg:border-t-0 lg:border-l dark:border-white/10")}><ReportBody text={value} /></div>}
      </div>
      <p className="border-t border-black/10 px-3 py-1.5 text-[11px] text-black/50 dark:border-white/10 dark:text-white/50">{words.toLocaleString()} {t.words} · {value.length.toLocaleString()} {t.chars}</p>
    </div>
  );
}
