"use client";
import type { Sign } from "@hov/astro/zodiac";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import type { StaticImageData } from "next/image";
import { COLOURS } from "@/lib/style";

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
  portraits: VENUS_PORTRAITS,
}: {
  items: { sign: Sign; name: string; dna: string; element: string; archetype?: string }[];
  portraits: Record<string, StaticImageData | string>;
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
      <ol className="grid grid-cols-2 gap-x-4 border-t border-hairline md:gap-x-6">
        {items.map((it, i) => (
          <li key={it.sign} className="border-b border-hairline">
            <Link
              href={`/venus/${it.sign}`}
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              className={`group flex min-h-16 items-center gap-3 py-3.5 transition-[opacity,padding] duration-500 md:items-baseline md:gap-5 md:py-6 ${
                active !== null && active !== i ? "opacity-30" : "opacity-100"
              } hover:pl-3`}
            >
              <span className="relative -my-2 block aspect-[3/4] w-9 shrink-0 self-center overflow-hidden md:hidden" style={{ background: TONE[it.element] }}>
                {VENUS_PORTRAITS[it.sign] && <Image src={VENUS_PORTRAITS[it.sign]!} alt="" fill sizes="36px" className="object-cover" />}
              </span>
              <span className="hidden w-10 font-mono text-[11px] text-muted md:block">{NUMERALS[i]}</span>
              <span className="min-w-0 font-display text-[clamp(1.25rem,5.4vw,1.6rem)] leading-none tracking-[-0.01em] sm:text-[clamp(2rem,4.2vw,4rem)] md:tracking-[-0.02em] transition-[font-style] group-hover:italic">
                {it.name}
              </span>
              <span className="ml-auto hidden text-[11px] tracking-[0.2em] text-muted uppercase md:block">{it.dna}</span>
            </Link>
          </li>
        ))}
      </ol>
      <div
        ref={card}
        aria-hidden
        className={`pointer-events-none fixed top-0 left-0 z-30 hidden w-[300px] transition-[opacity,scale] duration-500 md:block ${
          current ? "scale-100 opacity-100" : "scale-90 opacity-0"
        }`}
      >
        <div className="relative aspect-[3/4] overflow-hidden shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55)]">
          {items.map((it, i) => (
            <div
              key={it.sign}
              className="absolute inset-0 transition-[opacity,transform] duration-700 ease-[var(--hov-ease)]"
              style={{ background: TONE[it.element], opacity: active === i ? 1 : 0, transform: active === i ? "scale(1)" : "scale(1.08)" }}
            >
              {VENUS_PORTRAITS[it.sign] && <Image src={VENUS_PORTRAITS[it.sign]!} alt="" fill sizes="300px" className="object-cover" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
              <span className="absolute top-3 left-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/50 text-white">
                <Icon name={ZODIAC_ICONS[it.sign]} className={`h-5 w-5 ${active === i ? "animate-[spin_12s_linear_infinite]" : ""}`} />
              </span>
              <span className="absolute top-4 right-4 font-mono text-[10px] text-white/70">{NUMERALS[i]}</span>
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <p className="font-display text-3xl leading-none italic">{it.name}</p>
                {it.archetype && <p className="mt-1 text-[10px] tracking-[0.24em] text-white/70 uppercase">{it.archetype}</p>}
                <p className="mt-3 flex gap-1.5">
                  {COLOURS[it.sign].map((c) => <span key={c} className="h-4 w-4 rounded-full ring-1 ring-white/40" style={{ background: c }} />)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
