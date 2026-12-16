"use client";
import { useEffect, useState } from "react";
import { ArcanumCard } from "@/components/matrix/ArcanumCard";
import { useFeature } from "@/components/ui/SiteUi";
import { chime } from "@/lib/chime";
import { cn } from "@/lib/cn";
import type { Arcanum, Lang } from "@/lib/tarot";

/** The back of a house card (the ♀ seal). */
export function CardBack({ label }: { label?: string }) {
  return (
    <span className="relative block h-full w-full overflow-hidden rounded-[10px] border border-[color:var(--app-gold)]/50 bg-[radial-gradient(circle_at_50%_40%,#7A1E4E,#2A0B1D_70%)] shadow-[0_20px_50px_-20px_rgba(0,0,0,.9)]">
      <span className="absolute inset-2 rounded-[6px] border border-[color:var(--app-gold)]/40" />
      <span className="absolute inset-0 flex items-center justify-center font-display text-5xl text-[color:var(--app-glow)] drop-shadow-[0_0_12px_rgba(255,226,170,.7)]">♀</span>
      {label && <span className="absolute inset-x-0 bottom-3 animate-pulse text-center text-[9px] tracking-[0.3em] text-[color:var(--app-glow)]/80 uppercase">{label}</span>}
    </span>
  );
}

/**
 * A card that turns over in 3D with a soft bell (Admin › Features › "3D oracle cards"). Off: the card simply appears.
 * `open` can be driven from outside; `onTurn` fires the first time it is turned.
 */
export function Flip3D({ a, lang, open, onTurn, label, className, sizes = "180px" }: { a: Arcanum; lang: Lang; open: boolean; onTurn?: () => void; label?: string; className?: string; sizes?: string }) {
  const fancy = useFeature("cards3d");
  const [shown, setShown] = useState(open);
  useEffect(() => setShown(open), [open]);
  const turn = () => {
    if (shown) return;
    setShown(true);
    if (fancy) chime();
    onTurn?.();
  };
  if (!fancy)
    return shown ? <ArcanumCard a={a} lang={lang} sizes={sizes} className={className} /> : (
      <button type="button" onClick={turn} aria-label={label} className={cn("block aspect-[2/3] w-full", className)}><CardBack label={label} /></button>
    );
  return (
    <button type="button" onClick={turn} aria-label={shown ? undefined : label} className={cn("hov-flip3d block w-full", className)} data-flipped={shown ? "1" : "0"}>
      <span className="hov-flip3d-in block aspect-[2/3] w-full">
        <span className="hov-flip3d-face"><CardBack label={label} /></span>
        <span className="hov-flip3d-face hov-flip3d-back"><ArcanumCard a={a} lang={lang} sizes={sizes} className="h-full" /></span>
        {shown && <span aria-hidden className="pointer-events-none absolute -inset-4 animate-[hov-pop_1.2s_ease-out_both] rounded-[24px] bg-[radial-gradient(circle,rgba(255,226,170,.35),transparent_65%)]" />}
      </span>
    </button>
  );
}
