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
/** Admin › Texts says more about its fields: what they are, their language, ideas fit for that kind of writing, the other languages. */
export type AiFieldInfo = { about: string; lang: Lang; ideas: { name: string; ask: string }[]; from: Partial<Record<Lang, string>> };
const infoOf = (el: Field): AiFieldInfo | null => { try { return el.dataset.ai ? (JSON.parse(el.dataset.ai) as AiFieldInfo) : null; } catch { return null; } };
const MORE: Record<Lang, { ideas: string; pick: string; from: Record<Lang, string>; keep: string }> = {
  pl: { ideas: "Pomysły na ten rodzaj tekstu", pick: "Dotknij tego, który Ci się podoba", from: { pl: "Przetłumacz z polskiego", en: "Przetłumacz z angielskiego", it: "Przetłumacz z włoskiego" }, keep: "Albo" },
  en: { ideas: "Ideas for this kind of text", pick: "Tap the one you like", from: { pl: "Translate from Polish", en: "Translate from English", it: "Translate from Italian" }, keep: "Or" },
  it: { ideas: "Idee per questo tipo di testo", pick: "Tocca quella che ti piace", from: { pl: "Traduci dal polacco", en: "Traduci dall'inglese", it: "Traduci dall'italiano" }, keep: "Oppure" },
};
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
  const [three, setThree] = useState<string[]>([]);
  const last = useRef<{ a: Act; own?: string; tr?: Lang } | null>(null);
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

  // On a phone the helper is a sheet at the bottom: the field goes to the top of the screen, so both are in sight.
  useEffect(() => {
    if (!open || !el || innerWidth >= 640) return;
    const old = document.body.style.paddingBottom; // room under the last field of the page
    document.body.style.paddingBottom = "58dvh";
    const r = el.getBoundingClientRect(), y = 96;
    if (r.top < y || Math.min(r.bottom, r.top + 160) > innerHeight * 0.44) scrollBy({ top: r.top - y, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    return () => { document.body.style.paddingBottom = old; };
  }, [open, el]);

  // Admin › Texts has its own button that opens the helper on a field.
  useEffect(() => {
    document.documentElement.dataset.aiHelper = "1";
    const on = (e: Event) => { const f = (e as CustomEvent<Field>).detail; f.focus({ preventScroll: true }); setEl(f); place(f); setOut(""); setThree([]); setErr(""); setOpen(true); };
    addEventListener("hov-ai-field", on);
    return () => { delete document.documentElement.dataset.aiHelper; removeEventListener("hov-ai-field", on); };
  }, [place]);

  const run = async (a: Act, own?: string, tr?: Lang) => {
    if (!el) return;
    last.current = { a, own, tr };
    const info = infoOf(el), into = info?.lang ?? lang, many = own === "THREE";
    setThree([]);
    setBusy(true);
    setErr("");
    setOut("");
    const cur = el.value.trim();
    const long = el instanceof HTMLTextAreaElement;
    const ask: Record<Act, string> = {
      write: `Write the text for this field of the House of Venus dashboard, in ${LANG_NAME[into]}. ${long ? "A few short paragraphs at most." : "One line, short."}${cur ? ` Start from this draft: """${cur.slice(0, 3000)}"""` : ""}`,
      improve: `Rewrite this text in a more elegant, warm and clear style, same language, same meaning: """${cur.slice(0, 6000)}"""`,
      shorter: `Make this text about half as long, same language, keep the key facts: """${cur.slice(0, 6000)}"""`,
      longer: `Make this text richer and about 50% longer, same language, invent no facts: """${cur.slice(0, 4000)}"""`,
      fix: `Fix spelling, grammar and punctuation of this text, same language, change nothing else: """${cur.slice(0, 6000)}"""`,
      seo: `Write an SEO meta description (max 155 characters) in ${LANG_NAME[into]} for this page${cur ? `, from this text: """${cur.slice(0, 3000)}"""` : ""}.`,
      pl: `Translate into Polish, keep line breaks: """${cur.slice(0, 6000)}"""`,
      en: `Translate into English, keep line breaks: """${cur.slice(0, 6000)}"""`,
      it: `Translate into Italian, keep line breaks: """${cur.slice(0, 6000)}"""`,
    };
    const sys = `You help the team of House of Venus fill in their dashboard. Answer with the text only: no quotes around it, no title, no explanation, no markdown, no emojis.\n${info ? `${info.about}\nThe text is in ${LANG_NAME[into]}: answer in ${LANG_NAME[into]}. Keep every mark like {name} or <b>…</b> exactly as it is. Never name «AI».` : contextOf(el)}`;
    const say = tr ? `Translate into ${LANG_NAME[into]}, keep line breaks and every mark like {name} or <b>: """${(info?.from[tr] ?? "").slice(0, 6000)}"""`
      : many ? `Give three different versions of this text, each on its own line, without numbers or dashes: """${cur.slice(0, 1500)}"""`
      : own ? `${own} Answer in the same language. Text: """${cur.slice(0, 6000)}"""` : ask[a];
    const r = await askAi(tr || a === "pl" || a === "en" || a === "it" ? "translate" : "write", [{ role: "user", content: say }], lang, undefined, { system: sys, plain: true, place: "text", maxTokens: long ? 1800 : 300 }).catch(() => null);
    setBusy(false);
    if (!r || !r.ok) return setErr(t.err);
    if (many) return setThree(r.reply.split("\n").map((x) => cleanField(x.replace(/^\s*(\d+[.)]|[-•*])\s*/, ""), 400)).filter(Boolean).slice(0, 3));
    setOut(long ? cleanReport(r.reply).replace(/^## /gm, "") : cleanField(r.reply, a === "seo" ? 160 : 400));
  };

  if (!el || !pos) return null;
  const extra = infoOf(el);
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
          style={innerWidth < 640 ? { left: 8, right: 8, bottom: 8 } : { left: Math.max(8, Math.min(pos.x - 280, innerWidth - 328)), top: Math.max(8, Math.min(pos.y + 34, innerHeight - (extra ? 480 : 340))) }}
          className="pointer-events-auto absolute max-h-[54dvh] overflow-y-auto overscroll-contain sm:max-h-[min(560px,calc(100dvh-16px))] sm:w-[320px] rounded-2xl border border-black/10 bg-white p-3 text-sm shadow-[0_20px_50px_-15px_rgba(0,0,0,0.4)] dark:border-white/15 dark:bg-[#17151A]"
          onMouseDown={(e) => e.preventDefault()}
        >
          <p className="mb-2 text-[13px] font-medium text-[#8A6A33] dark:text-[#C6A15B]">{t.title}</p>
          {extra && extra.ideas.length > 0 && (
            <div className="mb-2.5">
              <p className="mb-1.5 text-[13px] font-medium">{MORE[lang].ideas}</p>
              <div className="flex flex-wrap gap-1.5">
                {extra.ideas.map((x) => <button key={x.name} type="button" disabled={busy || !el.value.trim()} onClick={() => void run("improve", x.ask)} className="min-h-10 rounded-full border border-[#B08D57]/60 bg-[#B08D57]/10 px-3 text-[13px] leading-tight disabled:opacity-35">{x.name}</button>)}
              </div>
            </div>
          )}
          {extra && (
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {(["pl", "en", "it"] as const).filter((x) => x !== extra.lang && extra.from[x]?.trim()).map((x) => <button key={x} type="button" disabled={busy} onClick={() => void run("improve", undefined, x)} className="min-h-10 rounded-full border border-black/15 px-3 text-[13px] leading-tight disabled:opacity-35 dark:border-white/20">{MORE[lang].from[x]}</button>)}
            </div>
          )}
          <div className="grid grid-cols-3 gap-1.5">
            {(["write", "improve", "shorter", "longer", "fix", "seo", ...(extra ? [] : (["pl", "en", "it"] as const).filter((x) => x !== lang))] as Act[]).filter((x) => !extra || x !== "seo").map((a) => (
              <button key={a} type="button" disabled={busy || (a !== "write" && a !== "seo" && !el.value.trim())} onClick={() => void run(a)} className="min-h-9 rounded-lg border border-black/10 px-1.5 text-[11.5px] leading-tight disabled:opacity-35 dark:border-white/15">{t[a]}</button>
            ))}
          </div>
          {busy && <p className="mt-3 animate-pulse text-xs opacity-70">{t.busy}</p>}
          {err && <p className="mt-3 text-xs text-red-600">{err}</p>}
          {three.length > 0 && (
            <div className="mt-3 space-y-1.5">
              <p className="text-[13px] opacity-70">{MORE[lang].pick}</p>
              {three.map((x) => <button key={x} type="button" onClick={() => { setValue(el, x); setOpen(false); setThree([]); el.focus(); }} className="block min-h-11 w-full rounded-lg border border-black/10 px-3 py-2 text-left text-[14px] leading-snug hover:border-[#B08D57] dark:border-white/15">{x}</button>)}
            </div>
          )}
          {out && (
            <>
              <div className="mt-3 max-h-48 overflow-auto rounded-lg bg-black/[0.04] p-2.5 text-[13px] leading-relaxed whitespace-pre-wrap dark:bg-white/5">{out}</div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <button type="button" className="min-h-9 rounded-lg bg-[#17151A] text-[12px] text-white dark:bg-[#C6A15B] dark:text-[#111014]" onClick={() => { setValue(el, out); setOpen(false); setOut(""); el.focus(); }}>{t.use}</button>
                <button type="button" className="min-h-9 rounded-lg border border-black/10 text-[12px] dark:border-white/15" onClick={() => { setValue(el, `${el.value}${el.value && el instanceof HTMLTextAreaElement ? "\n\n" : " "}${out}`); setOpen(false); setOut(""); el.focus(); }}>{t.add}</button>
                <button type="button" className="min-h-9 rounded-lg border border-black/10 text-[12px] dark:border-white/15" onClick={() => last.current && void run(last.current.a, last.current.own, last.current.tr)}>{t.again}</button>
                <button type="button" className="min-h-9 rounded-lg border border-black/10 text-[12px] dark:border-white/15" onClick={() => { setOut(""); setOpen(false); }}>{t.cancel}</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
