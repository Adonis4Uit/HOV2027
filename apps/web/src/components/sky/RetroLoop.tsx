"use client";
// 3D idea 16 (approved 22/12): why a planet seems to go backwards. On the left the real orbits seen from above, on the right the
// path the planet draws among the stars seen from the Earth: the loop. Nothing turns back, it is a matter of overtaking.
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { PlayMark } from "@/components/ui/PlayMark";
import { type Pace, PaceButtons, RATE } from "@/components/ui/Player";
import { cn } from "@/lib/cn";

const D = Math.PI / 180;
/** Distance from the Sun (Earth = 1), days of one turn, tilt of the orbit, days shown before and after the loop, how far the tilt has turned. */
const P = {
  Mercury: { a: 0.387, T: 87.97, i: 7, span: 38, node: 35, c: "#D8C6B0" },
  Venus: { a: 0.723, T: 224.7, i: 3.4, span: 62, node: 25, c: "#F0D9A0" },
  Mars: { a: 1.524, T: 686.98, i: 1.85, span: 95, node: 40, c: "#E08A5A" },
} as const;
type Key = keyof typeof P;
const N = 240, R = 96, SW = 340, SH = 230;

/** Everything at a step of the film: Earth, planet, direction and height seen from the Earth. */
function at(k: Key, n: number) {
  const p = P[k], d = (n / N) * 2 * p.span - p.span;
  const e = -90 + (d / 365.25) * 360, q = -90 + (d / p.T) * 360;
  const E = [Math.cos(e * D), Math.sin(e * D)] as const, Q = [p.a * Math.cos(q * D), p.a * Math.sin(q * D)] as const;
  const x = Q[0] - E[0], y = Q[1] - E[1], z = p.a * Math.sin(p.i * D) * Math.sin((q + 90 + p.node) * D);
  return { E, Q, lon: Math.atan2(y, x) / D, lat: Math.atan2(z, Math.hypot(x, y)) / D, d };
}

export function RetroLoop() {
  const t = useTranslations("RetroLoop");
  const tb = useTranslations("Astrology.bodies");
  const [k, setK] = useState<Key>("Mercury");
  const [n, setN] = useState(N / 2);
  const [play, setPlay] = useState(false), [pace, setPace] = useState<Pace>(1);
  const box = useRef<HTMLDivElement>(null);
  const pos = useRef(N / 2);
  pos.current = n;
  // The loop of this planet fitted to the picture of the sky (east to the left, as when we look south).
  const sky = useMemo(() => {
    const raw = Array.from({ length: N + 1 }, (_, i) => at(k, i));
    const mid = raw[N / 2]!.lon;
    const lon = raw.map((r) => ((r.lon - mid + 540) % 360) - 180), lat = raw.map((r) => r.lat);
    const x0 = Math.min(...lon), x1 = Math.max(...lon), y0 = Math.min(...lat), y1 = Math.max(...lat);
    const r1 = (v: number) => Math.round(v * 10) / 10;
    const pts = lon.map((l, i) => [r1(SW - 26 - ((l - x0) / (x1 - x0)) * (SW - 52)), r1(SH - 62 - ((lat[i]! - y0) / (y1 - y0 || 1)) * (SH - 118))] as const);
    const back = lon.map((l, i) => { const a = lon[Math.max(0, i - 1)]!, b = lon[Math.min(N, i + 1)]!; return b < a; });
    return { pts, back };
  }, [k]);
  useEffect(() => {
    if (!play) return;
    let raf = 0, last = 0;
    const go = (now: number) => {
      const dt = last ? Math.min(60, now - last) : 16; last = now;
      const v = Math.min(N, pos.current + (dt / 42) * RATE[pace]);
      pos.current = v; setN(v);
      if (v < N) raf = requestAnimationFrame(go); else setPlay(false);
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [play, k, pace]);
  // It starts by itself the first time it is seen.
  useEffect(() => {
    const el = box.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { io.disconnect(); setN(0); pos.current = 0; setPlay(true); } }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const pick = (x: Key) => { setK(x); setN(0); pos.current = 0; setPlay(!matchMedia("(prefers-reduced-motion: reduce)").matches); if (matchMedia("(prefers-reduced-motion: reduce)").matches) setN(N / 2); };

  const i = Math.round(n), now = at(k, n), s = R / Math.max(1, P[k].a);
  const [px, py] = sky.pts[i]!, retro = sky.back[i]!;
  const line = (from: number, to: number) => sky.pts.slice(from, to + 1).map((q) => q.join(",")).join(" ");
  // The seen path cut where the direction changes, so that the backward piece has its own colour.
  const pieces: { a: number; b: number; r: boolean }[] = [];
  for (let j = 0; j < i; j++) { const l = pieces[pieces.length - 1]; if (l && l.r === sky.back[j]) l.b = j + 1; else pieces.push({ a: j, b: j + 1, r: sky.back[j]! }); }
  const ex = now.E[0] * s, ey = -now.E[1] * s, qx = now.Q[0] * s, qy = -now.Q[1] * s;
  const len = Math.hypot(qx - ex, qy - ey) || 1, far = 40;

  return (
    <div ref={box} className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5 md:p-7">
      <h3 className="font-display text-2xl leading-tight md:text-3xl">{t("title")}</h3>
      <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[#EDE6DA]/75">{t("lead")}</p>
      <div role="group" aria-label={t("choose")} className="mt-4 flex flex-wrap gap-2">
        {(Object.keys(P) as Key[]).map((x) => <button key={x} type="button" aria-pressed={x === k} onClick={() => pick(x)} className={cn("min-h-11 rounded-full border px-5 text-[14px] transition-colors", x === k ? "border-[#C9A46A] bg-[#C9A46A] text-[#0C0B0D]" : "border-white/25 hover:border-[#C9A46A]")}>{tb(x)}</button>)}
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-[1fr_1.35fr]">
        <figure className="overflow-hidden rounded-xl bg-black/35">
          <svg viewBox="-125 -125 250 250" className="mx-auto block h-auto w-full max-w-[340px]" role="img" aria-label={t("above")}>
            <circle r={s} fill="none" stroke="#7FA6D8" strokeOpacity=".45" />
            <circle r={P[k].a * s} fill="none" stroke={P[k].c} strokeOpacity=".5" />
            <line x1={ex} y1={ey} x2={qx + ((qx - ex) / len) * far} y2={qy + ((qy - ey) / len) * far} stroke={retro ? "#E58AA8" : "#C9A46A"} strokeWidth="1.2" strokeDasharray="3 4" />
            <circle r="16" fill="#FFCF6B" opacity=".18" /><circle r="8.5" fill="#FFD98A" />
            <circle cx={ex} cy={ey} r="6" fill="#6FA0DC" /><circle cx={qx} cy={qy} r="5" fill={P[k].c} />
          </svg>
          <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 pb-4 text-[13px] text-[#EDE6DA]/75"><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#6FA0DC]" />{t("earth")}</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full" style={{ background: P[k].c }} />{tb(k)}</span><span>{t("above")}</span></figcaption>
        </figure>
        <figure className="flex flex-col overflow-hidden rounded-xl bg-[linear-gradient(#0B0D1E,#17122B)]">
          <svg viewBox={`0 0 ${SW} ${SH}`} className="block h-auto w-full" role="img" aria-label={t("sky")}>
            {Array.from({ length: 46 }, (_, j) => <circle key={j} cx={(j * 71.3) % SW} cy={(j * 47.9 + ((j * j) % 31)) % SH} r={0.5 + (j % 3) * 0.35} fill="#fff" opacity={0.2 + (j % 4) * 0.12} />)}
            <polyline points={line(0, N)} fill="none" stroke="#fff" strokeOpacity=".13" strokeWidth="1.5" />
            {pieces.map((q) => <polyline key={q.a} points={line(q.a, q.b)} fill="none" stroke={q.r ? "#E58AA8" : "#E3C27E"} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />)}
            <circle cx={px} cy={py} r="13" fill={P[k].c} opacity=".2" /><circle cx={px} cy={py} r="5.5" fill={P[k].c} />
          </svg>
          <figcaption className="mt-auto px-4 pb-4 text-[13px] text-[#EDE6DA]/75">{t("sky")}</figcaption>
        </figure>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button type="button" aria-label={play ? t("stop") : t("play")} onClick={() => { if (!play && n >= N) { pos.current = 0; setN(0); } setPlay((v) => !v); }} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 hover:border-[#C9A46A]"><PlayMark on={play} /></button>
        <input type="range" min={0} max={N} value={i} aria-label={t("slider")} onChange={(e) => { setPlay(false); setN(Number(e.target.value)); }} className="h-9 min-w-0 flex-1 accent-[#C6A15B]" />
      </div>
      <PaceButtons pace={pace} setPace={setPace} className="mt-2" />
      <p className={cn("mt-2 min-h-12 text-[15px] leading-relaxed", retro ? "text-[#F0A9C0]" : "text-[#E3C27E]")}>{retro ? (k === "Mars" ? t("backOuter") : t("backInner", { planet: tb(k) })) : t("forward", { planet: tb(k) })}</p>
      <p className="text-[12px] text-[#EDE6DA]/50">{t("note")}</p>
    </div>
  );
}
