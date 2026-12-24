"use client";
import { DeckBack } from "@/components/matrix/CardBack";
import { useEffect, useState } from "react";
import { ArcanumCard } from "@/components/matrix/ArcanumCard";
import { useFeature } from "@/components/ui/SiteUi";
import { chime } from "@/lib/chime";
import { cn } from "@/lib/cn";
import type { Arcanum, Lang } from "@/lib/tarot";

/** The back of the deck in use, with the line that says to turn it. */
export function CardBack({ label }: { label?: string }) {
  return <span className="relative block h-full w-full rounded-[10px]"><DeckBack label={label} className="rounded-[10px]" /></span>;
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
