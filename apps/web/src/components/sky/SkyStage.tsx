"use client";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { PALETTES } from "@/lib/style";

type Body = "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn";
const BODIES: Body[] = ["Moon", "Mercury", "Venus", "Sun", "Mars", "Jupiter", "Saturn"];
/** Stylised geocentric rings (not to scale): the Moon closest, Saturn outermost. */
const RING: Record<Body, number> = { Moon: 0.26, Mercury: 0.38, Venus: 0.5, Sun: 0.62, Mars: 0.74, Jupiter: 0.86, Saturn: 0.98 };
const COLOUR: Record<Body, string> = { Sun: "#F3C766", Moon: "#E6E3F0", Mercury: "#A9C4B4", Venus: "#F0A8BC", Mars: "#E0613F", Jupiter: "#C9A46A", Saturn: "#B9B2A0" };
const SIZE: Record<Body, number> = { Sun: 13, Moon: 9, Mercury: 5, Venus: 7, Mars: 6, Jupiter: 10, Saturn: 9 };
const GLYPH: Record<Body, string> = { Sun: "☉", Moon: "☽", Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄" };
const ZG: Record<Sign, string> = { aries: "♈", taurus: "♉", gemini: "♊", cancer: "♋", leo: "♌", virgo: "♍", libra: "♎", scorpio: "♏", sagittarius: "♐", capricorn: "♑", aquarius: "♒", pisces: "♓" };
const SPEEDS = [0, 1, 3600, 86400, 86400 * 7] as const; // seconds of sky per second of screen
type Pos = Record<Body, { lon: number; retro: boolean }>;

/**
 * The sky in 3D, full screen: the zodiac band in the colours of the signs and the seven planets on their rings at their
 * real longitudes, seen from the Earth at the centre. Drag to turn it, pinch / wheel to zoom; it turns by itself.
 * Time runs live (or faster: one hour, one day, one week per second), with a date picker; «birth» mode shows the sky
 * of a birth date. Tap a planet for its sign and its page. Still for reduced motion.
 */
export function SkyStage({ onClose, birth, signs }: { onClose: () => void; birth?: string | null; signs: Record<string, string> }) {
  const t = useTranslations("SkyStage");
  const tb = useTranslations("Astrology.bodies");
  const loc = useLocale();
  const cv = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"now" | "birth">(birth ? "birth" : "now");
  const [when, setWhen] = useState(() => (birth && mode === "birth" ? new Date(`${birth}T12:00:00`) : new Date()));
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [pos, setPos] = useState<Pos | null>(null);
  const [pick, setPick] = useState<Body | null>("Venus");
  const view = useRef({ yaw: -0.6, pitch: 0.55, zoom: 1, spin: true, drag: null as null | { x: number; y: number; yaw: number; pitch: number }, pinch: 0 });
  const hits = useRef<{ b: Body; x: number; y: number; r: number }[]>([]);
  const astro = useRef<typeof import("@hov/astro") | null>(null);
  const posRef = useRef<Pos | null>(null);
  const pickRef = useRef<Body | null>("Venus");
  posRef.current = pos;
  pickRef.current = pick;

  // The ephemeris loads once; positions follow the clock of the stage.
  useEffect(() => { void import("@hov/astro").then((m) => { astro.current = m; setWhen((w) => new Date(w)); }); }, []);
  useEffect(() => {
    const A = astro.current;
    if (!A) return;
    setPos(Object.fromEntries(BODIES.map((b) => [b, { lon: A.eclipticLongitude(b, when), retro: b === "Sun" || b === "Moon" ? false : A.isRetrograde(b, when) }])) as Pos);
  }, [when]);
  // The clock: live or faster.
  useEffect(() => {
    if (!speed) return;
    let last = performance.now(), raf = 0;
    const step = (now: number) => {
      const dt = (now - last) / 1000; last = now;
      if (speed === 1) setWhen((w) => (mode === "now" && Math.abs(w.getTime() - Date.now()) < 5000 ? new Date() : new Date(w.getTime() + dt * 1000)));
      else setWhen((w) => new Date(w.getTime() + dt * speed * 1000));
      raf = requestAnimationFrame(step);
    };
    // Live mode needs a new frame only every second or so.
    const id = speed === 1 ? setInterval(() => setWhen((w) => new Date(w.getTime() + 1000)), 1000) : 0;
    if (speed !== 1) raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); if (id) clearInterval(id); };
  }, [speed, mode]);

  // Drawing.
  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) view.current.spin = false;
    const stars = Array.from({ length: 260 }, () => [Math.random(), Math.random(), Math.random() * 1.2 + 0.2, Math.random()] as const);
    let raf = 0, last = performance.now();
    const draw = (now: number) => {
      const dt = (now - last) / 1000; last = now;
      const v = view.current;
      if (v.spin && !v.drag) v.yaw += dt * 0.06;
      const dpr = Math.min(2, devicePixelRatio || 1);
      const W = c.clientWidth, H = c.clientHeight;
      if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#06050A"; ctx.fillRect(0, 0, W, H);
      const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7);
      g.addColorStop(0, "rgba(90,60,140,0.22)"); g.addColorStop(1, "rgba(6,5,10,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (const [x, y, r, tw] of stars) { ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(now / 1400 + tw * 9)); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x * W, y * H, r, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
      const S = Math.min(W, H) * 0.42 * v.zoom;
      const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
      // Ecliptic plane: longitude λ → (cos λ, 0, sin λ), then yaw around Y and pitch around X, then perspective.
      const proj = (lon: number, rad: number, h = 0) => {
        const x0 = Math.cos(lon) * rad, z0 = -Math.sin(lon) * rad, y0 = h;
        const x1 = x0 * cy - z0 * sy, z1 = x0 * sy + z0 * cy;
        const y2 = y0 * cp - z1 * sp, z2 = y0 * sp + z1 * cp;
        const f = 3 / (3 + z2);
        return { x: W / 2 + x1 * S * f, y: H / 2 + y2 * S * f, z: z2, f };
      };
      // The zodiac band.
      for (let i = 0; i < 12; i++) {
        const s = SIGNS[i]!;
        ctx.beginPath();
        for (let k = 0; k <= 12; k++) { const p = proj(((i * 30 + k * 2.5) * Math.PI) / 180, 1.16); if (k) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
        for (let k = 12; k >= 0; k--) { const p = proj(((i * 30 + k * 2.5) * Math.PI) / 180, 1.04); ctx.lineTo(p.x, p.y); }
        ctx.closePath();
        ctx.fillStyle = PALETTES[s][1] + "55"; ctx.fill();
        ctx.strokeStyle = "rgba(198,161,91,0.45)"; ctx.lineWidth = 0.8; ctx.stroke();
        const m = proj(((i * 30 + 15) * Math.PI) / 180, 1.1);
        ctx.font = `${Math.round(15 * m.f)}px serif`; ctx.fillStyle = "#F3ECE0"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(ZG[s] + "\uFE0E", m.x, m.y);
      }
      // Rings.
      const pk = pickRef.current;
      for (const b of BODIES) {
        ctx.beginPath();
        for (let k = 0; k <= 96; k++) { const p = proj((k / 96) * Math.PI * 2, RING[b]); if (k) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
        ctx.strokeStyle = pk === b ? COLOUR[b] + "AA" : "rgba(243,236,224,0.12)"; ctx.lineWidth = pk === b ? 1.4 : 0.8; ctx.stroke();
      }
      // The Earth.
      const e = proj(0, 0);
      const eg = ctx.createRadialGradient(e.x - 3, e.y - 3, 1, e.x, e.y, 10 * e.f);
      eg.addColorStop(0, "#9CD3FF"); eg.addColorStop(1, "#1C4F8A");
      ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(e.x, e.y, 8 * e.f, 0, Math.PI * 2); ctx.fill();
      // Planets, far ones first.
      const P = posRef.current;
      const pick = pickRef.current;
      hits.current = [];
      if (P) {
        const list = BODIES.map((b) => ({ b, p: proj((P[b].lon * Math.PI) / 180, RING[b]) })).sort((a, z) => z.p.z - a.p.z);
        for (const { b, p } of list) {
          const r = SIZE[b] * p.f * (pick === b ? 1.25 : 1);
          ctx.strokeStyle = COLOUR[b] + "55"; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.setLineDash([]);
          const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.2);
          glow.addColorStop(0, COLOUR[b] + "AA"); glow.addColorStop(1, COLOUR[b] + "00");
          ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = COLOUR[b]; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
          if (b === "Saturn") { ctx.strokeStyle = "#E8DDC2"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 1.9, r * 0.6, -0.4, 0, Math.PI * 2); ctx.stroke(); }
          ctx.font = `${Math.round(12 * p.f)}px serif`; ctx.fillStyle = "#F3ECE0"; ctx.fillText(GLYPH[b] + (P[b].retro ? " ℞" : ""), p.x, p.y - r - 10 * p.f);
          hits.current.push({ b, x: p.x, y: p.y, r: Math.max(18, r * 2) });
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Esc closes; the page behind does not scroll.
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    const o = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.documentElement.style.overflow = o; };
  }, [onClose]);

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const v = view.current;
    v.drag = { x: e.clientX, y: e.clientY, yaw: v.yaw, pitch: v.pitch };
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const v = view.current;
    if (!v.drag) return;
    v.yaw = v.drag.yaw + (e.clientX - v.drag.x) * 0.008;
    v.pitch = Math.max(-0.1, Math.min(1.45, v.drag.pitch + (e.clientY - v.drag.y) * 0.006));
  };
  const up = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const v = view.current;
    const moved = v.drag ? Math.hypot(e.clientX - v.drag.x, e.clientY - v.drag.y) : 99;
    v.drag = null;
    if (moved < 6) {
      const r = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const h = hits.current.find((q) => Math.hypot(q.x - x, q.y - y) < q.r);
      if (h) setPick(h.b);
    }
  };
  const setNow = useCallback(() => { setMode("now"); setWhen(new Date()); setSpeed(1); }, []);
  const setBirth = useCallback(() => { if (!birth) return; setMode("birth"); setWhen(new Date(`${birth}T12:00:00`)); setSpeed(0); }, [birth]);
  const signOf = (lon: number) => SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)]!;
  const dateStr = when.toISOString().slice(0, 16);
  const btn = "inline-flex h-10 shrink-0 items-center rounded-full border border-white/20 px-3 text-[11px] tracking-[0.12em] uppercase transition hover:border-[#C6A15B]";
  const sel = pick && pos ? { b: pick, sign: signOf(pos[pick].lon), deg: Math.floor(pos[pick].lon % 30), retro: pos[pick].retro } : null;

  const ui = (
    <div role="dialog" aria-modal="true" aria-label={t("title")} className="fixed inset-0 z-[90] bg-[#06050A] text-[#F3ECE0]">
      <canvas ref={cv} className="absolute inset-0 h-full w-full touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => (view.current.drag = null)} onWheel={(e) => { view.current.zoom = Math.max(0.6, Math.min(2.4, view.current.zoom * (e.deltaY < 0 ? 1.08 : 0.93))); }} />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3 sm:p-5">
        <div className="pointer-events-auto">
          <p className="text-[10px] tracking-[0.3em] text-[#C6A15B] uppercase">{mode === "birth" ? t("birthKicker") : t("liveKicker")}</p>
          <p className="mt-1 font-display text-2xl">{new Intl.DateTimeFormat(loc, { dateStyle: "long", timeStyle: "short" }).format(when)}</p>
        </div>
        <div className="pointer-events-auto flex flex-wrap gap-1.5">
          <button type="button" onClick={setNow} className={cn(btn, mode === "now" && speed === 1 && "border-[#C6A15B] text-[#C6A15B]")}>● {t("now")}</button>
          {birth && <button type="button" onClick={setBirth} className={cn(btn, mode === "birth" && "border-[#C6A15B] text-[#C6A15B]")}>✦ {t("birth")}</button>}
          <button type="button" onClick={() => (view.current.spin = !view.current.spin)} className={btn}>⟳ {t("turn")}</button>
          <button type="button" onClick={onClose} className="inline-flex h-10 items-center rounded-full bg-[#F3ECE0] px-4 text-[11px] tracking-[0.14em] text-[#06050A] uppercase">✕ {t("close")}</button>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-3 sm:p-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {SPEEDS.map((s) => <button key={s} type="button" onClick={() => setSpeed(s)} className={cn(btn, speed === s && "border-[#C6A15B] bg-[#C6A15B] text-[#06050A]")}>{t(`speed.${s}` as "speed.0")}</button>)}
          <input type="datetime-local" value={dateStr} onChange={(e) => { const d = new Date(e.target.value); if (!Number.isNaN(d.getTime())) { setWhen(d); setSpeed(0); } }} className="h-10 rounded-full border border-white/20 bg-transparent px-3 text-[12px] [color-scheme:dark]" />
        </div>
        {sel && (
          <div className="w-full rounded-2xl border border-white/15 bg-black/50 p-4 backdrop-blur lg:w-80">
            <p className="text-[10px] tracking-[0.24em] uppercase" style={{ color: COLOUR[sel.b] }}>{GLYPH[sel.b]} {tb(sel.b)}{sel.retro ? ` · ℞ ${t("retro")}` : ""}</p>
            <p className="mt-1 font-display text-2xl">{signs[sel.sign]} {sel.deg}°</p>
            <div className="mt-3 flex flex-wrap gap-2 text-[10px] tracking-[0.18em] uppercase">
              <Link href={`/astrology/planets/${sel.b.toLowerCase()}`} className="rounded-full border border-white/20 px-3 py-1.5 hover:border-[#C6A15B]">{t("planetPage")} →</Link>
              <Link href={`/horoscope/${sel.sign}`} className="rounded-full border border-white/20 px-3 py-1.5 hover:border-[#C6A15B]">{signs[sel.sign]} →</Link>
            </div>
          </div>
        )}
      </div>
      <p className="pointer-events-none absolute top-1/2 left-1/2 hidden -translate-x-1/2 translate-y-[45vh] text-[11px] text-white/40 sm:block">{t("hint")}</p>
    </div>
  );
  return typeof document === "undefined" ? null : createPortal(ui, document.body);
}

/** The button that opens the live sky (or a birth sky) full screen. */
export function SkyStageButton({ label, birth, signs, className }: { label: string; birth?: string | null; signs: Record<string, string>; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>{label}</button>
      {open && <SkyStage onClose={() => setOpen(false)} birth={birth} signs={signs} />}
    </>
  );
}
