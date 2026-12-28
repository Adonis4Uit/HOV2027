"use client";
/** N95: who is reading the cards. For the client only: the face in the header opens the card of the person, and a small greeting comes in the first time she sits down. */
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { StaffFace } from "@/components/team/Staff";
import { cn } from "@/lib/cn";
import type { LiveView } from "@/lib/live";
import { bioOf, pageOf, titlesOf } from "@/lib/staff";

type R = NonNullable<LiveView["reader"]>;
const MET = "hov.live.met";

function Card({ r, here, onClose }: { r: R; here: boolean; onClose: () => void }) {
  const t = useTranslations("LiveTable"), lang = useLocale(), shut = useRef<HTMLButtonElement>(null), end = useRef(onClose), titles = titlesOf(r, lang), bio = bioOf(r, lang), page = pageOf(r); end.current = onClose;
  useEffect(() => { shut.current?.focus({ preventScroll: true }); const k = (e: KeyboardEvent) => { if (e.key === "Escape") end.current(); }, o = document.body.style.overflow; document.addEventListener("keydown", k); document.body.style.overflow = "hidden"; return () => { document.removeEventListener("keydown", k); document.body.style.overflow = o; }; }, []);
  return createPortal(
    <div className="hov-sheet-veil fixed inset-0 z-[130] grid items-end bg-black/70 sm:place-items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal aria-label={r.name} onClick={(e) => e.stopPropagation()} className="hov-write-in relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-[30px] bg-[#1d0e19] px-6 pt-10 pb-[calc(1.6rem+env(safe-area-inset-bottom))] text-center text-[#FBF3E8] sm:max-w-[30rem] sm:rounded-[30px] sm:px-10 sm:pb-9">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(60%_90%_at_50%_0%,rgba(232,194,122,.26),transparent_72%)]" />
        <button ref={shut} type="button" onClick={onClose} aria-label={t("close")} className="absolute top-3 right-3 z-10 grid h-12 w-12 place-items-center rounded-full hover:bg-white/10"><Icon name="close" className="h-5 w-5" /></button>
        <div className="hov-who relative mx-auto h-36 w-36"><i aria-hidden /><StaffFace c={r} className="h-full w-full text-[3.6rem] ring-2 ring-[#E8C27A] ring-offset-[6px] ring-offset-[#1d0e19]" /></div>
        <p className="mt-7 font-display text-[2.1rem] leading-[1.05] text-balance">{r.name}</p>
        {!!titles.length && <p className="mt-2 text-[16.5px] leading-snug text-[#E8C27A]">{titles.join(" · ")}</p>}
        {here && <p className="mt-3 flex items-center justify-center gap-2.5 text-[16px]"><span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[#6FCF97]" />{t("who.now")}</p>}
        {bio && <p className="mt-5 text-[17px] leading-relaxed whitespace-pre-line text-white/90">{bio}</p>}
        {page && <a href={`/${lang}${page}`} target="_blank" rel="noopener" className="mt-5 inline-flex min-h-12 items-center text-[17px] text-[#E8C27A] underline underline-offset-[6px]">{t("who.page")}</a>}
        <p className="mt-5 text-[16px] leading-relaxed text-white/75">{t("who.by")}</p>
      </div>
    </div>, document.body);
}

/** In the header: the face, who it is, and the way to know more. */
export function WhoReads({ v, here, writing, open: may, greet = true, ask = 0 }: { /** The small greeting; not needed when the large one is on (LiveNews). */ greet?: boolean; /** Grows when the card is asked for from elsewhere. */ ask?: number; v: LiveView; here: boolean; writing: boolean; /** Allowed by the administration. */ open: boolean }) {
  const t = useTranslations("LiveTable"), r = v.reader, [open, setOpen] = useState(false), [hello, setHello] = useState(false), over = v.status === "done" || v.status === "closed";
  // The greeting: once for each table, and never on a table that is over.
  useEffect(() => { if (!r || !may || !here || over || !greet) return; try { if (sessionStorage.getItem(MET) === v.code) return; sessionStorage.setItem(MET, v.code); } catch { /* storage closed: it comes again, no harm */ } setHello(true); const id = setTimeout(() => setHello(false), 11000); return () => clearTimeout(id); }, [!!r, may, here, over, v.code]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ask) setOpen(true); }, [ask]);
  if (!r) return null;
  const face = <StaffFace c={r} className={cn("h-full w-full ring-2 transition-shadow duration-500", writing ? "ring-[#E8C27A]" : "ring-white/20")} />;
  return (<>
    {may ? <button type="button" onClick={() => { setHello(false); setOpen(true); }} aria-label={`${r.name}: ${t("who.see")}`} title={t("who.see")} className={cn("hov-who relative h-12 w-12 shrink-0", writing && "is-writing")}><i aria-hidden />{face}<span aria-hidden className="absolute -right-1 -bottom-1 grid h-5 w-5 place-items-center rounded-full bg-[#F0D9A4] font-display text-[14px] leading-none text-[#3a1a2c] italic">i</span></button> : <span className="h-11 w-11 shrink-0">{face}</span>}
    {hello && !open && <div role="status" className="hov-hello absolute inset-x-3 top-[calc(100%+0.5rem)] z-40 flex items-center gap-4 rounded-[24px] bg-[#F6ECDD] p-4 text-[#2a1423] shadow-[0_24px_60px_rgba(0,0,0,.5)] sm:left-6 sm:right-auto sm:w-[27rem]">
      <StaffFace c={r} className="h-16 w-16" /><div className="min-w-0 flex-1"><p className="text-[15px] leading-snug">{t("who.meet")}</p><p className="font-display text-[1.45rem] leading-tight">{r.name}</p><button type="button" onClick={() => { setHello(false); setOpen(true); }} className="min-h-11 text-[16px] underline underline-offset-4">{t("who.see")}</button></div>
      <button type="button" onClick={() => setHello(false)} aria-label={t("close")} className="grid h-11 w-11 shrink-0 place-items-center self-start rounded-full hover:bg-black/8"><Icon name="close" className="h-4 w-4" /></button></div>}
    {open && <Card r={r} here={here && !over} onClose={() => setOpen(false)} />}
  </>);
}
