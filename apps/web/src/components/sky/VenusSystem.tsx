"use client";
// Idea 3D n. 1 (approved 21/12): «Venus's solar system» on the Home — the Sun, Mercury, Venus and the Earth where they
// really are today (mean orbits + the equation of the centre: within a degree or two), drawn in perspective. Drag
// sideways to turn the view, ▶ lets the days run, «Today» comes back. Tap a planet: its card (sign of today, retrograde
// or direct, link to its page). Still for «reduced motion» (no running time unless asked).
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type Key = "mercury" | "venus" | "earth";
type Today = Partial<Record<Key | "sun", { sign: string; retro?: boolean }>>;
type Labels = {
  title: string; lead: string; play: string; pause: string; today: string; hint: string;
  names: Record<Key | "sun", string>; now: string; retro: string; direct: string; open: string; here: string; close: string;
};

// Mean elements (J2000): L0 mean longitude, n degrees a day, ϖ perihelion, e eccentricity, a in AU.
const EL: Record<Key, { L0: number; n: number; w: number; e: number; a: number; col: [string, string]; r: number }> = {
  mercury: { L0: 252.25, n: 4.092339, w: 77.46, e: 0.2056, a: 0.387, col: ["#E7E1D6", "#6F6960"], r: 8 },
  venus: { L0: 181.98, n: 1.602131, w: 131.53, e: 0.0068, a: 0.723, col: ["#FFF1C8", "#C79A4E"], r: 15 },
  earth: { L0: 100.46, n: 0.985609, w: 102.94, e: 0.0167, a: 1, col: ["#BFE3F2", "#2C6B8F"], r: 13 },
};
/** Real surface maps (Solar System Scope, CC BY 4.0) in Storage, as on the 3D planet pages. */
const MAPS = "https://kwtphyuywrnlxulanqsd.supabase.co/storage/v1/object/public/media/gen/planets/";
const SURF: Record<Key | "sun", string> = { mercury: "mercury.jpg", venus: "venus_atmosphere.jpg", earth: "earth.jpg", sun: "sun.jpg"
};
const J2000 = Date.UTC(2000, 0, 1, 12);
/** Fixed scattered stars (a small hash, so server and browser draw the same ones). */
const STARS: [number, number, number][] = Array.from({ length: 70 }, (_, i) => {
  const h = (n: number) => { const x = Math.sin(n * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
  return [h(1), h(2), h(3) > 0.85 ? 1.3 : 0.6];
});
const rad = (d: number) => (d * Math.PI) / 180;
/** Heliocentric ecliptic longitude (deg) and distance (AU) on a date. */
export function helio(k: Key, t: number) {
  const { L0, n, w, e, a } = EL[k];
  const d = (t - J2000) / 86_400_000;
  const M = rad(L0 + n * d - w);
  const nu = M + 2 * e * Math.sin(M) + 1.25 * e * e * Math.sin(2 * M);
  return { lon: (((nu * 180) / Math.PI + w) % 360 + 360) % 360, r: (a * (1 - e * e)) / (1 + e * Math.cos(nu)) };
}

export function VenusSystem({ today, labels, className }: { today: Today; labels: Labels; className?: string }) {
  // «Reduced motion»: the surfaces do not turn.
  const [still, setStill] = useState(false);
  useEffect(() => setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  const [t, setT] = useState(() => Date.now());
  const [view, setView] = useState(-90);
  const [run, setRun] = useState(false);
  const [sel, setSel] = useState<Key | "sun" | null>(null);
  const drag = useRef<{ x: number; v: number; moved: boolean } | null>(null);
  const now0 = useRef(Date.now());

  useEffect(() => {
    if (!run) return;
    let raf = 0, last = performance.now();
    const loop = (ms: number) => { const dt = ms - last; last = ms; setT((x) => x + dt * 86_400_000 * 0.012); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [run]);

  // Orbits: radii by the square root of the real distance so Mercury is not lost next to the Sun.
  const W = 800, H = 440, cx = W / 2, cy = H / 2 + 10, tilt = 0.36;
  const R = (a: number) => 70 + Math.sqrt(a) * 250;
  const bodies = useMemo(() => (Object.keys(EL) as Key[]).map((k) => {
    const h = helio(k, t);
    const th = rad(h.lon + view);
    const rx = R(h.r);
    const x = cx + rx * Math.cos(th), y = cy + rx * tilt * Math.sin(th);
    const depth = (Math.sin(th) + 1) / 2; // 0 = far side, 1 = near
    return { k, x, y, depth, size: EL[k].r * (0.75 + depth * 0.5), lon: h.lon };
  }), [t, view]);
  const isToday = Math.abs(t - now0.current) < 86_400_000 / 2;
  const day = new Date(t);

  const card = sel && (
    <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-[#C6A15B]/40 bg-[#0C0B0D]/90 p-4 text-sm backdrop-blur sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-72">
      <div className="flex items-start justify-between gap-3">
        <p className="font-display text-2xl leading-none">{labels.names[sel]}</p>
        <button type="button" onClick={() => setSel(null)} className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/20 text-white/70 hover:border-[#C6A15B]" aria-label={labels.close}>×</button>
      </div>
      {sel === "earth" ? <p className="mt-2 text-white/70">{labels.here}</p> : (
        <>
          {today[sel] && isToday && <p className="mt-2 text-white/80">{labels.now} <b className="font-medium text-[#E6CB91]">{today[sel]!.sign}</b></p>}
          {sel !== "sun" && today[sel] && isToday && (
            <span className={cn("mt-2 inline-block rounded-full px-2.5 py-1 text-[9px] tracking-[0.18em] uppercase", today[sel]!.retro ? "bg-[#B4442F] text-white" : "bg-white/10 text-white/70")}>{today[sel]!.retro ? labels.retro : labels.direct}</span>
          )}
          <Link href={`/astrology/planets/${sel}`} className="mt-3 flex min-h-10 items-center justify-center rounded-full border border-[#C6A15B]/60 text-[10px] tracking-[0.22em] text-[#E6CB91] uppercase hover:bg-[#C6A15B] hover:text-[#0C0B0D]">{labels.open} →</Link>
        </>
      )}
    </div>
  );

  const planet = (b: (typeof bodies)[number]) => (
    <g key={b.k} role="button" tabIndex={0} aria-label={labels.names[b.k]} className="cursor-pointer outline-none" onClick={() => setSel(b.k)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSel(b.k); }}>
      <circle cx={b.x} cy={b.y} r={b.size + 14} fill="transparent" />
      {/* A small sphere: the real map turning slowly inside the disc, then the night side away from the Sun. */}
      <defs>
        <pattern id={`vs-map-${b.k}`} patternUnits="userSpaceOnUse" x={b.x - b.size} y={b.y - b.size} width={b.size * 4} height={b.size * 2}>
          <image href={MAPS + SURF[b.k]} width={b.size * 4} height={b.size * 2} preserveAspectRatio="none" />
          {!still && <animateTransform attributeName="patternTransform" type="translate" from="0 0" to={`${b.size * 4} 0`} dur={`${b.k === "venus" ? 90 : 40}s`} repeatCount="indefinite" />}
        </pattern>
        {(() => {
          const dx = cx - b.x, dy = cy - b.y, d = Math.hypot(dx, dy) || 1;
          return (
            <radialGradient id={`vs-sh-${b.k}`} gradientUnits="userSpaceOnUse" cx={b.x + (dx / d) * b.size * 0.55} cy={b.y + (dy / d) * b.size * 0.55} r={b.size * 1.55}>
              <stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="0.5" stopColor="#000" stopOpacity="0.12" /><stop offset="0.78" stopColor="#000" stopOpacity="0.7" /><stop offset="1" stopColor="#000" stopOpacity="0.92" />
            </radialGradient>
          );
        })()}
      </defs>
      <circle cx={b.x} cy={b.y} r={b.size} fill={`url(#vs-${b.k})`} />
      <circle cx={b.x} cy={b.y} r={b.size} fill={`url(#vs-map-${b.k})`} />
      <circle cx={b.x} cy={b.y} r={b.size} fill={`url(#vs-sh-${b.k})`} />
      {b.k === "venus" && <circle cx={b.x} cy={b.y} r={b.size + 1.5} fill="none" stroke="#FFE2A8" strokeOpacity="0.35" strokeWidth="1.5" />}
      {sel === b.k && <circle cx={b.x} cy={b.y} r={b.size + 6} fill="none" stroke="#C6A15B" strokeWidth="1.2" strokeDasharray="3 3" />}
      <text x={b.x} y={b.y + b.size + 16} textAnchor="middle" fontSize="11" letterSpacing="1.6" className="fill-white/60 uppercase">{labels.names[b.k]}</text>
    </g>
  );

  return (
    <section className={cn("relative overflow-hidden rounded-[28px] bg-[#07060A] text-[#F3ECE0]", className)} aria-label={labels.title}>
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 px-5 pt-6 sm:px-8 sm:pt-8">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[0.3em] text-[#C6A15B] uppercase">{labels.title}</p>
          <p className="mt-2 max-w-md font-display text-xl leading-snug text-white/85 sm:text-2xl">{labels.lead}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-white/55">{day.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</span>
          <button type="button" onClick={() => setRun((r) => !r)} className="h-9 rounded-full border border-white/20 px-4 text-[10px] tracking-[0.2em] uppercase hover:border-[#C6A15B]">{run ? labels.pause : labels.play}</button>
          <button type="button" disabled={isToday && !run} onClick={() => { setRun(false); setT(now0.current); }} className="h-9 rounded-full border border-white/20 px-4 text-[10px] tracking-[0.2em] uppercase hover:border-[#C6A15B] disabled:opacity-40">{labels.today}</button>
        </div>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full touch-pan-y select-none"
        onPointerDown={(e) => { drag.current = { x: e.clientX, v: view, moved: false }; }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 4) d.moved = true; setView(d.v + dx * 0.5); }}
        onPointerUp={() => { drag.current = null; }}
        onPointerLeave={() => { drag.current = null; }}
      >
        <defs>
          <radialGradient id="vs-sun" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#FFF6CF" /><stop offset="0.55" stopColor="#F7B733" /><stop offset="1" stopColor="#E0701C" stopOpacity="0" /></radialGradient>
          {(Object.keys(EL) as Key[]).map((k) => (
            <radialGradient key={k} id={`vs-${k}`} cx="35%" cy="35%" r="70%"><stop offset="0" stopColor={EL[k].col[0]} /><stop offset="1" stopColor={EL[k].col[1]} /></radialGradient>
          ))}
        </defs>
        {/* Stars */}
        {STARS.map(([x, y, r], i) => <circle key={i} cx={x * W} cy={y * H} r={r} className="fill-white/30" />)}
        {(Object.keys(EL) as Key[]).map((k) => {
          const rx = R(EL[k].a);
          return <ellipse key={k} cx={cx} cy={cy} rx={rx} ry={rx * tilt} fill="none" stroke={k === "venus" ? "#C6A15B" : "rgba(255,255,255,.18)"} strokeWidth={k === "venus" ? 1.2 : 0.8} strokeDasharray={k === "venus" ? undefined : "2 5"} />;
        })}
        {bodies.filter((b) => b.y < cy).sort((a, b) => a.depth - b.depth).map(planet)}
        <g role="button" tabIndex={0} aria-label={labels.names.sun} className="cursor-pointer outline-none" onClick={() => setSel("sun")} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSel("sun"); }}>
          <circle cx={cx} cy={cy} r={58} fill="url(#vs-sun)" />
          <defs>
            <pattern id="vs-map-sun" patternUnits="userSpaceOnUse" x={cx - 24} y={cy - 24} width={96} height={48}>
              <image href={MAPS + SURF.sun} width={96} height={48} preserveAspectRatio="none" />
              {!still && <animateTransform attributeName="patternTransform" type="translate" from="0 0" to="96 0" dur="120s" repeatCount="indefinite" />}
            </pattern>
          </defs>
          <circle cx={cx} cy={cy} r={24} fill="#FFE6A0" />
          <circle cx={cx} cy={cy} r={24} fill="url(#vs-map-sun)" opacity="0.85" />
        </g>
        {bodies.filter((b) => b.y >= cy).sort((a, b) => a.depth - b.depth).map(planet)}
      </svg>
      <p className="pointer-events-none px-5 pb-5 text-[10px] tracking-[0.2em] text-white/40 uppercase sm:px-8">{labels.hint}</p>
      {card}
    </section>
  );
}
