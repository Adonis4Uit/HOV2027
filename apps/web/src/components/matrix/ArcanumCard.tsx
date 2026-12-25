"use client";
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { CardBack } from "./CardBack";
import { type Arcanum, type Lang } from "@/lib/tarot";
import { deckRatio, isClassic, isPrinted } from "@/lib/decks";
import { CardImage } from "./CardImage";
import { useOracle } from "./OracleProvider";

/**
 * A Venus Tarot card with a gentle 3D tilt under the pointer or the finger (idea 3D n. 7): the light slides across the
 * picture and along the gold edge as it turns. The page still scrolls up and down on a phone (touch-action pan-y).
 * A sideways swipe (or the small round button, or Enter on the keyboard) turns the card over to its back and again.
 */
const FLIP = { pl: "Odwróć kartę", en: "Turn the card over", it: "Gira la carta" } as const;
export function ArcanumCard({ a, lang, className, sizes = "300px", priority, contain }: { /** The whole picture, for cards of another shape (the 1909 minor arcana). */ contain?: boolean; a: Arcanum; lang: Lang; className?: string; sizes?: string; priority?: boolean }) {
  const { deck } = useOracle();
  const classic = isClassic(deck) || !!contain;
  const [over, setOver] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  return (
    <div
      style={{ aspectRatio: deckRatio(deck) }}
      className={cn("group relative touch-pan-y [perspective:900px]", className)}
      onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; swiped.current = false; }}
      onPointerUp={(e) => {
        const s0 = start.current;
        start.current = null;
        if (!s0) return;
        const dx = e.clientX - s0.x, dy = e.clientY - s0.y;
        if (Math.abs(dx) > 48 && Math.abs(dy) < 40) { swiped.current = true; setOver((v) => !v); }
      }}
      // A swipe is not a click: the link around the card (if any) does not open.
      onClickCapture={(e) => { if (swiped.current) { e.preventDefault(); e.stopPropagation(); swiped.current = false; } }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        e.currentTarget.style.setProperty("--rx", `${(-y * 10).toFixed(2)}deg`);
        e.currentTarget.style.setProperty("--ry", `${(x * 12).toFixed(2)}deg`);
        e.currentTarget.style.setProperty("--gx", `${(x + 0.5) * 100}%`);
        e.currentTarget.style.setProperty("--ga", `${Math.round(Math.atan2(y, x) * 57.3 + 90)}deg`);
        e.currentTarget.style.setProperty("--lit", "1");
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.setProperty("--rx", "0deg");
        e.currentTarget.style.setProperty("--ry", "0deg");
        e.currentTarget.style.setProperty("--lit", "0");
      }}
    >
      <div className="relative h-full w-full transition-transform duration-700 ease-[cubic-bezier(.3,.9,.3,1.05)] [transform-style:preserve-3d]" style={{ transform: over ? "rotateY(180deg)" : "none" }}>
      <div className="@container relative h-full w-full overflow-hidden rounded-[10px] [backface-visibility:hidden] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] transition-transform duration-300 ease-out [transform:rotateX(var(--rx,0))_rotateY(var(--ry,0))]">
        <CardImage src={a.image} alt={[a.mark ?? a.numeral, a.title[lang]].filter(Boolean).join(" · ")} sizes={sizes} priority={priority} fit={classic ? "contain" : "cover"} className={classic ? "bg-[#F3EEE6]" : undefined} />
        <div className="pointer-events-none absolute inset-0 mix-blend-soft-light transition-opacity duration-300 [background:linear-gradient(105deg,transparent_30%,rgba(255,236,190,0.55)_var(--gx,50%),transparent_70%)] [opacity:var(--lit,0)]" />
        {/* The gold edge catching the light: a thin ring whose bright spot follows the pointer. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[10px] p-[1.5px] transition-opacity duration-300 [opacity:calc(0.35+var(--lit,0)*0.65)] [background:conic-gradient(from_var(--ga,0deg),rgba(227,201,143,.95),rgba(227,201,143,.15)_25%,rgba(227,201,143,.15)_75%,rgba(227,201,143,.95))] [mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)] [-webkit-mask-composite:xor]" />
        {!isPrinted(deck) && !contain && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-[6%] pt-10 pb-[7%] text-center text-white">
            <p className="font-mono text-[11px] tracking-[0.24em] text-[#E3C98F]">{a.numeral}</p>
            <p className="mt-1 font-display leading-tight [font-size:clamp(.72rem,13cqw,1.15rem)]">{a.title[lang]}</p>
          </div>
        )}
      </div>
        <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]"><CardBack src={deck?.back} /></div>
      </div>
      {/* A span, not a <button>: the card often sits inside a button, and a button inside a button breaks the page's HTML
          (hydration error, and pieces of the old page left behind when leaving). */}
      <span
        role="button"
        tabIndex={0}
        aria-label={FLIP[lang as keyof typeof FLIP] ?? FLIP.en}
        aria-pressed={over}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOver((v) => !v); }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); setOver((v) => !v); } }}
        className="absolute top-2 right-2 z-10 grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-[#E3C98F]/50 bg-black/45 text-[#E3C98F] opacity-0 backdrop-blur transition group-hover:opacity-90 hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-70"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M4 12a8 8 0 0 1 13.7-5.6L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.7 5.6L4 15M4 20v-5h5" /></svg>
      </span>
    </div>
  );
}
