"use client";
// E20: the ready phrases of whoever is writing. It listens to every text field of the dashboard: «;wi» and a space write the phrase, while typing the ones that fit are shown; Tab takes the first.
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { phraseIn, phraseKey, PHRASES_MAX, STARTERS, usePhrases, type Phrase } from "@/lib/admin-phrases";
import { finder } from "@/lib/find";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { L3Field } from "./L3Field";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Field, inputClass } from "./ui";

type Loc = "pl" | "en" | "it";
type Box = HTMLTextAreaElement | HTMLInputElement;
const T = {
  pl: { title: "Moje gotowe zdania", lead: "W dowolnym polu tekstowym panelu napisz średnik i litery zdania, potem spację: całe zdanie pojawi się samo, w języku pola. Widzisz je tylko Ty.", key: "Litery (co najmniej dwie)", keyHelp: "Na przykład «wi»: piszesz ;wi i spację.", text: "Zdanie", add: "Nowe zdanie", save: "Zapisz", saved: "Zdania zapisane", local: "Zapisane tylko na tym urządzeniu", edit: "Popraw", del: "Usuń", put: "Wstaw", none: "Nie masz jeszcze żadnego zdania.", start: "Zacznij od czterech propozycji", find: "Szukaj zdania", close: "Zamknij", back: "Wróć do listy", twice: "Te litery ma już inne zdanie.", need: "Wpisz co najmniej dwie litery i zdanie.", nowhere: "Najpierw kliknij w pole, w którym chcesz pisać.", tab: "Tab wstawia pierwsze" },
  en: { title: "My ready phrases", lead: "In any text field of the dashboard type a semicolon and the letters of a phrase, then a space: the whole phrase appears by itself, in the language of the field. Only you see them.", key: "Letters (at least two)", keyHelp: "For example «wi»: you type ;wi and a space.", text: "Phrase", add: "New phrase", save: "Save", saved: "Phrases saved", local: "Saved only on this device", edit: "Edit", del: "Remove", put: "Insert", none: "You have no phrases yet.", start: "Begin with four suggestions", find: "Find a phrase", close: "Close", back: "Back to the list", twice: "Another phrase already has these letters.", need: "Enter at least two letters and the phrase.", nowhere: "First click in the field you want to write in.", tab: "Tab inserts the first" },
  it: { title: "Le mie frasi pronte", lead: "In qualsiasi campo di testo del pannello scrivi un punto e virgola e le lettere della frase, poi uno spazio: la frase intera arriva da sola, nella lingua del campo. Le vedi solo tu.", key: "Lettere (almeno due)", keyHelp: "Per esempio «wi»: scrivi ;wi e uno spazio.", text: "Frase", add: "Nuova frase", save: "Salva", saved: "Frasi salvate", local: "Salvate solo su questo dispositivo", edit: "Modifica", del: "Togli", put: "Inserisci", none: "Non hai ancora nessuna frase.", start: "Comincia con quattro proposte", find: "Cerca una frase", close: "Chiudi", back: "Torna all'elenco", twice: "Queste lettere le ha già un'altra frase.", need: "Scrivi almeno due lettere e la frase.", nowhere: "Prima tocca il campo in cui vuoi scrivere.", tab: "Tab inserisce la prima" },
};
export const PHRASES_NAME = { pl: "Zdania", en: "Phrases", it: "Frasi" };
/** Opens the list from anywhere (the writing desk, the panel editor). */
export const openPhrases = () => window.dispatchEvent(new Event("hov:phrases"));

const writable = (e: EventTarget | null): e is Box => (e instanceof HTMLTextAreaElement || (e instanceof HTMLInputElement && e.type === "text")) && !e.readOnly && !e.disabled && !e.closest("[data-no-phrases]");
/** Writes in the field as the keyboard would, so React sees it too. */
function write(el: Box, from: number, to: number, text: string) {
  const v = el.value, max = el.maxLength > 0 ? el.maxLength : Infinity, room = max - (v.length - (to - from)), s = text.slice(0, Math.max(0, room));
  Object.getOwnPropertyDescriptor(el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, "value")!.set!.call(el, v.slice(0, from) + s + v.slice(to));
  el.dispatchEvent(new Event("input", { bubbles: true })); el.focus(); el.setSelectionRange(from + s.length, from + s.length);
}
const langOf = (el: Box, L: Loc) => el.closest("[lang]")?.getAttribute("lang") || L;

export function AdminPhrases({ uid, first, lang: L }: { uid: string; first: unknown; lang: Loc }) {
  const t = T[L], toast = useToast(), { list, save } = usePhrases(uid, first), [hint, setHint] = useState<{ el: Box; from: number; to: number; found: Phrase[]; x: number; y: number; w: number } | null>(null), [open, setOpen] = useState(false), last = useRef<{ el: Box; at: number } | null>(null), lists = useRef(list), shown = useRef(hint);
  useEffect(() => { lists.current = list; }, [list]);
  useEffect(() => { shown.current = hint; }, [hint]);
  const take = useCallback((h: NonNullable<typeof hint>, p: Phrase) => { setHint(null); write(h.el, h.from, h.to, phraseIn(p, langOf(h.el, L))); }, [L]);
  useEffect(() => {
    let busy = false;
    const look = (e: Event) => {
      const el = e.target; if (busy || !writable(el) || !lists.current.length) return;
      const at = el.selectionStart ?? 0, m = /(^|[\s(«„"“'])(;([a-z0-9]{0,10}))(\s?)$/i.exec(el.value.slice(Math.max(0, at - 14), at));
      if (!m) { setHint(null); return; }
      const k = m[3]!.toLowerCase(), end = at - m[4]!.length, from = end - m[2]!.length;
      if (m[4]) { setHint(null); const p = lists.current.find((x) => x.k === k); if (p) { busy = true; write(el, from, end, phraseIn(p, langOf(el, L))); el.setSelectionRange((el.selectionStart ?? 0) + m[4].length, (el.selectionStart ?? 0) + m[4].length); busy = false; } return; }
      const found = lists.current.filter((x) => x.k.startsWith(k)).slice(0, 5); if (!found.length) { setHint(null); return; }
      const r = el.getBoundingClientRect(), vv = window.visualViewport, h = 46 * found.length + 34, top = Math.min(r.bottom + 6, (vv ? vv.offsetTop + vv.height : innerHeight) - h - 10), w = Math.min(460, innerWidth - 24);
      setHint({ el, from, to: at, found, x: Math.min(Math.max(12, r.left), innerWidth - w - 12), y: Math.max(8, top), w });
    };
    const key = (e: KeyboardEvent) => { const h = shown.current; if (!h) return; if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); take(h, h.found[0]!); } else if (e.key === "Escape") { e.stopPropagation(); setHint(null); } };
    const leave = (e: FocusEvent) => { if (writable(e.target)) { last.current = { el: e.target, at: e.target.selectionStart ?? e.target.value.length }; setHint(null); } };
    const ask = () => setOpen(true), gone = () => setHint(null);
    document.addEventListener("input", look); document.addEventListener("keydown", key, true); document.addEventListener("focusout", leave); window.addEventListener("hov:phrases", ask); window.addEventListener("scroll", gone, true);
    return () => { document.removeEventListener("input", look); document.removeEventListener("keydown", key, true); document.removeEventListener("focusout", leave); window.removeEventListener("hov:phrases", ask); window.removeEventListener("scroll", gone, true); };
  }, [L, take]);
  // The search of the dashboard opens it by address.
  const path = usePathname();
  useEffect(() => { if (new URLSearchParams(location.search).get("phrases")) setOpen(true); }, [path]);
  const insert = (p: Phrase) => { const h = last.current; setOpen(false); if (!h || !h.el.isConnected) { toast(t.nowhere, "error"); return; } setTimeout(() => write(h.el, h.at, h.at, `${h.at && !/\s$/.test(h.el.value.slice(0, h.at)) ? " " : ""}${phraseIn(p, langOf(h.el, L))}`), 30); };
  return (
    <>
      {hint && (
        <div className="fixed z-[120] overflow-hidden rounded-xl border border-black/10 bg-white shadow-2xl dark:border-white/15 dark:bg-[#1c191f]" style={{ left: hint.x, top: hint.y, width: hint.w }}>
          {hint.found.map((p) => <button key={p.k} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => take(hint, p)} className="flex h-[46px] w-full items-center gap-3 px-3.5 text-left text-[14px] hover:bg-black/5 dark:hover:bg-white/8"><b className="w-12 shrink-0 font-medium text-[#8A6A33] dark:text-[#e6c98c]">;{p.k}</b><span className="truncate">{phraseIn(p, langOf(hint.el, L))}</span></button>)}
          <p className="border-t border-black/8 px-3.5 py-1.5 text-[13px] text-black/55 dark:border-white/10 dark:text-white/55">{t.tab}</p>
        </div>
      )}
      {open && <PhraseBook L={L} list={list} insert={last.current?.el.isConnected ? insert : undefined} onClose={() => setOpen(false)} save={async (v) => { const ok = await save(v); toast(ok ? t.saved : t.local, "ok"); }} />}
    </>
  );
}

/** The same list as a page (the astrologer's panel). */
export function PhrasePage({ uid, first, lang: L }: { uid: string; first: unknown; lang: Loc }) {
  const t = T[L], toast = useToast(), { list, save } = usePhrases(uid, first);
  return <PhraseBook page L={L} list={list} onClose={() => {}} save={async (v) => { const ok = await save(v); toast(ok ? t.saved : t.local, "ok"); }} />;
}

function PhraseBook({ L, list, save, insert, onClose, page }: { page?: boolean; L: Loc; list: Phrase[]; save: (v: Phrase[]) => Promise<void>; insert?: (p: Phrase) => void; onClose: () => void }) {
  const t = T[L], box = useRef<HTMLDialogElement>(null), [q, setQ] = useState(""), [ed, setEd] = useState<{ i: number; k: string; t: Phrase["t"] } | null>(null), hit = finder(q), key = phraseKey(ed?.k ?? ""), some = !!ed && Object.values(ed.t).some((x) => x?.trim());
  useEffect(() => { const d = box.current; if (d && !d.open) d.showModal(); }, []);
  const twice = !!ed && list.some((p, i) => i !== ed.i && p.k === key), shown = list.map((p, i) => ({ p, i })).filter(({ p }) => !hit || hit(`${p.k} ${Object.values(p.t).join(" ")}`));
  const put = async () => { if (!ed) return; const p: Phrase = { k: key, t: ed.t }; await save(ed.i < 0 ? [...list, p] : list.map((x, i) => (i === ed.i ? p : x))); setEd(null); };
  return (
    <Frame page={page} box={box} data-no-phrases onClose={onClose} onClick={(e) => { if (e.target === box.current) box.current?.close(); }} aria-label={t.title} className="m-auto max-h-[92dvh] w-[min(720px,calc(100vw-24px))] overflow-y-auto rounded-2xl bg-white p-0 text-[#17151A] shadow-2xl backdrop:bg-black/50 dark:bg-[#17151A] dark:text-[#EDE8E0]">
      <div className="p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4"><h2 className="font-display text-[1.7rem] leading-tight">{t.title}</h2>{!page && <button type="button" onClick={() => box.current?.close()} aria-label={t.close} className="-mt-1 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><Icon name="close" className="h-5 w-5" /></button>}</div>
        {ed ? (
          <div className="mt-5 space-y-5">
            <Field label={t.key} help={t.keyHelp}><input value={ed.k} maxLength={12} autoFocus onChange={(e) => setEd({ ...ed, k: e.target.value })} className={cn(inputClass, "max-w-48")} /></Field>
            {twice && <p role="alert" className="text-[14px] text-red-700 dark:text-red-300">{t.twice}</p>}
            <L3Field label={t.text} value={ed.t} onChange={(v) => setEd({ ...ed, t: v })} about="a ready phrase the team writes to customers" rows={4} max={1500} />
            <div className="flex flex-wrap gap-2.5"><button type="button" disabled={key.length < 2 || !some || twice} onClick={() => void put()} className={btnPrimary}>{t.save}</button><button type="button" onClick={() => setEd(null)} className={btnGhost}>{t.back}</button>{ed.i >= 0 && <button type="button" onClick={() => { void save(list.filter((_, i) => i !== ed.i)); setEd(null); }} className={cn(btnDanger, "sm:ml-auto")}>{t.del}</button>}</div>
            {(key.length < 2 || !some) && <p className="text-[14px] text-black/60 dark:text-white/60">{t.need}</p>}
          </div>
        ) : (
          <>
            <p className="mt-2 text-[15px] leading-relaxed text-black/70 dark:text-white/70">{t.lead}</p>
            {list.length > 6 && <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.find} aria-label={t.find} className={cn(inputClass, "mt-4")} />}
            {list.length ? <ul className="mt-4 divide-y divide-black/8 border-y border-black/8 dark:divide-white/10 dark:border-white/10">{shown.map(({ p, i }) => (
              <li key={p.k} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3.5"><b className="w-14 shrink-0 text-[15px] font-medium text-[#8A6A33] dark:text-[#e6c98c]">;{p.k}</b><span className="min-w-0 flex-1 basis-56 text-[15px] leading-relaxed">{phraseIn(p, L)}</span><span className="ml-auto flex shrink-0 gap-1">{insert && <button type="button" onClick={() => { box.current?.close(); insert(p); }} className="min-h-10 px-2.5 text-[14px] underline underline-offset-4">{t.put}</button>}<button type="button" onClick={() => setEd({ i, k: p.k, t: p.t })} className="min-h-10 px-2.5 text-[14px] underline underline-offset-4">{t.edit}</button></span></li>
            ))}</ul> : <p className="mt-5 text-[15px]">{t.none}</p>}
            <div className="mt-5 flex flex-wrap gap-2.5">{list.length < PHRASES_MAX && <button type="button" onClick={() => setEd({ i: -1, k: "", t: {} })} className={btnPrimary}>{t.add}</button>}{!list.length && <button type="button" onClick={() => void save(STARTERS)} className={btnGhost}>{t.start}</button>}</div>
          </>
        )}
      </div>
    </Frame>
  );
}
function Frame({ page, box, children, ...p }: { page?: boolean; box: React.RefObject<HTMLDialogElement | null> } & React.ComponentProps<"dialog">) {
  return page ? <div data-no-phrases className="max-w-3xl [&_h2]:text-[clamp(2.2rem,6vw,3.4rem)] [&_h2]:leading-none [&>div]:!p-0">{children}</div> : <dialog ref={box} {...p}>{children}</dialog>;
}
