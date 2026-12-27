"use client";
// Idea 3D n. 4 (approved 21/12, real 3D since 22/12): the pentagram of Venus. Seen from the Earth, Venus draws a rose
// with five loops in eight years; the loops point at the five meetings with the Sun (inferior conjunctions), which make
// a pentagram. The line traces itself while the years run; drag to turn it, move the years with the slider, and switch
// to «tower of time»: the same rose rising year after year. Still for «reduced motion».
import { useEffect, useMemo, useRef, useState } from "react";
import { PlayBar, usePlayer } from "@/components/ui/Player";
import { cn } from "@/lib/cn";
import { helio } from "./VenusSystem";

const DAY = 86_400_000;
const rad = (d: number) => (d * Math.PI) / 180;
const DAYS = 8 * 365;
const STEP = 2;
/** Venus as seen from the Earth (AU, ecliptic plane). */
function geo(t: number) {
  const v = helio("venus", t), e = helio("earth", t);
  return { x: v.r * Math.cos(rad(v.lon)) - e.r * Math.cos(rad(e.lon)), y: v.r * Math.sin(rad(v.lon)) - e.r * Math.sin(rad(e.lon)) };
}
const mix = (a: number[], b: number[], k: number) => a.map((x, i) => Math.round(x + (b[i]! - x) * k)).join(",");

type Labels = { title: string; lead: string; replay: string; meet: string; hint: string; flat: string; tower: string; years: string };

export function VenusRose({ labels, className, locale }: { labels: Labels; className?: string; locale: string }) {
  const start = useMemo(() => Date.UTC(new Date().getUTCFullYear(), 0, 1), []);
  const { pts, meets } = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= DAYS; i += STEP) { const g = geo(start + i * DAY); pts.push([g.x, g.y]); }
    // Inferior conjunctions: Venus overtakes the Earth (same heliocentric longitude, Venus coming from behind).
    const meets: { t: number; k: number; x: number; y: number }[] = [];
    let prev = ((helio("venus", start).lon - helio("earth", start).lon) + 540) % 360 - 180;
    for (let i = 1; i <= DAYS; i++) {
      const t = start + i * DAY;
      const diff = ((helio("venus", t).lon - helio("earth", t).lon) + 540) % 360 - 180;
      if (prev < 0 && diff >= 0) { const g = geo(t); meets.push({ t, k: i / DAYS, x: g.x, y: g.y }); }
      prev = diff;
    }
    return { pts, meets };
  }, [start]);

  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [p, setP] = useState(1);
  const [tower, setTower] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  // The drawing loop reads everything from here, so React does not redraw the page at every frame.
  const st = useRef({ p: 1, play: false, yaw: 0, spin: 0, m: 0, tower: false, sel: null as number | null });
  st.current.tower = tower;
  st.current.sel = sel;
  const setYears = (k: number) => { st.current.play = false; st.current.p = k; setP(k); };
  const replay = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setYears(1); return; }
    st.current.p = 0; st.current.play = true; setP(0); setSel(null);
  };

  const years = usePlayer({ at: p, set: setYears, min: 0, max: 1, secs: 14, box: host });

  useEffect(() => {
    const el = host.current, cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const s = st.current;
    let W = 0, H = 0, raf = 0, seen = false, last = 0, shown = -1;
    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = el.clientWidth; H = el.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    /** A point of the rose (k = moment, 0…1) on the screen: turned round the time axis, then seen from above or aside. */
    const at = (x: number, y: number, k: number) => {
      const R = Math.min(W, H) * (0.27 - 0.055 * s.m);
      const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
      const X = (x * c - y * n) * R, Y = (x * n + y * c) * R, Z = (k - 0.5) * H * 0.62 * s.m;
      const pitch = rad(16 + 54 * s.m);
      const depth = -Y * Math.sin(pitch) + Z * Math.cos(pitch);
      const f = 1100 / (1100 - depth);
      return { x: W / 2 + X * f, y: H / 2 - (Y * Math.cos(pitch) + Z * Math.sin(pitch)) * f, d: depth / (Math.min(W, H) * 0.5), f };
    };
    const points = () => meets.map((m) => ({ ...at(m.x, m.y, m.k), k: m.k }));
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      // The time axis (tower) and the Earth, which stays in the middle.
      if (s.m > 0.02) {
        const a = at(0, 0, 0), b = at(0, 0, 1);
        ctx.strokeStyle = `rgba(127,179,213,${0.28 * s.m})`; ctx.lineWidth = 1; ctx.setLineDash([2, 6]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.font = "10px ui-monospace, monospace"; ctx.textAlign = "left";
        const y0 = new Date(start).getUTCFullYear();
        for (let i = 0; i <= 8; i += 2) { const q = at(0, 0, i / 8); ctx.fillStyle = `rgba(243,236,224,${0.5 * s.m})`; ctx.fillText(String(y0 + i), q.x + 13, q.y + 3); }
      }
      const end = Math.max(1, Math.round(s.p * (pts.length - 1)));
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      const CH = 10;
      for (let i = 0; i < end; i += CH) {
        const to = Math.min(end, i + CH), k = i / (pts.length - 1);
        let d = 0;
        ctx.beginPath();
        for (let j = i; j <= to; j++) { const q = at(pts[j]![0], pts[j]![1], j / (pts.length - 1)); d = q.d; if (j === i) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); }
        const near = Math.max(0, Math.min(1, 0.5 + d * 0.6));
        ctx.strokeStyle = `rgba(${mix([243, 213, 138], [200, 82, 58], k)},${(0.45 + 0.55 * near).toFixed(2)})`;
        ctx.lineWidth = 0.9 + 1.1 * near;
        ctx.stroke();
      }
      // The five meetings, and the star that joins them once they are all there.
      const ms = points();
      if (ms.length >= 5 && s.p >= ms[4]!.k) {
        ctx.strokeStyle = "rgba(230,203,145,.55)"; ctx.lineWidth = 1;
        ctx.beginPath(); [0, 1, 2, 3, 4].forEach((i) => (i ? ctx.lineTo(ms[i]!.x, ms[i]!.y) : ctx.moveTo(ms[i]!.x, ms[i]!.y))); ctx.closePath(); ctx.stroke();
      }
      const e = at(0, 0, s.m > 0.02 ? s.p : 0.5);
      const g = ctx.createRadialGradient(e.x - 2, e.y - 2, 0, e.x, e.y, 9);
      g.addColorStop(0, "#CFE6F5"); g.addColorStop(0.5, "#6FA6CC"); g.addColorStop(1, "#1F4664");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y, 7, 0, 7); ctx.fill();
      ms.forEach((m, i) => {
        if (m.k > s.p) return;
        const on = s.sel === i;
        ctx.shadowColor = "rgba(230,190,120,.9)"; ctx.shadowBlur = on ? 18 : 8;
        ctx.fillStyle = on ? "#FFE6B0" : "#C6A15B"; ctx.beginPath(); ctx.arc(m.x, m.y, (on ? 6.5 : 4.2) * m.f, 0, 7); ctx.fill();
        ctx.shadowBlur = 0;
      });
      // Venus herself, at the head of the line.
      if (s.p < 1) {
        const q = at(pts[end]![0], pts[end]![1], s.p);
        ctx.shadowColor = "rgba(255,226,170,1)"; ctx.shadowBlur = 20; ctx.fillStyle = "#FFF3D6";
        ctx.beginPath(); ctx.arc(q.x, q.y, 5.5, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      }
    };
    let drag: { x: number; y: number; yaw: number; moved: boolean } | null = null;
    const tick = (now: number) => {
      const dt = Math.min(50, now - (last || now)); last = now;
      if (s.play) { s.p = Math.min(1, s.p + dt / 9000); if (s.p >= 1) s.play = false; }
      if (Math.abs(s.p - shown) > 0.012 || (s.p === 1 && shown !== 1)) { shown = s.p; setP(s.p); }
      const goal = s.tower ? 1 : 0;
      s.m = reduce ? goal : Math.abs(goal - s.m) < 0.002 ? goal : s.m + (goal - s.m) * Math.min(1, dt / 220);
      if (!drag) { s.yaw += s.spin * dt; s.spin += ((reduce ? 0 : 0.00009) - s.spin) * Math.min(1, dt / 500); }
      draw();
      raf = seen ? requestAnimationFrame(tick) : 0;
    };
    const io = new IntersectionObserver(([en]) => {
      const first = !!en?.isIntersecting && !seen && shown === -1 && !reduce;
      seen = !!en?.isIntersecting;
      if (first) { s.p = 0; s.play = true; }
      if (seen && !raf) { last = 0; raf = requestAnimationFrame(tick); }
    }, { threshold: 0.2 });
    io.observe(el);
    const down = (ev: PointerEvent) => { drag = { x: ev.clientX, y: ev.clientY, yaw: s.yaw, moved: false }; s.spin = 0; el.setPointerCapture(ev.pointerId); };
    const move = (ev: PointerEvent) => {
      if (!drag) return;
      const dx = ev.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6) return;
      drag.moved = true;
      const y = drag.yaw - dx * 0.008;
      s.spin = Math.max(-0.004, Math.min(0.004, (y - s.yaw) / 16));
      s.yaw = y;
    };
    const up = (ev: PointerEvent) => {
      const tap = drag && !drag.moved && ev.type === "pointerup";
      drag = null;
      if (!tap) return;
      const b = el.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top;
      let best = -1, bd = 28;
      points().forEach((m, i) => { const d = Math.hypot(m.x - x, m.y - y); if (m.k <= s.p && d < bd) { bd = d; best = i; } });
      setSel(best >= 0 ? best : null);
    };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up);
    };
  }, [pts, meets, start]);

  const date = (t: number) => new Date(t).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  const short = (t: number) => new Date(t).toLocaleDateString(locale, { month: "short", year: "numeric" });
  const pill = "h-10 rounded-full border px-4 text-[11px] tracking-[0.14em] uppercase transition-colors";

  return (
    <section className={cn("relative overflow-hidden rounded-[28px] bg-[#07060A] p-5 text-[#F3ECE0] sm:p-8", className)} aria-label={labels.title}>
      <p className="text-[11px] tracking-[0.24em] text-[#C6A15B] uppercase">{labels.title}</p>
      <p className="mt-2 max-w-lg font-display text-xl leading-snug text-white/85 sm:text-2xl">{labels.lead}</p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {([[false, labels.flat], [true, labels.tower]] as const).map(([k, l]) => (
          <button key={l} type="button" aria-pressed={tower === k} onClick={() => setTower(k)} className={cn(pill, tower === k ? "border-[#C6A15B] bg-[#C6A15B] text-[#0C0B0D]" : "border-white/20 hover:border-[#C6A15B]")}>{l}</button>
        ))}
        <button type="button" onClick={() => { years.stop(); replay(); }} className={cn(pill, "border-white/20 hover:border-[#C6A15B]")}>↻ {labels.replay}</button>
      </div>
      <div ref={host} className="relative mx-auto mt-3 aspect-square w-full max-w-[560px] cursor-grab touch-pan-y select-none active:cursor-grabbing">
        <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
      </div>
      <label className="mx-auto mt-2 flex max-w-[560px] items-center gap-3">
        <span className="sr-only">{labels.years}</span>
        <input type="range" min={0} max={1000} value={Math.round(p * 1000)} onChange={(e) => { years.stop(); setYears(Number(e.target.value) / 1000); }} className="h-8 min-w-0 flex-1 accent-[#C6A15B]" />
        <span className="w-10 font-mono text-xs text-white/70">{new Date(start + DAYS * DAY * p).getUTCFullYear()}</span>
      </label>
      <PlayBar p={years} className="mt-1 justify-center" />
      {/* The five meetings, also as buttons */}
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {meets.slice(0, 5).map((m, i) => (
          <button key={m.t} type="button" aria-pressed={sel === i} onClick={() => { if (m.k > st.current.p) setYears(1); setSel(sel === i ? null : i); }} className={cn("h-9 rounded-full border px-3 text-xs", sel === i ? "border-[#C6A15B] text-[#E6CB91]" : "border-white/15 text-white/60 hover:border-white/40", m.k > p && "opacity-40")}>{short(m.t)}</button>
        ))}
      </div>
      <p className="mt-3 min-h-5 text-center text-sm text-white/75">{sel != null && meets[sel] ? <>{labels.meet} <b className="font-medium text-[#E6CB91]">{date(meets[sel]!.t)}</b></> : <span className="text-xs text-white/50">{labels.hint}</span>}</p>
    </section>
  );
}
