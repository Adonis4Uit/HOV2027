"use client";
import { cn } from "@/lib/cn";
import { type Arcanum, type Lang } from "@/lib/tarot";
import { deckRatio, isClassic } from "@/lib/decks";
import { CardImage } from "./CardImage";
import { useOracle } from "./OracleProvider";

/**
 * A Venus Tarot card with a gentle 3D tilt under the pointer or the finger (idea 3D n. 7): the light slides across the
 * picture and along the gold edge as it turns. The page still scrolls up and down on a phone (touch-action pan-y).
 */
export function ArcanumCard({ a, lang, className, sizes = "300px", priority }: { a: Arcanum; lang: Lang; className?: string; sizes?: string; priority?: boolean }) {
  const { deck } = useOracle();
  const classic = isClassic(deck);
  return (
    <div
      style={{ aspectRatio: deckRatio(deck) }}
      className={cn("group relative touch-pan-y [perspective:900px]", className)}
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
      <div className="relative h-full w-full overflow-hidden rounded-[10px] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] transition-transform duration-300 ease-out [transform:rotateX(var(--rx,0))_rotateY(var(--ry,0))]">
        <CardImage src={a.image} alt={`${a.numeral} · ${classic ? a.name.en : a.title[lang]}`} sizes={sizes} priority={priority} fit={classic ? "contain" : "cover"} className={classic ? "bg-[#F3EEE6]" : undefined} />
        <div className="pointer-events-none absolute inset-0 mix-blend-soft-light transition-opacity duration-300 [background:linear-gradient(105deg,transparent_30%,rgba(255,236,190,0.55)_var(--gx,50%),transparent_70%)] [opacity:var(--lit,0)]" />
        {/* The gold edge catching the light: a thin ring whose bright spot follows the pointer. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[10px] p-[1.5px] transition-opacity duration-300 [opacity:calc(0.35+var(--lit,0)*0.65)] [background:conic-gradient(from_var(--ga,0deg),rgba(227,201,143,.95),rgba(227,201,143,.15)_25%,rgba(227,201,143,.15)_75%,rgba(227,201,143,.95))] [mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)] [-webkit-mask-composite:xor]" />
        {!classic && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pt-10 pb-4 text-center text-white">
            <p className="font-mono text-[10px] tracking-[0.3em] text-[#E3C98F]">{a.numeral}</p>
            <p className="mt-1 font-display text-lg leading-tight">{a.title[lang]}</p>
          </div>
        )}
      </div>
    </div>
  );
}
