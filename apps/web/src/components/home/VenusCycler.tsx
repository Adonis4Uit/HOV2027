"use client";
import Image, { type StaticImageData } from "next/image";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useEffect, useRef, useState } from "react";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type Img = string | StaticImageData;

/**
 * "Your Venus in …": the twelve signs take turns under the manifesto, each with its look, archetype
 * and emblem. Pauses on hover or focus; every sign is a link to its chapter; still for reduced motion.
 */
export function VenusCycler({ looks, names, archetypes, prefix, cta }: { looks: Record<string, Img>; names: Record<string, string>; archetypes: Record<string, string>; prefix: string; cta: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (paused || !visible || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((n) => (n + 1) % SIGNS.length), 2600);
    return () => clearInterval(id);
  }, [paused, visible]);

  const s = SIGNS[i] as Sign;
  const prev = SIGNS[(i + SIGNS.length - 1) % SIGNS.length] as Sign;
  const next = SIGNS[(i + 1) % SIGNS.length] as Sign;

  return (
    <div ref={root} className="relative mx-auto mt-16 grid max-w-5xl grid-cols-1 items-center gap-10 md:grid-cols-[1fr_auto_1fr]" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      {/* The word that changes */}
      <div className="order-2 text-center md:order-1 md:text-right">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{prefix}</p>
        <Link href={`/venus/${s}`} className="group mt-3 block">
          <span key={s} className="hov-swap block font-display text-[clamp(2.6rem,5vw,4.6rem)] leading-none italic text-plum dark:text-gold">{names[s]}</span>
          <span key={`${s}-a`} className="hov-swap mt-3 block text-[11px] tracking-[0.28em] text-ink/70 uppercase [animation-delay:120ms]">{archetypes[s]}</span>
          <span className="mt-5 inline-flex items-center gap-2 border-b border-gold pb-1 text-[11px] tracking-[0.22em] uppercase transition-[gap] group-hover:gap-4">{cta} →</span>
        </Link>
      </div>

      {/* Stacked looks: the current one in front, the neighbours fanned behind */}
      <Link href={`/venus/${s}`} className="relative order-1 mx-auto block aspect-[3/4] w-56 md:order-2 md:w-64" aria-label={names[s]} data-cursor="view">
        {[prev, next].map((x, k) => (
          <span key={`${x}-${k}`} className={cn("absolute inset-0 overflow-hidden shadow-xl transition-transform duration-1000 ease-[var(--hov-ease)]", k === 0 ? "-translate-x-10 -rotate-6 opacity-60" : "translate-x-10 rotate-6 opacity-60")}>
            <Image src={looks[x]!} alt="" fill sizes="256px" className="object-cover" />
          </span>
        ))}
        <span key={s} className="hov-card-in absolute inset-0 overflow-hidden shadow-[0_30px_60px_-20px_rgba(12,11,13,0.55)] ring-1 ring-gold/40">
          <Image src={looks[s]!} alt="" fill sizes="256px" className="object-cover" />
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-10">
            <SignGlyph sign={s} large className="mx-auto h-10 w-10 text-[#C9A46A]" />
          </span>
        </span>
      </Link>

      {/* The twelve, as a dial */}
      <div className="order-3 flex flex-wrap justify-center gap-1.5 md:justify-start">
        {SIGNS.map((x, k) => (
          <button key={x} type="button" onClick={() => setI(k)} aria-label={names[x]} aria-pressed={k === i} className={cn("flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-500", k === i ? "scale-110 border-gold bg-gold/15 text-gold" : "border-hairline text-muted hover:border-ink hover:text-ink")}>
            <SignGlyph sign={x} className="h-5 w-5" />
          </button>
        ))}
      </div>
    </div>
  );
}
