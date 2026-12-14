"use client";
import type { Sign } from "@hov/astro/zodiac";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { VENUS_PORTRAITS } from "@/lib/media";

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
/** Per-element studio tones, shown under each portrait while it loads. */
const TONE: Record<string, string> = {
  fire: "radial-gradient(ellipse at 50% 30%,#e2c391,#a8834f 45%,#3a2a17)",
  earth: "radial-gradient(ellipse at 50% 30%,#cdbfa8,#7d6b55 45%,#2a231b)",
  air: "radial-gradient(ellipse at 50% 30%,#e6ecf2,#9db0c3 45%,#334050)",
  water: "radial-gradient(ellipse at 50% 30%,#a17a92,#5e3f52 45%,#1a1218)",
};

export function VenusIndex({
  items,
}: {
  items: { sign: Sign; name: string; dna: string; element: string }[];
}) {
  const [active, setActive] = useState<number | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  // The portrait trails the cursor with a little inertia.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = pos.current;
      p.x += (p.tx - p.x) * 0.14;
      p.y += (p.ty - p.y) * 0.14;
      if (card.current) card.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(32px, -50%)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const current = active === null ? null : items[active];

  return (
    <div
      className="relative"
      onPointerMove={(e) => {
        pos.current.tx = e.clientX;
        pos.current.ty = e.clientY;
      }}
      onPointerLeave={() => setActive(null)}
    >
      <ol className="grid border-t border-hairline md:grid-cols-2 md:gap-x-6">
        {items.map((it, i) => (
          <li key={it.sign} className="border-b border-hairline">
            <Link
              href={`/venus/${it.sign}`}
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              className={`group flex items-baseline gap-5 py-5 transition-[opacity,padding] duration-500 md:py-6 ${
                active !== null && active !== i ? "opacity-30" : "opacity-100"
              } hover:pl-3`}
            >
              <span className="w-10 font-mono text-[11px] text-muted">{NUMERALS[i]}</span>
              <span className="font-display text-[clamp(2.2rem,4.2vw,4rem)] leading-none tracking-[-0.02em] transition-[font-style] group-hover:italic">
                {it.name}
              </span>
              <span className="ml-auto hidden text-[11px] tracking-[0.2em] text-muted uppercase sm:block">{it.dna}</span>
            </Link>
          </li>
        ))}
      </ol>
      <div
        ref={card}
        aria-hidden
        className={`pointer-events-none fixed top-0 left-0 z-30 hidden aspect-[3/4] w-[260px] overflow-hidden transition-[opacity,scale] duration-500 md:block ${
          current ? "scale-100 opacity-100" : "scale-90 opacity-0"
        }`}
      >
        {items.map((it, i) => (
          <div
            key={it.sign}
            className="absolute inset-0 transition-opacity duration-500"
            style={{ background: TONE[it.element], opacity: active === i ? 1 : 0 }}
          >
            {VENUS_PORTRAITS[it.sign] && (
              <Image src={VENUS_PORTRAITS[it.sign]!} alt="" fill sizes="260px" className="object-cover" />
            )}
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent" />
            <span className="absolute bottom-3 left-3 font-display text-2xl text-white/90 italic">{it.name}</span>
            <span className="absolute top-3 right-3 font-mono text-[10px] text-white/70">{NUMERALS[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
