"use client";
/** N91 (26/12): «Save as PDF» asks first how: with the pictures (bands, spread, cards) or only the words. The same button prints. */
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useUiMedia } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import type { TarotPdf } from "@/lib/pdf/tarot-pdf";
import { ROOM_BTN, ROOM_GHOST } from "./kit";

type Data = Omit<TarotPdf, "album" | "bands" | "open" | "lang" | "t">;
export function TarotPdfButton({ data, main, skin, className }: { /** What goes in; when it has to be read first, a function. Null = it could not be read. */ data: Data | (() => Promise<Data | null>); main?: boolean; /** Look of the button on a page that is not the room. */ skin?: string; className?: string }) {
  const t = useTranslations("TarotRoom"), lang = useLocale(), top = useUiMedia("tarot.top"), bottom = useUiMedia("tarot.bottom"), [open, setOpen] = useState(false), [busy, setBusy] = useState(""), [bad, setBad] = useState(false), box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  const make = async (album: boolean, print: boolean) => {
    setBusy(`${album}${print}`); setBad(false);
    const w = print ? window.open("", "_blank") : null; if (w) w.document.write(`<p style="font:16px sans-serif;padding:24px">${t("pdfBusy")}</p>`);
    try {
      const [{ tarotPdf }, d] = await Promise.all([import("@/lib/pdf/tarot-pdf"), typeof data === "function" ? data() : data]); if (!d) throw new Error("reading");
      await tarotPdf({ ...d, album, lang, bands: { top, bottom }, open: w, t: (k, v) => t(k as "pdf", v as never) }); setOpen(false);
    } catch { w?.close(); setBad(true); } finally { setBusy(""); }
  };
  const row = (album: boolean) => (
    <div className="rounded-[20px] border border-white/20 p-5">
      <div className="flex items-center gap-5">
        <span aria-hidden className="flex h-[92px] w-[68px] shrink-0 flex-col gap-1.5 overflow-hidden rounded-[5px] bg-[#FBF5EA] p-1.5">
          {album ? <><span className="-mx-1.5 -mt-1.5 h-5 bg-[linear-gradient(90deg,#33102a,#7a2a58,#33102a)]" /><span className="flex justify-center gap-1">{[0, 1, 2].map((i) => <span key={i} className="h-4 w-2.5 rounded-[1px] bg-[#C9A46A]" />)}</span>{[0, 1].map((i) => <span key={i} className="flex gap-1"><span className="h-4.5 w-3 rounded-[1px] bg-[#5a1c40]" /><span className="flex-1 space-y-1 pt-0.5"><span className="block h-px bg-[#2A1A20]/60" /><span className="block h-px bg-[#2A1A20]/60" /><span className="block h-px bg-[#2A1A20]/60" /></span></span>)}</> : <span className="space-y-[7px] px-0.5 pt-1.5"><span className="block h-1 w-2/3 bg-[#2A1A20]" />{[0, 1, 2, 3, 4, 5, 6].map((i) => <span key={i} className="block h-px bg-[#2A1A20]/60" />)}</span>}
        </span>
        <span className="min-w-0"><span className="block font-display text-[1.55rem] leading-tight">{t(album ? "pdfC.album" : "pdfC.text")}</span><span className="mt-1.5 block text-[16px] leading-snug text-white/80">{t(album ? "pdfC.albumD" : "pdfC.textD")}</span></span>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" disabled={!!busy} onClick={() => void make(album, false)} className={cn(ROOM_BTN, "px-4")}>{busy === `${album}false` ? t("pdfBusy") : t("pdfC.save")}</button>
        <button type="button" disabled={!!busy} onClick={() => void make(album, true)} className={cn(ROOM_GHOST, "px-4")}>{busy === `${album}true` ? t("pdfBusy") : t("pdfC.print")}</button>
      </div>
    </div>
  );
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cn(skin ?? (main ? ROOM_BTN : ROOM_GHOST), className)}><Icon name="journal" className="h-4 w-4" />{t("pdf")}</button>
      <dialog ref={box} aria-label={t("pdfC.ask")} onClose={() => setOpen(false)} onKeyDown={(e) => e.stopPropagation()} onClick={(e) => { if (e.target === box.current) setOpen(false); }} className="m-auto max-h-[92dvh] w-[min(560px,calc(100vw-1.5rem))] overflow-y-auto rounded-[26px] border border-[#C9A46A]/50 bg-[#21101c] p-0 text-left text-[#F3E9DD] backdrop:bg-black/70">
        <div className="p-5 sm:p-8">
          <div className="flex items-start justify-between gap-4"><h2 className="font-display text-[clamp(1.8rem,5vw,2.4rem)] leading-tight">{t("pdfC.ask")}</h2><button type="button" data-over={open || undefined} onClick={() => setOpen(false)} aria-label={t("pdfC.close")} className="-mt-1 -mr-2 grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-white/10"><Icon name="close" className="h-5 w-5" /></button></div>
          <div className="mt-6 space-y-4">{row(true)}{row(false)}</div>
          {bad && <p role="alert" className="mt-5 text-[16px] text-[#FAD7D2]">{t("pdfC.bad")}</p>}
        </div>
      </dialog>
    </>
  );
}
