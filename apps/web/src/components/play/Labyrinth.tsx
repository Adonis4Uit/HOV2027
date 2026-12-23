"use client";
// New idea 71 (23/12): a labyrinth with a single way in. The finger walks a point of light along it while you think of a question; at the centre, a sentence.
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";

const RINGS = 6, R0 = 178, GAP = 26, OPEN = 0.08; // radii of the ways and half of the gap, in radians, at the outer ring
type Pt = [number, number];
/** The way: round after round, always turning back at the same side and going one ring in. */
function way(): Pt[] {
  const out: Pt[] = [], top = -Math.PI / 2;
  // It comes in from above, on the right of the wall.
  for (let r = R0 + 20; r > R0; r -= 3) out.push([200 + Math.cos(top + OPEN) * r, 200 + Math.sin(top + OPEN) * r]);
  for (let k = 0; k < RINGS; k++) {
    const r = R0 - k * GAP, open = (OPEN * R0) / r, a0 = k % 2 ? top - open + 2 * Math.PI : top + open, a1 = k % 2 ? top + open : top - open + 2 * Math.PI, n = Math.ceil((Math.abs(a1 - a0) * r) / 3);
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; out.push([200 + Math.cos(a) * r, 200 + Math.sin(a) * r]); }
    const [x, y] = out[out.length - 1]!, q = R0 - (k + 1) * GAP, b = k === RINGS - 1 ? 0 : (OPEN * R0) / q, side = k % 2 ? 1 : -1, end: Pt = k === RINGS - 1 ? [200, 200] : [200 + side * Math.sin(b) * q, 200 - Math.cos(b) * q], m = Math.ceil(Math.hypot(end[0] - x, end[1] - y) / 3);
    for (let i = 1; i <= m; i++) out.push([x + ((end[0] - x) * i) / m, y + ((end[1] - y) * i) / m]);
  }
  return out;
}

export function Labyrinth() {
  const t = useTranslations("Labyrinth");
  const lines = t.raw("lines") as string[];
  const pts = useMemo(way, []), d = useMemo(() => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(""), [pts]);
  const [p, setP] = useState(0), [say, setSay] = useState<number | null>(null), [walk, setWalk] = useState(false);
  const svg = useRef<SVGSVGElement>(null), down = useRef(false), cur = useRef(0);
  const to = (n: number) => { const v = Math.min(pts.length - 1, Math.max(0, n)); if (v === cur.current) return; cur.current = v; setP(v); if (v === pts.length - 1) { setSay(Math.floor(Math.random() * lines.length)); setWalk(false); down.current = false; navigator.vibrate?.(30); } };
  const follow = (e: React.PointerEvent) => {
    if (!down.current || say !== null || !svg.current) return;
    const b = svg.current.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 400, y = ((e.clientY - b.top) / b.height) * 416 - 16;
    // Only the stretch just ahead or behind counts: jumping over a wall does nothing.
    let best = -1, near = 26; for (let i = Math.max(0, cur.current - 40); i <= Math.min(pts.length - 1, cur.current + 26); i++) { const g = Math.hypot(pts[i]![0] - x, pts[i]![1] - y); if (g < near) { near = g; best = i; } }
    if (best >= 0) to(best);
  };
  useEffect(() => { if (!walk) return; let id = 0; const run = () => { to(cur.current + 2); id = requestAnimationFrame(run); }; id = requestAnimationFrame(run); return () => cancelAnimationFrame(id); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [walk]);
  const again = () => { cur.current = 0; setP(0); setSay(null); setWalk(false); }, [x, y] = pts[p]!, share = p / (pts.length - 1);
  return (
    <div className="grid items-center gap-8 overflow-hidden rounded-[22px] bg-[radial-gradient(80%_80%_at_50%_30%,#2F4A3C,#0D1713)] p-5 text-[#F1EBDD] md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:p-12">
      <svg ref={svg} viewBox="0 -16 400 416" role="img" aria-label={t("title")} className="mx-auto block w-full max-w-[460px] touch-none select-none"
        onPointerDown={(e) => { setWalk(false); down.current = true; e.currentTarget.setPointerCapture(e.pointerId); follow(e); }} onPointerMove={follow} onPointerUp={() => { down.current = false; }} onPointerCancel={() => { down.current = false; }}>
        <path d={d} fill="none" stroke="#5E8068" strokeWidth="25" strokeLinejoin="round" strokeLinecap="round" /><path d={d} fill="none" stroke="#17261F" strokeWidth="19" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="200" cy="200" r="21" fill="#17261F" stroke="#E8C27A" strokeWidth="1.5" /><path d="M200 184l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#E8C27A" opacity={0.35 + share * 0.65} />
        <path d={d} fill="none" stroke="#E8C27A" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray={`${share} 1`} opacity={p ? 0.8 : 0} />
        <circle cx={x} cy={y} r="17" fill="#FFE6A8" opacity=".25" /><circle cx={x} cy={y} r="8" fill="#FFF3D0" />
      </svg>
      <div>
        <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        {say === null ? <><p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/80">{t("lead")}</p>
          <div className="mt-6 flex flex-wrap gap-2"><button type="button" onClick={() => setWalk((v) => !v)} className="min-h-12 rounded-full bg-[#E8C27A] px-7 text-[15px] text-[#17261F]">{t(walk ? "pause" : "walk")}</button>{p > 0 && <button type="button" onClick={again} className="min-h-12 rounded-full border border-white/40 px-7 text-[15px]">{t("restart")}</button>}</div></>
          : <div aria-live="polite" className="mt-5 animate-[hov-fade-in_1s_both]"><p className="max-w-md font-display text-[clamp(1.5rem,3vw,2.1rem)] leading-tight text-[#FBE7B4]">{lines[say]}</p><button type="button" onClick={again} className="mt-6 min-h-12 rounded-full border border-white/40 px-7 text-[15px]">{t("again")}</button></div>}
      </div>
    </div>
  );
}
