"use client";
/* eslint-disable @next/next/no-img-element */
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
  const aim = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); cloth.current?.point((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  const rows = [["feel", t(`kind.${kind}.feel`)], ["season", t(`kind.${kind}.season`)], ["keep", t(`kind.${kind}.keep`)]] as const;
  return (
    <div className="relative aspect-[3/4] [perspective:1000px]" style={{ ["--i" as string]: index }}>
      <div className={cn("relative h-full w-full transition-transform duration-700 ease-[var(--hov-ease)] [transform-style:preserve-3d] motion-reduce:transition-none", turned && "[transform:rotateY(180deg)]")}>
        <button type="button" onClick={() => setTurned(true)} aria-label={`${name}: ${t("turn")}`} tabIndex={turned ? -1 : 0} onPointerMove={aim} onPointerDown={aim} onPointerLeave={() => cloth.current?.leave()} onPointerCancel={() => cloth.current?.leave()} className="group absolute inset-0 overflow-hidden rounded-[14px] text-left shadow-[0_20px_40px_-22px_rgba(0,0,0,.65)] [backface-visibility:hidden]">
          {img ? <img src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /> : <span aria-hidden className={`hov-fab hov-fab-${WEAVE[kind]} absolute inset-0`} style={{ ["--c" as string]: hex }} />}
          {img && live && <canvas ref={canvas} width={CLOTH_W} height={CLOTH_H} aria-hidden className={cn("absolute inset-0 h-full w-full transition-opacity duration-700", shown ? "opacity-100" : "opacity-0")} />}
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
          <span className="absolute inset-x-3 bottom-3 font-display text-[clamp(1rem,4.2vw,1.25rem)] leading-tight text-[#F7EFE0] [text-shadow:0_1px_6px_rgba(0,0,0,.5)]">{name}</span>
          <span aria-hidden className="absolute top-2.5 right-2.5 grid h-7 w-7 place-items-center rounded-full bg-black/35 text-[13px] text-white backdrop-blur-sm">↻</span>
        </button>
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
