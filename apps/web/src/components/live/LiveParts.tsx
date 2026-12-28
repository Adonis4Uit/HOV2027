"use client";
/** Pieces of the live table (N93): the atmosphere, a card seen large, the cards beyond the spread, the questions already answered, «clear» and «tell me more». */
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { CardBack } from "@/components/matrix/CardBack";
import type { Face } from "@/components/tarot-room/kit";
import { cn } from "@/lib/cn";
import type { LiveCard, LiveExtra, LiveLine } from "@/lib/live";
import { FILMS, type LiveCfg, type SceneId } from "@/lib/live-cfg";
import type { MyScene } from "./Scene";

/** A small picture of a background, for the menus. */
export function SceneTile({ id, className }: { id: SceneId; className?: string }) {
  const bg: Partial<Record<SceneId, string>> = { velvet: "radial-gradient(90% 80% at 50% 45%,#6b2450,#34122a 55%,#170b14)", stars: "radial-gradient(2px 2px at 22% 30%,#F6E3BC,transparent),radial-gradient(2px 2px at 60% 22%,#fff,transparent),radial-gradient(3px 3px at 78% 58%,#E8C27A,transparent),radial-gradient(2px 2px at 38% 70%,#fff,transparent),radial-gradient(95% 80% at 50% 45%,#3f1531,#0f0812)", mist: "radial-gradient(60% 55% at 30% 70%,rgba(214,178,206,.6),transparent 70%),radial-gradient(55% 50% at 75% 35%,rgba(190,110,150,.5),transparent 70%),#1d0d1a", glow: "linear-gradient(115deg,transparent 24%,rgba(210,220,250,.55) 46%,transparent 70%),#1d0f1e" };
  return <span aria-hidden className={cn("relative block overflow-hidden", className)} style={{ background: bg[id] ?? "#0f0812" }}>{FILMS.includes(id) && <Image src={`/gen/live/${id}.jpg`} alt="" fill sizes="160px" className={cn("object-cover", id === "candles" && "object-[2%_50%]", id === "incense" && "object-[36%_50%]", id === "moon" && "object-[50%_0%]")} />}</span>;
}

export function Atmosphere({ cfg, mine, set }: { cfg: LiveCfg; mine: MyScene; set: (x: MyScene) => void }) {
  const t = useTranslations("LiveTable"), [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const f = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }, k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; document.addEventListener("pointerdown", f); document.addEventListener("keydown", k); return () => { document.removeEventListener("pointerdown", f); document.removeEventListener("keydown", k); }; }, [open]);
  if (cfg.offer.length < 2) return null;
  return (
    <div ref={box} className="relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} aria-label={t("scene.name")} title={t("scene.name")} className="grid h-12 w-12 place-items-center rounded-full hover:bg-white/10"><Icon name="moon" className="h-5 w-5" /></button>
      {open && <div className="hov-two-in z-40 rounded-[22px] bg-[#241020] p-4 shadow-2xl ring-1 ring-white/20 max-sm:fixed max-sm:inset-x-3 max-sm:top-[calc(4.4rem+env(safe-area-inset-top))] sm:absolute sm:top-14 sm:right-0 sm:w-[25rem]">
        <p className="font-display text-[1.35rem] leading-tight">{t("scene.name")}</p><p className="mt-1 text-[15.5px] leading-snug text-white/75">{t("scene.t")}</p>
        <ul className="mt-4 grid grid-cols-3 gap-2.5">{cfg.offer.map((id) => <li key={id}><button type="button" aria-pressed={mine.id === id} onClick={() => set({ ...mine, id })} className="w-full text-center"><SceneTile id={id} className={cn("h-20 rounded-[14px] ring-2 transition-shadow", mine.id === id ? "ring-[#E8C27A]" : "ring-white/15 hover:ring-white/45")} /><span className="mt-1.5 block text-[15px] leading-tight">{t(`scene.${id}`)}</span></button></li>)}</ul>
        {cfg.move && <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-[16px]"><input type="checkbox" checked={mine.move} onChange={(e) => set({ ...mine, move: e.target.checked })} className="h-5 w-5 accent-[#C9A46A]" />{t("scene.move")}</label>}
        {cfg.help.news && <label className="mt-1 flex min-h-11 cursor-pointer items-center gap-3 text-[16px]"><input type="checkbox" checked={mine.sound !== false} onChange={(e) => set({ ...mine, sound: e.target.checked })} className="h-5 w-5 accent-[#C9A46A]" />{t("scene.sound")}</label>}
      </div>}
    </div>
  );
}

/** One card as large as the screen allows. */
export function BigCard({ face, rev, title, hint, reversed, onClose }: { face: Face; rev: boolean; title: string; hint?: string; /** The word «reversed». */ reversed: string; onClose: () => void }) {
  const t = useTranslations("LiveTable"), b = useRef<HTMLButtonElement>(null);
  useEffect(() => { b.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [onClose]);
  return (
    <div role="dialog" aria-modal aria-label={face.name} onClick={onClose} className="hov-two-in fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-[#0f0812]/96 px-6 pt-[calc(4rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
      <button ref={b} type="button" onClick={onClose} aria-label={t("close")} className="absolute top-[calc(0.7rem+env(safe-area-inset-top))] right-3 grid h-12 w-12 place-items-center rounded-full hover:bg-white/10"><Icon name="close" className="h-5 w-5" /></button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={face.img} alt="" className="min-h-0 max-w-full shrink rounded-[16px] bg-[#F3EEE6] object-contain shadow-[0_30px_90px_rgba(0,0,0,.6)] ring-1 ring-[#C9A46A]/70" style={{ transform: rev ? "rotate(180deg)" : undefined }} />
      <div className="shrink-0 text-center"><p className="text-[16px] text-[#E3C98F]">{title}</p><p className="font-display text-[clamp(1.8rem,6vw,2.6rem)] leading-tight">{face.name}{rev && `, ${reversed}`}</p>{hint && <p className="mx-auto mt-1.5 max-w-md text-[16.5px] leading-relaxed text-white/80">{hint}</p>}</div>
    </div>
  );
}

/** The cards beyond the spread, in a row under it. */
export function ExtraRow({ list, cards, faces, back, ratio, chosen, name, onTouch, className }: { list: LiveExtra[]; cards: LiveCard[]; faces: Face[]; back: string | null; ratio: number; chosen: number | null; name: (p: number) => string; onTouch: (p: number) => void; className?: string }) {
  const t = useTranslations("LiveTable");
  return (
    <div className={cn("hov-noscrollbar z-10 flex items-center justify-center-safe gap-3 overflow-x-auto", className)}>{list.map((x) => { const c = cards.find((y) => y.p === x.p), f = c?.up ? faces.find((y) => y.n === c.c) : undefined; return (
      <button key={x.p} type="button" disabled={!c} onClick={() => onTouch(x.p)} aria-label={f ? `${name(x.p)}: ${f.name}` : name(x.p)} className="flex max-w-[15rem] shrink-0 items-center gap-2.5 rounded-[12px] bg-black/30 p-1.5 pr-3.5 text-left">
        <span className={cn("relative block h-[68px] shrink-0 overflow-hidden rounded-[6px] ring-1", chosen === x.p ? "ring-2 ring-[#F0D9A4]" : "ring-white/25", !c && "border border-dashed border-white/40 ring-0")} style={{ aspectRatio: ratio }}>{f ? <Image src={f.img} alt="" fill sizes="60px" className="bg-[#F3EEE6] object-cover" style={c?.r ? { transform: "rotate(180deg)" } : undefined} /> : c ? <CardBack src={back} /> : null}</span>
        <span className="min-w-0 text-[15px] leading-tight"><span className="line-clamp-2 text-[#E3C98F]">{name(x.p)}</span><span className="line-clamp-1">{f?.name ?? (c ? t("extra.turn") : t("extra.wait"))}</span></span>
      </button>); })}</div>
  );
}

/** Under the words of who reads: «clear», «tell me more». For her, what was answered. */
export function Marks({ l, onMark }: { l: LiveLine; onMark?: (m: "yes" | "more" | null) => void }) {
  const t = useTranslations("LiveTable");
  if (!onMark) return l.mark ? <p className={cn("mt-2 inline-flex min-h-8 items-center gap-2 rounded-full px-3 text-[15px]", l.mark === "more" ? "bg-[#D9486E]/30" : "bg-[#6FCF97]/20")}>{l.mark === "yes" && <Icon name="check" className="h-4 w-4" />}{t(`mark.${l.mark}`)}</p> : null;
  return <div className="mt-2.5 flex flex-wrap gap-2">{(["yes", "more"] as const).map((k) => <button key={k} type="button" aria-pressed={l.mark === k} onClick={() => onMark(l.mark === k ? null : k)} className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[15.5px] transition-colors", l.mark === k ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-white/55")}>{l.mark === k && <Icon name="check" className="h-4 w-4" />}{t(`mark.${k}`)}</button>)}</div>;
}
