"use client";
/* eslint-disable @next/next/no-img-element */
import { lightImg } from "@/lib/light-img";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { CLOTH_H, CLOTH_W, liveCloth } from "@/lib/cloth-gl";
import type { FabKind } from "@/lib/venus-traits";

/** Weaves drawn in CSS for a fabric without a photo. */
const WEAVE: Record<FabKind, string> = { satin: "satin", velvet: "velvet", sequin: "lame", leather: "leather", suede: "velvet", scales: "leather", sheer: "organza", lace: "organza", knit: "knit", wool: "tweed", crisp: "poplin", denim: "twill", cord: "twill", fur: "velvet", feather: "satin", brocade: "lame", embroidery: "poplin", print: "crepe", metal: "lame" };

/** A living swatch: the fabric moves and shines under the finger; a tap turns it over (how it feels, when, how to look after it). */
export function FabricCard({ name, kind, img, hex, live = true, index = 0, onStage, stageOn }: { name: string; kind: FabKind; img?: string; hex: string; live?: boolean; index?: number; onStage?: () => void; stageOn?: boolean }) {
  const t = useTranslations("Traits");
  const [turned, setTurned] = useState(false);
  const [shown, setShown] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cloth = useRef<ReturnType<typeof liveCloth>>(null);
  useEffect(() => {
    const el = canvas.current;
    if (!el || !img || !live) return;
    let first = true;
    cloth.current = liveCloth(el, img, kind, { drawn: () => { if (first) { first = false; setShown(true); } }, fail: () => setShown(false) });
    return () => { cloth.current?.stop(); cloth.current = null; };
  }, [img, kind, live]);
  useEffect(() => { const id = setTimeout(() => cloth.current?.hold(turned), turned ? 700 : 0); return () => clearTimeout(id); }, [turned]);
  const aim = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); cloth.current?.point((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  const rows = [["feel", t(`kind.${kind}.feel`)], ["season", t(`kind.${kind}.season`)], ["keep", t(`kind.${kind}.keep`)]] as const;
  return (
    <div className="relative aspect-[3/4] [perspective:1000px]" style={{ ["--i" as string]: index }}>
      <div className={cn("relative h-full w-full transition-transform duration-700 ease-[var(--hov-ease)] [transform-style:preserve-3d] motion-reduce:transition-none", turned && "[transform:rotateY(180deg)]")}>
        <div aria-hidden={turned} inert={turned} className={cn("absolute inset-0 overflow-hidden rounded-[14px] shadow-[0_20px_40px_-22px_rgba(0,0,0,.65)] [backface-visibility:hidden]", stageOn && "ring-2 ring-gold ring-offset-2 ring-offset-bg")}>
          <button type="button" onClick={() => setTurned(true)} aria-label={`${name}: ${t("turn")}`} onPointerMove={aim} onPointerDown={aim} onPointerUp={(e) => { if (e.pointerType !== "mouse") cloth.current?.leave(); }} onPointerLeave={() => cloth.current?.leave()} onPointerCancel={() => cloth.current?.leave()} className="absolute inset-0 block w-full text-left">
            {img ? <img {...lightImg(img, 390)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /> : <span aria-hidden className={`hov-fab hov-fab-${WEAVE[kind]} absolute inset-0`} style={{ ["--c" as string]: hex }} />}
            {img && live && <canvas ref={canvas} width={CLOTH_W} height={CLOTH_H} aria-hidden className={cn("absolute inset-0 h-full w-full transition-opacity duration-700", shown ? "opacity-100" : "opacity-0")} />}
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
            <span className="absolute inset-x-3 bottom-3 font-display text-[clamp(1rem,4.2vw,1.25rem)] leading-tight text-[#F7EFE0] [text-shadow:0_1px_6px_rgba(0,0,0,.5)]">{name}</span>
          </button>
          {/* What the card can do, in the corner: hang the fabric in 3D below, or turn the card over. */}
          <span className="absolute top-2 right-2 flex gap-1.5">
            {onStage && <button type="button" onClick={onStage} aria-pressed={stageOn} aria-label={`${name}: ${t("stage")}`} title={t("stage")} className={cn("grid h-9 min-w-9 place-items-center rounded-full px-2 text-[13px] font-semibold tracking-wide backdrop-blur-sm transition-colors", stageOn ? "bg-[#C6A15B] text-black" : "bg-black/45 text-white hover:bg-[#C6A15B] hover:text-black")}>3D</button>}
            <button type="button" onClick={() => setTurned(true)} tabIndex={-1} aria-hidden title={t("turn")} className="grid h-9 w-9 place-items-center rounded-full bg-black/45 text-[15px] text-white backdrop-blur-sm transition-colors hover:bg-[#C6A15B] hover:text-black">↻</button>
          </span>
        </div>
        <div aria-hidden={!turned} inert={!turned} className="absolute inset-0 flex flex-col overflow-hidden rounded-[14px] border border-hairline bg-surface p-3.5 text-ink [backface-visibility:hidden] [transform:rotateY(180deg)] md:p-4">
          <button type="button" onClick={() => setTurned(false)} aria-label={`${name}: ${t("back")}`} className="absolute inset-0" />
          <p className="pointer-events-none font-display text-lg leading-tight">{name}</p>
          <dl className="pointer-events-none mt-2 min-h-0 flex-1 space-y-1.5 overflow-hidden">
            {rows.map(([k, v]) => <div key={k}><dt className="text-[11px] text-muted">{t(k)}</dt><dd className="text-[13px] leading-snug">{v}</dd></div>)}
          </dl>
          {onStage && <button type="button" onClick={onStage} className={cn("relative mt-2 inline-flex min-h-9 items-center justify-center rounded-full border px-3 text-[12px]", stageOn ? "border-gold bg-gold/15" : "border-hairline hover:border-gold")}>{t("stage")}</button>}
        </div>
      </div>
    </div>
  );
}
