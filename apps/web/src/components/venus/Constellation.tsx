"use client";
// 3D idea 12 (approved 22/12): the constellation of the sign draws itself under the finger. Touch or cross the stars: two lit
// neighbours are joined by a gold line; when the last one is lit the figure appears. A button draws it for whoever prefers.
import type { Sign } from "@hov/astro/zodiac";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { chart } from "@/lib/constellations";

const W = 640, H = 420;
type Labels = { kicker: string; title: string; lead: string; draw: string; again: string; done: string; count: string };

export function Constellation({ sign, name, labels: t }: { sign: Sign; name: string; labels: Labels }) {
  const { stars, lines } = useMemo(() => chart(sign, W, H, 54), [sign]);
  const [lit, setLit] = useState<Set<number>>(new Set());
  const svg = useRef<SVGSVGElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = () => { timer.current.forEach(clearTimeout); timer.current = []; };
  useEffect(() => { stop(); setLit(new Set()); return stop; }, [sign]);
  // The quiet stars behind: the same for everybody, no randomness between server and browser.
  const dust = useMemo(() => Array.from({ length: 70 }, (_, i) => ({ x: (i * 197.3) % W, y: (i * 83.7 + ((i * i) % 53)) % H, r: 0.5 + (i % 4) * 0.28, o: 0.15 + (i % 5) * 0.09 })), []);
  const all = lit.size === stars.length;

  const touch = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" && e.type === "pointermove" && !e.isPrimary) return;
    const b = svg.current?.getBoundingClientRect();
    if (!b) return;
    const x = ((e.clientX - b.left) / b.width) * W, y = ((e.clientY - b.top) / b.height) * H;
    const reach = (e.pointerType === "mouse" ? 22 : 30) * (W / b.width);
    let best = -1, d = reach;
    stars.forEach((s, i) => { const q = Math.hypot(s.x - x, s.y - y); if (q < d) { d = q; best = i; } });
    if (best >= 0) setLit((l) => (l.has(best) ? l : new Set(l).add(best)));
  };
  const draw = () => {
    stop();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setLit(new Set(stars.map((_, i) => i))); return; }
    setLit(new Set());
    // Along the lines, from the first star on.
    const order = [...new Set(lines.flat())];
    order.forEach((n, i) => timer.current.push(setTimeout(() => setLit((l) => new Set(l).add(n)), 250 + i * 240)));
  };

  return (
    <div className="grid items-center gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
      <div className="relative overflow-hidden rounded-[28px] bg-[radial-gradient(80%_90%_at_50%_30%,#1B1A38,#07060E)] ring-1 ring-[#C6A15B]/25">
        <span aria-hidden className={cn("pointer-events-none absolute inset-0 grid place-items-center text-[#C6A15B] transition-opacity duration-[1600ms]", all ? "opacity-[0.17]" : "opacity-0")}><Icon name={ZODIAC_ICONS[sign]} className="h-[78%] w-[78%]" /></span>
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name}: ${stars.length}`} onPointerDown={touch} onPointerMove={touch} className="relative block h-auto w-full cursor-crosshair touch-pan-y select-none">
          {dust.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />)}
          {lines.map(([a, b], i) => {
            const on = lit.has(a) && lit.has(b);
            const A = stars[a]!, B = stars[b]!;
            return <line key={i} x1={A.x} y1={A.y} x2={B.x} y2={B.y} pathLength={1} stroke="#E3C27E" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="1" strokeDashoffset={on ? 0 : 1} opacity={on ? 0.95 : 0} style={{ transition: "stroke-dashoffset .7s ease, opacity .2s" }} />;
          })}
          {stars.map((s, i) => {
            const on = lit.has(i);
            return (
              <g key={i}>
                <circle cx={s.x} cy={s.y} r={s.r * 3.4} fill="#E3C27E" opacity={on ? 0.2 : 0} style={{ transition: "opacity .5s" }} />
                <circle cx={s.x} cy={s.y} r={s.r} fill={on ? "#FFF3D2" : "#C9CEE6"} opacity={on ? 1 : 0.75} />
                {s.name && <text x={s.x} y={s.y + (s.y > H - 46 ? -16 : 24)} textAnchor="middle" fontSize="15" fill="#EDE6DA" stroke="#0D0C1A" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke" opacity={on ? 0.85 : 0} style={{ transition: "opacity .8s .3s" }}>{s.name}</text>}
              </g>
            );
          })}
        </svg>
      </div>
      <div>
        <p className="text-[11px] tracking-[0.3em] uppercase opacity-65">{t.kicker}</p>
        <h2 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.6rem)] leading-[1]">{t.title}</h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed opacity-75">{t.lead}</p>
        <p aria-live="polite" className="mt-5 min-h-6 text-[15px]">{all ? t.done : `${lit.size} / ${stars.length} ${t.count}`}</p>
        <button type="button" onClick={draw} className="mt-4 inline-flex min-h-12 items-center rounded-full border border-current/30 px-6 text-[14px] transition-colors hover:border-gold">{all ? t.again : t.draw}</button>
      </div>
    </div>
  );
}
