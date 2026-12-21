"use client";
// Idea 3D n. 4 (approved 21/12): the pentagram of Venus. Seen from the Earth, Venus draws a rose with five loops in
// eight years; the loops point at the five meetings with the Sun (inferior conjunctions), which make a pentagram.
// The line traces itself while the years run (still for «reduced motion»); tap a gold point to read its date.
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { helio } from "./VenusSystem";

const DAY = 86_400_000;
const rad = (d: number) => (d * Math.PI) / 180;
/** Venus as seen from the Earth (AU, ecliptic plane). */
function geo(t: number) {
  const v = helio("venus", t), e = helio("earth", t);
  return { x: v.r * Math.cos(rad(v.lon)) - e.r * Math.cos(rad(e.lon)), y: v.r * Math.sin(rad(v.lon)) - e.r * Math.sin(rad(e.lon)) };
}

export function VenusRose({ labels, className, locale }: { labels: { title: string; lead: string; replay: string; meet: string; hint: string }; className?: string; locale: string }) {
  const start = useRef(Date.UTC(new Date().getUTCFullYear(), 0, 1)).current;
  const span = 8 * 365.25 * DAY;
  const { path, len, meets } = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 8 * 365; i += 2) { const g = geo(start + i * DAY); pts.push([g.x, g.y]); }
    const S = 108; // Venus is at most 1.73 AU from the Earth: the rose fits in the 190 px ring
    const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${(200 + x * S).toFixed(1)} ${(200 - y * S).toFixed(1)}`).join(" ");
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]) * S;
    // Inferior conjunctions: Venus overtakes the Earth (same heliocentric longitude, Venus coming from behind).
    const out: { t: number; x: number; y: number }[] = [];
    let prev = ((helio("venus", start).lon - helio("earth", start).lon) + 540) % 360 - 180;
    for (let i = 1; i <= 8 * 365; i++) {
      const t = start + i * DAY;
      const diff = ((helio("venus", t).lon - helio("earth", t).lon) + 540) % 360 - 180;
      if (prev < 0 && diff >= 0) { const g = geo(t); out.push({ t, x: 200 + g.x * S, y: 200 - g.y * S }); }
      prev = diff;
    }
    return { path: d, len: L, meets: out };
  }, [start]);

  const [p, setP] = useState(1);
  const [sel, setSel] = useState<number | null>(null);
  const run = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setP(1); return; }
    let raf = 0; const t0 = performance.now();
    const loop = (ms: number) => { const k = Math.min(1, (ms - t0) / 9000); setP(k); if (k < 1) raf = requestAnimationFrame(loop); };
    setP(0); raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  };
  useEffect(() => run(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const date = (t: number) => new Date(t).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  const shownUntil = start + span * p;

  return (
    <section className={cn("relative overflow-hidden rounded-[28px] bg-[#07060A] p-5 text-[#F3ECE0] sm:p-8", className)} aria-label={labels.title}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[0.3em] text-[#C6A15B] uppercase">{labels.title}</p>
          <p className="mt-2 max-w-lg font-display text-xl leading-snug text-white/85 sm:text-2xl">{labels.lead}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-white/55">{new Date(shownUntil).getUTCFullYear()}</span>
          <button type="button" onClick={() => run()} className="h-9 rounded-full border border-white/20 px-4 text-[10px] tracking-[0.2em] uppercase hover:border-[#C6A15B]">↻ {labels.replay}</button>
        </div>
      </div>
      <svg viewBox="-12 -12 424 424" className="mx-auto mt-4 block w-full max-w-[520px] [transform:perspective(900px)_rotateX(14deg)]">
        <defs>
          <linearGradient id="vr-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F3D58A" /><stop offset="1" stopColor="#B4442F" /></linearGradient>
        </defs>
        <circle cx="200" cy="200" r="190" fill="none" stroke="rgba(255,255,255,.06)" />
        {/* The pentagram joining the five meetings, once the rose is drawn. */}
        {p >= 1 && meets.length >= 5 && (
          <polygon points={[0, 1, 2, 3, 4].map((i) => `${meets[i]!.x},${meets[i]!.y}`).join(" ")} fill="none" stroke="#C6A15B" strokeOpacity=".35" strokeWidth="0.8" className="animate-[hov-fade-in_1.2s_both]" />
        )}
        <path d={path} fill="none" stroke="url(#vr-g)" strokeWidth="1.1" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
        <circle cx="200" cy="200" r="6" fill="#7FB3D5" /><circle cx="200" cy="200" r="11" fill="none" stroke="#7FB3D5" strokeOpacity=".35" />
        {meets.filter((m) => m.t <= shownUntil).map((m, i) => (
          <g key={m.t} role="button" tabIndex={0} aria-label={`${labels.meet} ${date(m.t)}`} className="cursor-pointer outline-none" onClick={() => setSel(i)} onKeyDown={(e) => { if (e.key === "Enter") setSel(i); }}>
            <circle cx={m.x} cy={m.y} r="14" fill="transparent" />
            <circle cx={m.x} cy={m.y} r={sel === i ? 6 : 4} fill="#C6A15B" className="animate-[hov-fade-in_.5s_both]" />
          </g>
        ))}
      </svg>
      <p className="mt-2 text-center text-sm text-white/75">{sel != null && meets[sel] ? <>{labels.meet} <b className="font-medium text-[#E6CB91]">{date(meets[sel]!.t)}</b></> : <span className="text-[11px] tracking-[0.18em] text-white/40 uppercase">{labels.hint}</span>}</p>
    </section>
  );
}
