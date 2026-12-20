"use client";
/**
 * The AI helper of the dashboard: a small wand appears on the text field you are writing in (any textarea or text
 * input of Admin). It writes the field from its label and the page, improves, shortens, fixes or translates what is
 * there, or writes an SEO description. The answer is cleaned (no markdown, no quotes, no chatty lines) and shown
 * first: «Use» replaces the field, «Add» appends. Mounted only with Admin › AI «AI total» and «AI in the dashboard»
 * on and Admin › Features «aiHelper» on; a field with data-no-ai never gets it.
 */
import { useLocale } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { askAi } from "@/lib/ai-client";
import { cleanField, cleanReport } from "@/lib/gen-text";

type Lang = "pl" | "en" | "it";
type Act = "write" | "improve" | "shorter" | "longer" | "fix" | "seo" | "pl" | "en" | "it";
const TX: Record<Lang, Record<Act | "ai" | "use" | "add" | "cancel" | "busy" | "err" | "title" | "again", string>> = {
  pl: { ai: "Pomoc AI", title: "Pomoc AI dla tego pola", write: "Napisz", improve: "Popraw styl", shorter: "Krócej", longer: "Dłużej", fix: "Popraw błędy", seo: "Opis SEO", pl: "Na polski", en: "Na angielski", it: "Na włoski", use: "Użyj", add: "Dodaj na końcu", cancel: "Anuluj", busy: "Piszę…", err: "AI nie odpowiada. Spróbuj ponownie.", again: "Jeszcze raz" },
  en: { ai: "AI help", title: "AI help for this field", write: "Write it", improve: "Improve", shorter: "Shorter", longer: "Longer", fix: "Fix mistakes", seo: "SEO description", pl: "To Polish", en: "To English", it: "To Italian", use: "Use", add: "Add at the end", cancel: "Cancel", busy: "Writing…", err: "The AI does not answer. Try again.", again: "Again" },
  it: { ai: "Aiuto IA", title: "Aiuto IA per questo campo", write: "Scrivilo", improve: "Migliora", shorter: "Più corto", longer: "Più lungo", fix: "Correggi", seo: "Descrizione SEO", pl: "In polacco", en: "In inglese", it: "In italiano", use: "Usa", add: "Aggiungi in fondo", cancel: "Annulla", busy: "Scrivo…", err: "L'IA non risponde. Riprova.", again: "Ancora" },
};
const LANG_NAME: Record<Lang, string> = { pl: "Polish", en: "English", it: "Italian" };
type Field = HTMLInputElement | HTMLTextAreaElement;

const isText = (el: EventTarget | null): el is Field => {
  if (!(el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement)) return false;
  if (el.closest("[data-no-ai]") || el.readOnly || el.disabled) return false;
  if (el instanceof HTMLInputElement && !["text", ""].includes(el.type)) return false;
  // Codes, keys, addresses and numbers are not texts to write.
  const hint = `${el.name} ${el.placeholder} ${el.getAttribute("aria-label") ?? ""}`.toLowerCase();
  if (/(url|http|slug|key|token|password|email|e-mail|@|price|cena|prezzo|json|provider:|model|sku|code|kod|codice|#[0-9a-f]{3})/i.test(hint)) return false;
  return el instanceof HTMLTextAreaElement || el.offsetWidth >= 220;
};

/** What the field is for: its label, the section title and the page title. */
function contextOf(el: Field): string {
  const label = el.labels?.[0]?.innerText || el.closest("label")?.querySelector("span")?.textContent || el.getAttribute("aria-label") || el.placeholder || "";
  const card = el.closest("section,[class*=rounded]")?.querySelector("h2,h3,h4")?.textContent ?? "";
  const page = document.querySelector("main h1, h1")?.textContent ?? "";
  return [page && `Page: ${page.trim()}`, card && `Section: ${card.trim()}`, label && `Field: ${label.trim().slice(0, 120)}`].filter(Boolean).join("\n");
}

/** Sets the value so React sees it (controlled fields). */
function setValue(el: Field, v: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, v);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

export function AdminAiHelper() {
  const lc = useLocale();
  const lang = (["pl", "en", "it"].includes(lc) ? lc : "en") as Lang;
  const t = TX[lang];
  const [el, setEl] = useState<Field | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState("");
  const [err, setErr] = useState("");
  const last = useRef<Act | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const place = useCallback((f: Field | null) => {
    if (!f || !f.isConnected) return setPos(null);
    const r = f.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return setPos(null);
    setPos({ x: Math.min(innerWidth - 40, r.right - 34), y: Math.max(4, r.top + 4) });
  }, []);

  useEffect(() => {
    const on = (e: FocusEvent) => {
      if (box.current?.contains(e.target as Node)) return;
      if (isText(e.target)) {
        setEl(e.target);
        place(e.target);
      } else if (!open) setEl(null);
    };
    const re = () => place(el);
    document.addEventListener("focusin", on);
    addEventListener("scroll", re, true);
    addEventListener("resize", re);
    return () => {
      document.removeEventListener("focusin", on);
      removeEventListener("scroll", re, true);
      removeEventListener("resize", re);
    };
  }, [el, open, place]);

  const run = async (a: Act) => {
    if (!el) return;
    last.current = a;
    setBusy(true);
    setErr("");
    setOut("");
    const cur = el.value.trim();
    const long = el instanceof HTMLTextAreaElement;
    const ask: Record<Act, string> = {
      write: `Write the text for this field of the House of Venus dashboard, in ${LANG_NAME[lang]}. ${long ? "A few short paragraphs at most." : "One line, short."}${cur ? ` Start from this draft: """${cur.slice(0, 3000)}"""` : ""}`,
      improve: `Rewrite this text in a more elegant, warm and clear style, same language, same meaning: """${cur.slice(0, 6000)}"""`,
      shorter: `Make this text about half as long, same language, keep the key facts: """${cur.slice(0, 6000)}"""`,
      longer: `Make this text richer and about 50% longer, same language, invent no facts: """${cur.slice(0, 4000)}"""`,
      fix: `Fix spelling, grammar and punctuation of this text, same language, change nothing else: """${cur.slice(0, 6000)}"""`,
      seo: `Write an SEO meta description (max 155 characters) in ${LANG_NAME[lang]} for this page${cur ? `, from this text: """${cur.slice(0, 3000)}"""` : ""}.`,
      pl: `Translate into Polish, keep line breaks: """${cur.slice(0, 6000)}"""`,
      en: `Translate into English, keep line breaks: """${cur.slice(0, 6000)}"""`,
      it: `Translate into Italian, keep line breaks: """${cur.slice(0, 6000)}"""`,
    };
    const sys = `You help the team of House of Venus fill in their dashboard. Answer with the text only: no quotes around it, no title, no explanation, no markdown, no emojis.\n${contextOf(el)}`;
    const r = await askAi(a === "pl" || a === "en" || a === "it" ? "translate" : "write", [{ role: "user", content: ask[a] }], lang, undefined, { system: sys, plain: true, place: "text", maxTokens: long ? 1800 : 300 }).catch(() => null);
    setBusy(false);
    if (!r || !r.ok) return setErr(t.err);
    setOut(long ? cleanReport(r.reply).replace(/^## /gm, "") : cleanField(r.reply, a === "seo" ? 160 : 400));
  };

  if (!el || !pos) return null;
  return (
    <div ref={box} data-no-ai className="pointer-events-none fixed inset-0 z-[90]">
      <button
        type="button"
        aria-label={t.ai}
        title={t.title}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((o) => !o)}
        style={{ left: pos.x, top: pos.y }}
        className="pointer-events-auto absolute grid h-7 w-7 place-items-center rounded-full border border-[#B08D57]/60 bg-white/95 text-[#B08D57] shadow-sm transition hover:scale-110 dark:bg-[#17151A]/95"
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M4 20 14 10M14 10l2-6 2 6-6 2zM5 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 15l.7 1.3L21 17l-1.3.7L19 19l-.7-1.3L17 17l1.3-.7z" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <div
          style={{ left: Math.max(8, Math.min(pos.x - 280, innerWidth - 328)), top: Math.min(pos.y + 34, innerHeight - 340) }}
          className="pointer-events-auto absolute w-[320px] max-w-[calc(100vw-16px)] rounded-2xl border border-black/10 bg-white p-3 text-sm shadow-[0_20px_50px_-15px_rgba(0,0,0,0.4)] dark:border-white/15 dark:bg-[#17151A]"
          onMouseDown={(e) => e.preventDefault()}
        >
          <p className="mb-2 text-[10px] tracking-[0.2em] text-[#B08D57] uppercase">{t.title}</p>
          <div className="grid grid-cols-3 gap-1.5">
            {(["write", "improve", "shorter", "longer", "fix", "seo", ...(["pl", "en", "it"] as const).filter((x) => x !== lang)] as Act[]).map((a) => (
              <button key={a} type="button" disabled={busy || (a !== "write" && a !== "seo" && !el.value.trim())} onClick={() => void run(a)} className="min-h-9 rounded-lg border border-black/10 px-1.5 text-[11.5px] leading-tight disabled:opacity-35 dark:border-white/15">{t[a]}</button>
            ))}
          </div>
          {busy && <p className="mt-3 animate-pulse text-xs opacity-70">{t.busy}</p>}
          {err && <p className="mt-3 text-xs text-red-600">{err}</p>}
          {out && (
            <>
              <div className="mt-3 max-h-48 overflow-auto rounded-lg bg-black/[0.04] p-2.5 text-[13px] leading-relaxed whitespace-pre-wrap dark:bg-white/5">{out}</div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <button type="button" className="min-h-9 rounded-lg bg-[#17151A] text-[12px] text-white dark:bg-[#C6A15B] dark:text-[#111014]" onClick={() => { setValue(el, out); setOpen(false); setOut(""); el.focus(); }}>{t.use}</button>
                <button type="button" className="min-h-9 rounded-lg border border-black/10 text-[12px] dark:border-white/15" onClick={() => { setValue(el, `${el.value}${el.value && el instanceof HTMLTextAreaElement ? "\n\n" : " "}${out}`); setOpen(false); setOut(""); el.focus(); }}>{t.add}</button>
                <button type="button" className="min-h-9 rounded-lg border border-black/10 text-[12px] dark:border-white/15" onClick={() => last.current && void run(last.current)}>{t.again}</button>
                <button type="button" className="min-h-9 rounded-lg border border-black/10 text-[12px] dark:border-white/15" onClick={() => { setOut(""); setOpen(false); }}>{t.cancel}</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
