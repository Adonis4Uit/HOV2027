"use client";
// G49 (switch «unclear»): «I don't understand this». With the mouse: select the words and a small button appears. With the finger: the button at the end of the page, then a tap on the passage.
// The passage goes to Admin › Help centre › Unclear passages, together with an optional line of hers.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

const WHERE = /^\/(hovapp\/)?(venus|matrix|tarot|numerology|numbers|astrology|horoscope|calculators?|care|journal|help|shipping|wardrobe|scanner|zine|legal|readings|my-matrix|reports|moon|mars|mercury|jupiter|returns|houses|library|couture|year|months|sun-rising|days?|number-|matrix-|chart|evening)/;
const BLOCK = "p, li, dd, dt, blockquote, h2, h3, h4, figcaption, td", clean = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 700);
const OUT = "input, textarea, select, [contenteditable], [data-nounclear], [data-noprint], nav, dialog";

export function Unclear({ app }: { app?: boolean }) {
  const t = useTranslations("Unclear"), on = useFeature("unclear"), path = usePathname(), [pill, setPill] = useState<{ x: number; y: number; q: string } | null>(null), [pick, setPick] = useState(false), [q, setQ] = useState(""), ok = on && WHERE.test(path);
  useEffect(() => { setPill(null); setPick(false); setQ(""); }, [path]);
  useEffect(() => {
    if (!ok) return; let id = 0;
    const read = () => { clearTimeout(id); id = window.setTimeout(() => {
      const s = getSelection(), text = clean(s?.toString() ?? ""), el = s?.anchorNode instanceof Element ? s.anchorNode : s?.anchorNode?.parentElement;
      if (!s || s.isCollapsed || text.length < 4 || !el?.closest("main") || el.closest(OUT) || !matchMedia("(pointer: fine)").matches) return setPill(null);
      const r = s.getRangeAt(0).getBoundingClientRect(); setPill({ x: Math.min(innerWidth - 110, Math.max(110, r.left + r.width / 2)), y: r.bottom + 10 > innerHeight - 60 ? r.top - 58 : r.bottom + 10, q: text });
    }, 260); }, off = () => setPill(null);
    document.addEventListener("selectionchange", read); addEventListener("scroll", off, { passive: true });
    return () => { clearTimeout(id); document.removeEventListener("selectionchange", read); removeEventListener("scroll", off); };
  }, [ok]);
  useEffect(() => {
    if (!pick) return; const root = document.documentElement; root.setAttribute("data-picktext", "");
    let hot: Element | null = null; const light = (e: Element | null) => { if (e === hot) return; hot?.removeAttribute("data-hot"); hot = e; e?.setAttribute("data-hot", ""); };
    const find = (n: EventTarget | null) => { const e = (n as Element | null)?.closest?.(BLOCK) ?? null; return e && e.closest("main") && !e.closest(OUT) && clean((e as HTMLElement).innerText).length > 3 ? e : null; };
    const over = (e: PointerEvent) => light(find(e.target)), key = (e: KeyboardEvent) => { if (e.key === "Escape") setPick(false); };
    const click = (e: MouseEvent) => { if ((e.target as Element).closest?.("[data-pickbar]")) return; e.preventDefault(); e.stopImmediatePropagation(); const el = find(e.target); if (el) { setQ(clean((el as HTMLElement).innerText)); setPick(false); } };
    addEventListener("pointerover", over); addEventListener("click", click, true); addEventListener("keydown", key);
    return () => { light(null); root.removeAttribute("data-picktext"); removeEventListener("pointerover", over); removeEventListener("click", click, true); removeEventListener("keydown", key); };
  }, [pick]);
  if (!ok) return null;
  return <>
    <aside data-noprint className={cn("[body:has([data-lost])_&]:hidden", app ? "px-5 pt-6" : "mx-auto max-w-[1440px] hov-x pt-6")}><button type="button" onClick={() => { setPick(true); track("unclear.pick"); }} className="min-h-12 text-left text-[16.5px] leading-snug underline decoration-gold decoration-dotted underline-offset-[6px] hover:text-gold">{t("open")}</button></aside>
    {pill && createPortal(<button type="button" data-nounclear onPointerDown={(e) => e.preventDefault()} onClick={() => { setQ(pill.q); setPill(null); }} style={{ left: pill.x, top: pill.y }} className="fixed z-[95] min-h-12 -translate-x-1/2 rounded-full bg-[#17101A] px-6 text-[16px] whitespace-nowrap text-[#F5EEE1] shadow-[0_14px_34px_-12px_rgba(0,0,0,.6)] ring-1 ring-[#C9A46A]/60 hover:ring-[#C9A46A]">{t("pill")}</button>, document.body)}
    {pick && createPortal(<div data-pickbar role="status" className="fixed inset-x-0 bottom-0 z-[95] flex items-center justify-between gap-4 bg-[#17101A] px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-[#F5EEE1] sm:justify-center sm:gap-8"><p className="text-[17px] leading-snug">{t("tap")}</p><button type="button" onClick={() => setPick(false)} className="min-h-12 shrink-0 rounded-full border border-white/35 px-5 text-[16px]">{t("cancel")}</button></div>, document.body)}
    {q && <Ask q={q} path={path} onClose={() => setQ("")} />}
  </>;
}

function Ask({ q, path, onClose }: { q: string; path: string; onClose: () => void }) {
  const t = useTranslations("Unclear"), locale = useLocale(), dlg = useRef<HTMLDialogElement>(null), [why, setWhy] = useState(""), [st, setSt] = useState<"" | "busy" | "done" | "bad">("");
  useEffect(() => { const d = dlg.current; if (d && !d.open) d.showModal(); }, []);
  const send = async () => { setSt("busy"); const { data, error } = await (supabaseBrowser().rpc("mark_unclear" as never, { p_page: path.toLowerCase().replace(/[^a-z0-9/_-]/g, "").slice(0, 160), p_passage: q, p_why: why.trim() || null, p_locale: locale } as never) as unknown as Promise<{ data: boolean | null; error: unknown }>); if (!error && data) { track("unclear.send"); setSt("done"); } else setSt("bad"); };
  return (
    <dialog ref={dlg} data-nounclear onClose={onClose} onClick={(e) => { if (e.target === dlg.current) dlg.current?.close(); }} aria-label={t("title")} className="m-0 mx-auto mt-auto w-full max-w-[560px] rounded-t-[26px] bg-[#FBF6EE] p-0 text-[#2A1A20] backdrop:bg-black/55 sm:my-auto sm:rounded-[26px]">
      <div className="p-6 pb-[calc(1.6rem+env(safe-area-inset-bottom))] sm:p-9"><div className="flex items-start justify-between gap-4"><h2 className="font-display text-[clamp(1.8rem,5vw,2.4rem)] leading-tight">{t(st === "done" ? "thanks" : "title")}</h2><button type="button" onClick={() => dlg.current?.close()} aria-label={t("close")} className="-mt-1 -mr-2 grid h-11 w-11 shrink-0 place-items-center"><Icon name="close" className="h-5 w-5" /></button></div>
        {st === "done" ? <p role="status" className="mt-4 text-[17px] leading-relaxed">{t("thanksX")}</p> : <>
          <blockquote className="mt-5 max-h-44 overflow-y-auto border-l-2 border-[#B08D57] pl-5 text-[17px] leading-relaxed">{q}</blockquote>
          <label className="mt-6 block text-[16.5px]">{t("why")}<textarea rows={3} maxLength={500} value={why} onChange={(e) => setWhy(e.target.value)} className="mt-2.5 block w-full rounded-[16px] border border-[#2A1A20]/25 bg-transparent px-4 py-3 text-[17px] leading-relaxed outline-none focus:border-[#B08D57]" /></label>
          <button type="button" disabled={st === "busy"} onClick={() => void send()} className="mt-5 min-h-13 rounded-full bg-[#7A1E4E] px-8 text-[17px] text-white disabled:opacity-60">{t("send")}</button>
          {st === "bad" && <p role="alert" className="mt-4 text-[16px] text-[#9B2C1F]">{t("bad")}</p>}
        </>}
      </div>
    </dialog>
  );
}
