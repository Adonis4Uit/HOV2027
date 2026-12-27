"use client";
import { CardName } from "@/components/matrix/CardName";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { ageAt, ageLine, ageOn, LINES, ROLE, type ProKey, type ProMatrix } from "@/lib/matrix-pro";
import type { Lang } from "@/lib/tarot";
import { ArcanumCard } from "./ArcanumCard";
import { useMatrixLook } from "@/lib/matrix-look";
import { inkOn, TONE } from "./MatrixFull";
import { useOracle } from "./OracleProvider";

const C = 220, R = 180, D = R * Math.SQRT1_2;
const at = (dx: number, dy: number, f: number): [number, number] => [C + dx * f, C + dy * f];
const DIR: Record<string, [number, number]> = { A: [-R, 0], B: [0, -R], C: [R, 0], D: [0, R], F: [-D, -D], G: [D, -D], H: [D, D], I: [-D, D] };
/** Same layout as the flat octagram, plus a «depth» for each point: the centre comes forward, the outside goes back. */
const POS: Partial<Record<ProKey, [number, number, number]>> = (() => {
  const p: Partial<Record<ProKey, [number, number, number]>> = { E: [C, C, 60] };
  for (const k of ["A", "B", "C", "D"] as const) {
    const [x, y] = DIR[k]!;
    p[k] = [...at(x, y, 1), 0];
    p[`${k}1` as ProKey] = [...at(x, y, 0.8), 14];
    p[`${k}2` as ProKey] = [...at(x, y, 0.62), 26];
    p[`${k}3` as ProKey] = [...at(x, y, 0.42), 40];
  }
  for (const k of ["F", "G", "H", "I"] as const) {
    const [x, y] = DIR[k]!;
    p[k] = [...at(x, y, 1), -10];
    p[`${k}1` as ProKey] = [...at(x, y, 0.8), 4];
    p[`${k}2` as ProKey] = [...at(x, y, 0.62), 16];
  }
  const c2 = p.C2!, d2 = p.D2!;
  const bal: [number, number, number] = [(c2[0] + d2[0]) / 2 + 18, (c2[1] + d2[1]) / 2 + 18, 34];
  p.family = [C + 46, C, 50]; p.common = [C + 74, C, 46];
  p.balance = bal;
  p.money = [(c2[0] + bal[0]) / 2 + 22, (c2[1] + bal[1]) / 2 - 4, 30];
  p.love = [(d2[0] + bal[0]) / 2 - 4, (d2[1] + bal[1]) / 2 + 22, 30];
  return p;
})();
const BIG = new Set<ProKey>(["A", "B", "C", "D", "E", "F", "G", "H", "I"]);
/** One colour for each line, so a path reads at a glance. */
const LINE_COLOUR: Record<string, string> = { personality: "#E8C547", talent: "#9B6BFF", money: "#3FBF7F", karma: "#D9463B", love: "#F07BA8", father: "#4B8BFF", mother: "#3FB6E0", heart: "#F08A3C", work: "#C6A15B" };
/** The order the points light up in the opening animation: centre, the cross, the square, then the inner points. */
const ORDER: ProKey[] = ["E", "family", "common", "A", "B", "C", "D", "F", "G", "H", "I", "A1", "B1", "C1", "D1", "F1", "G1", "H1", "I1", "A2", "B2", "C2", "D2", "F2", "G2", "H2", "I2", "A3", "B3", "C3", "D3", "balance", "money", "love"];

/**
 * The Venus Matrix full screen: a 3D octagram (real projection, pivot on the centre) you tilt by dragging (or that turns slowly by itself), points
 * that light up one by one, coloured paths (personality, talent, money, karma, love, father, mother, heart, work),
 * the ring of the ages with today marked, and for every point its card, energy and advice. Esc or ✕ closes it.
 */
export function MatrixStage({ m, date, lang, sel, onSel, onClose }: { m: ProMatrix; date?: string; lang: Lang; sel: ProKey; onSel: (k: ProKey) => void; onClose: () => void }) {
  const t = useTranslations("MatrixPro");
  const { arcanum } = useOracle();
  // The complete look: colours of the chakras, the 64 numbers of the ages, the two strengths beside the centre.
  const full = useMatrixLook().look === "full";
  const has = (k: ProKey) => (full ? k !== "C3" && k !== "D3" : k !== "family" && k !== "common");
  // A real 3D view: yaw turns around the vertical axis, pitch tilts it; the centre stays at the centre of the screen.
  const [view, setView] = useState({ yaw: -18, pitch: 22 });
  const [spin, setSpin] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [path, setPath] = useState<string | null>(null);
  const [lit, setLit] = useState(0);
  const [sheet, setSheet] = useState(true);
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; z: number } | null>(null);
  const reduce = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);

  // Opening animation: the points light up one after the other (all at once with «reduce motion»).
  useEffect(() => {
    reduce.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce.current) { setLit(ORDER.length); setSpin(false); return; }
    let i = 0;
    const id = setInterval(() => { i += 1; setLit(i); if (i >= ORDER.length) clearInterval(id); }, 55);
    return () => clearInterval(id);
  }, []);
  // A slow sway while nobody touches it: it turns left and right, so the depth shows and the numbers stay readable.
  useEffect(() => {
    if (!spin) return;
    let raf = 0;
    const t0 = performance.now();
    const base = view.yaw;
    const step = (now: number) => {
      const s = (now - t0) / 1000;
      setView((v) => ({ ...v, yaw: base + Math.sin(s * 0.35) * 32 }));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spin]);
  // Esc closes, the page behind does not scroll.
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    const o = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.documentElement.style.overflow = o; };
  }, [onClose]);
  // The mouse wheel zooms (not the page).
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => { e.preventDefault(); setZoom((z) => Math.min(2.6, Math.max(0.6, z * (e.deltaY > 0 ? 0.92 : 1.08)))); };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  const shown = useMemo(() => new Set(ORDER.slice(0, lit)), [lit]);
  const hot = useMemo(() => new Set(path ? LINES[path] ?? [] : Object.values(LINES).find((l) => l.includes(sel)) ?? [sel]), [path, sel]);
  const colourOf = (k: ProKey) => {
    const name = path ?? Object.keys(LINES).find((n) => LINES[n]!.includes(k));
    return name && LINES[name]!.includes(k) ? LINE_COLOUR[name] ?? "#C6A15B" : "#C6A15B";
  };
  // Projection of a point (x, y around the centre, z toward the viewer) to the 440 × 440 stage.
  const proj = useCallback((x: number, y: number, z: number) => {
    const a = (view.yaw * Math.PI) / 180, b = (view.pitch * Math.PI) / 180;
    const X = x - C, Y = y - C, Z = (z - 60) * 1.25; // the pivot is the centre (E), so it never leaves the middle
    const x1 = X * Math.cos(a) + Z * Math.sin(a), z1 = -X * Math.sin(a) + Z * Math.cos(a);
    const y2 = Y * Math.cos(b) - z1 * Math.sin(b), z2 = Y * Math.sin(b) + z1 * Math.cos(b);
    const f = (900 / (900 - z2 - 40)) * zoom;
    return { x: C + x1 * f, y: C + y2 * f, z: z2, f };
  }, [view, zoom]);
  const P = useMemo(() => Object.fromEntries((Object.keys(POS) as ProKey[]).map((k) => { const [x, y, z] = POS[k]!; return [k, proj(x, y, z)]; })) as Record<ProKey, { x: number; y: number; z: number; f: number }>, [proj]);
  const ln = (x: ProKey, y: ProKey, o = 1, colour?: string, w?: number) => <line x1={P[x].x} y1={P[x].y} x2={P[y].x} y2={P[y].y} opacity={o} stroke={colour} strokeWidth={w} />;
  const line = useMemo(() => (date ? ageLine(m) : []), [m, date]);
  const age = date ? ageOn(date) : null;
  const now = date && line.length ? ageAt(line, age!).now : null;
  const card = arcanum(m[sel]);
  const role = ROLE[sel];
  // Ring of the ages and a field of stars, both in 3D.
  const ring = useMemo(() => Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * Math.PI * 2; const q = proj(C + Math.cos(a) * (R + 26), C + Math.sin(a) * (R + 26), -6); return `${q.x.toFixed(1)},${q.y.toFixed(1)}`; }).join(" "), [proj]);
  const stars = useMemo(() => Array.from({ length: 70 }, (_, i) => { const r = (n: number) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }; return [C + (r(1) - 0.5) * 760, C + (r(2) - 0.5) * 760, (r(3) - 0.5) * 260, 0.4 + r(4) * 1.2] as const; }), []);
  const order = useMemo(() => (Object.keys(POS) as ProKey[]).filter((k) => (full ? k !== "C3" && k !== "D3" : k !== "family" && k !== "common")).sort((a, b) => P[a].z - P[b].z), [P, full]);

  const down = useCallback((e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setSpin(false);
    if (touches.current.size === 2) {
      const [a, b] = [...touches.current.values()];
      pinch.current = { d: Math.hypot(a!.x - b!.x, a!.y - b!.y), z: zoom };
      drag.current = null;
    } else drag.current = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch };
  }, [view, zoom]);
  const move = useCallback((e: React.PointerEvent) => {
    if (touches.current.has(e.pointerId)) touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && touches.current.size === 2) {
      const [a, b] = [...touches.current.values()];
      const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      setZoom(Math.min(2.6, Math.max(0.6, pinch.current.z * (d / (pinch.current.d || 1)))));
      return;
    }
    const d = drag.current;
    if (!d) return;
    setView({ yaw: d.yaw + (e.clientX - d.x) * 0.35, pitch: Math.max(-70, Math.min(75, d.pitch + (e.clientY - d.y) * 0.3)) });
  }, []);
  const up = useCallback((e: React.PointerEvent) => {
    touches.current.delete(e.pointerId);
    if (touches.current.size < 2) pinch.current = null;
    if (!touches.current.size) drag.current = null;
  }, []);

  const ui = (
    <div role="dialog" aria-modal="true" aria-label={t("title")} className="fixed inset-0 z-[90] flex flex-col bg-[#07060A] text-[#F3ECE0] lg:flex-row">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-70" style={{ background: "radial-gradient(60% 60% at 50% 45%, rgba(155,107,255,.18), transparent 70%), radial-gradient(40% 40% at 80% 10%, rgba(198,161,91,.14), transparent 70%)" }} />

      {/* The stage */}
      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 p-3 sm:p-5">
          <p className="min-w-0 truncate text-[11px] tracking-[0.24em] text-[#C6A15B] uppercase">{t("kicker")}</p>
          <div className="flex shrink-0 gap-1.5">
            <button type="button" onClick={() => setSpin((s) => !s)} aria-pressed={spin} className={cn("h-10 rounded-full border px-3 text-[11px] tracking-[0.14em] uppercase", spin ? "border-[#C6A15B] text-[#C6A15B]" : "border-white/20")}>{t("stageSpin")}</button>
            <button type="button" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(2)))} aria-label={t("stageZoomOut")} className="h-10 w-10 rounded-full border border-white/20 text-lg">−</button>
            <button type="button" onClick={() => setZoom((z) => Math.min(2.6, +(z + 0.2).toFixed(2)))} aria-label={t("stageZoomIn")} className="h-10 w-10 rounded-full border border-white/20 text-lg">+</button>
            <button type="button" onClick={() => { setView({ yaw: -18, pitch: 22 }); setZoom(1); setPath(null); }} aria-label={t("stageReset")} className="h-10 w-10 rounded-full border border-white/20"><span aria-hidden className="text-base">↺</span></button>
            <button type="button" onClick={onClose} aria-label={t("stageClose")} className="h-10 w-10 rounded-full bg-[#F3ECE0] text-[#07060A]"><Icon name="close" className="mx-auto h-4 w-4" /></button>
          </div>
        </div>

        <div ref={stageRef} className="absolute inset-0 flex touch-none items-center justify-center pt-14 pb-24" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <svg viewBox="0 0 440 440" className="aspect-square h-auto max-h-full w-[min(100vw,100%)] max-w-full overflow-visible lg:w-auto lg:h-full" role="img" aria-label={t("title")}>
            <defs>
              <radialGradient id="hov-ms-sun" cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#FFF4CF" /><stop offset=".45" stopColor="#E8C770" /><stop offset="1" stopColor="#8A6A2E" /></radialGradient>
              <radialGradient id="hov-ms-halo"><stop offset="0" stopColor="#E8C770" stopOpacity=".55" /><stop offset="1" stopColor="#E8C770" stopOpacity="0" /></radialGradient>
              <radialGradient id="hov-ms-orb" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#2B2536" /><stop offset="1" stopColor="#0B0A10" /></radialGradient>
            </defs>
            {stars.map(([x, y, z, r], i) => { const q = proj(x, y, z); return <circle key={i} cx={q.x} cy={q.y} r={r * q.f * 0.6} fill="#fff" opacity={0.25 + 0.4 * ((z + 130) / 260)} />; })}
            <polyline points={ring} fill="none" stroke="#C6A15B" strokeOpacity=".35" strokeDasharray="1 6" />
            {full && line.filter((x) => x.age % 10 !== 0).map((x) => {
              const a = Math.PI + (x.age / 80) * Math.PI * 2, q = proj(C + Math.cos(a) * (R + 42), C + Math.sin(a) * (R + 42), -6);
              return <text key={`n${x.age}`} x={q.x} y={q.y} dy="0.35em" textAnchor="middle" fontSize={(x.age % 5 ? 9.5 : 11.5) * q.f} fill={x.age % 5 ? "#F3ECE0" : "#E8C770"} fillOpacity={x.age % 5 ? 0.7 : 1}>{x.n}</text>;
            })}
            {line.filter((x) => Number.isInteger(x.age) && x.age % 10 === 0).map((x) => {
              const a = Math.PI + (x.age / 80) * Math.PI * 2;
              const q = proj(C + Math.cos(a) * (R + 42), C + Math.sin(a) * (R + 42), -6);
              return <text key={x.age} x={q.x} y={q.y} dy="0.35em" textAnchor="middle" fontSize={8 * q.f} fill="#F3ECE0" fillOpacity=".5">{x.age}</text>;
            })}
            {age != null && age <= 80 && (() => {
              const a = Math.PI + (age / 80) * Math.PI * 2;
              const q = proj(C + Math.cos(a) * (R + 26), C + Math.sin(a) * (R + 26), -6);
              return <circle cx={q.x} cy={q.y} r={6 * q.f} fill="#C6A15B" className="animate-pulse" />;
            })()}
            <g fill="none" strokeWidth="0.9" stroke="#C6A15B" className="[stroke-dasharray:600] [animation:hov-stage-draw_1.8s_ease-out_both] motion-reduce:[animation:none]">
              {ln("A", "B", 0.8)}{ln("B", "C", 0.8)}{ln("C", "D", 0.8)}{ln("D", "A", 0.8)}
              {ln("F", "G", 0.6)}{ln("G", "H", 0.6)}{ln("H", "I", 0.6)}{ln("I", "F", 0.6)}
              {(["A", "B", "C", "D", "F", "G", "H", "I"] as ProKey[]).map((k) => <g key={k}>{ln("E", k, 0.28)}</g>)}
              {ln("C2", "D2", 0.6)}{ln("C2", "money", 0.6)}{ln("D2", "love", 0.6)}
            </g>
            {path && (
              <g fill="none" strokeLinecap="round">
                {LINES[path]!.slice(1).filter((k, i) => has(k) && has(LINES[path]![i]!)).map((k, i) => <g key={k}>{ln(LINES[path]![i]!, k, 0.95, LINE_COLOUR[path], 2.6)}</g>)}
              </g>
            )}
            {/* The points, the nearest drawn last; size and light follow the depth. */}
            {order.map((k) => {
              const q = P[k];
              const big = BIG.has(k);
              const r0 = k === "E" ? 26 : big ? 19 : 14;
              const r = r0 * q.f;
              const on = sel === k;
              const glow = colourOf(k);
              const isHot = hot.has(k);
              const fog = Math.max(0.5, Math.min(1, 1 + q.z / 260));
              return (
                <g
                  key={k}
                  role="button"
                  tabIndex={0}
                  aria-label={`${k} · ${m[k]}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => { onSel(k); setSheet(true); }}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSel(k); setSheet(true); } }}
                  className="cursor-pointer outline-none transition-opacity duration-500"
                  style={{ opacity: shown.has(k) ? fog : 0 }}
                >
                  {k === "E" && <circle cx={q.x} cy={q.y} r={r * 2.2} fill="url(#hov-ms-halo)" className="motion-safe:animate-pulse" />}
                  {(on || isHot) && k !== "E" && <circle cx={q.x} cy={q.y} r={r * 1.55} fill={glow} opacity={on ? 0.35 : 0.16} />}
                  <circle cx={q.x} cy={q.y} r={r} fill={k === "E" ? "url(#hov-ms-sun)" : on ? glow : full && TONE[k] ? TONE[k] : "url(#hov-ms-orb)"} stroke={on || isHot ? glow : "rgba(198,161,91,.6)"} strokeWidth={on ? 1.6 : 1} />
                  {k !== "E" && <ellipse cx={q.x - r * 0.3} cy={q.y - r * 0.38} rx={r * 0.42} ry={r * 0.22} fill="#fff" opacity=".08" />}
                  <text x={q.x} y={q.y} dy="0.36em" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize={(k === "E" ? 20 : big ? 13 : 10) * q.f} fill={k === "E" || on ? "#07060A" : full ? inkOn(TONE[k]) : "#F3ECE0"} style={{ pointerEvents: "none" }}>{m[k]}</text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Paths */}
        <div className="absolute inset-x-0 bottom-0 z-10 p-3 sm:p-5">
          <p className="mb-2 text-[11px] tracking-[0.19em] text-white/50 uppercase">{t("stagePaths")}</p>
          <div className="hov-noscrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3 sm:-mx-5 sm:px-5">
            {Object.keys(LINES).map((n) => (
              <button key={n} type="button" onClick={() => { setPath((x) => (x === n ? null : n)); onSel(LINES[n]![0]!); }} aria-pressed={path === n} className={cn("flex h-9 shrink-0 items-center gap-2 rounded-full border px-3 text-[11px] whitespace-nowrap transition", path === n ? "border-transparent text-[#07060A]" : "border-white/20 text-white/80")} style={path === n ? { background: LINE_COLOUR[n] } : undefined}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: LINE_COLOUR[n] }} /> {t(`roles.${n === "love" ? "lovePoint" : n}.title` as "roles.personality.title")}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* The point: card, energy, advice (a sheet on phones, a side column on computers) */}
      <aside className={cn("relative z-20 max-h-[46vh] shrink-0 overflow-y-auto border-t border-white/10 bg-[#0F0C16]/95 p-5 backdrop-blur transition-[max-height] lg:max-h-none lg:w-[400px] lg:border-t-0 lg:border-l", !sheet && "max-h-14 overflow-hidden lg:max-h-none")}>
        <button type="button" onClick={() => setSheet((s) => !s)} className="absolute top-2 left-1/2 h-1.5 w-12 -translate-x-1/2 rounded-full bg-white/25 lg:hidden" aria-label={t("stageSheet")} />
        <div key={sel} className="hov-rise mt-2 grid grid-cols-[96px_1fr] gap-4 lg:grid-cols-1">
          <ArcanumCard a={card} lang={lang} className="w-24 lg:mx-auto lg:w-44" sizes="176px" />
          <div className="min-w-0">
            <p className="text-[11px] tracking-[0.22em] text-[#C6A15B] uppercase">{sel.length <= 2 ? `${sel} · ` : ""}{t(`roles.${role}.title`)}</p>
            <h3 className="mt-1 font-display text-2xl leading-tight">{card.numeral} · <CardName t={card.full[lang]} /></h3>
            <p className="mt-1 text-[12px] text-white/55">{card.keywords[lang].join(" · ")}</p>
            <div className="mt-2 flex gap-1.5">{card.palette.map((c) => <span key={c} className="h-4 w-4 rounded-full ring-1 ring-white/15" style={{ background: c }} />)}</div>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-white/70">{t(`roles.${role}.text`)}</p>
        <dl className="mt-4 space-y-3 text-[14px] leading-relaxed">
          {(["light", "shadow", "advice"] as const).map((f) => (
            <div key={f}><dt className="text-[11px] tracking-[0.19em] text-white/45 uppercase">{t(f)}</dt><dd className="mt-0.5">{t(`energy.${m[sel]}.${f}`)}</dd></div>
          ))}
          <div><dt className="text-[11px] tracking-[0.19em] text-white/45 uppercase">{t("stageStyle")}</dt><dd className="mt-0.5">{card.style[lang]}</dd></div>
        </dl>
        {now && (
          <p className="mt-5 rounded-2xl border border-[#C6A15B]/40 bg-[#C6A15B]/10 p-3 text-[13px] leading-snug">
            <span className="block text-[11px] tracking-[0.19em] text-[#C6A15B] uppercase">{t("ageNow", { age: age! })}</span>
            {now.n} · <CardName t={arcanum(now.n).full[lang]} /> — {t(`energy.${now.n}.light`)}
          </p>
        )}
        <p className="mt-5 text-[11px] text-white/40">{t("stageHint")}</p>
      </aside>
    </div>
  );
  return typeof document === "undefined" ? null : createPortal(ui, document.body);
}
