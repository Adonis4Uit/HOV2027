"use client";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { ageAt, ageLine, ageOn, LINES, ROLE, type ProKey, type ProMatrix } from "@/lib/matrix-pro";
import type { Lang } from "@/lib/tarot";
import { ArcanumCard } from "./ArcanumCard";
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
  p.balance = bal;
  p.money = [(c2[0] + bal[0]) / 2 + 22, (c2[1] + bal[1]) / 2 - 4, 30];
  p.love = [(d2[0] + bal[0]) / 2 - 4, (d2[1] + bal[1]) / 2 + 22, 30];
  return p;
})();
const BIG = new Set<ProKey>(["A", "B", "C", "D", "E", "F", "G", "H", "I"]);
/** One colour for each line, so a path reads at a glance. */
const LINE_COLOUR: Record<string, string> = { personality: "#E8C547", talent: "#9B6BFF", money: "#3FBF7F", karma: "#D9463B", love: "#F07BA8", father: "#4B8BFF", mother: "#3FB6E0", heart: "#F08A3C", work: "#C6A15B" };
/** The order the points light up in the opening animation: centre, the cross, the square, then the inner points. */
const ORDER: ProKey[] = ["E", "A", "B", "C", "D", "F", "G", "H", "I", "A1", "B1", "C1", "D1", "F1", "G1", "H1", "I1", "A2", "B2", "C2", "D2", "F2", "G2", "H2", "I2", "A3", "B3", "C3", "D3", "balance", "money", "love"];

/**
 * The Venus Matrix full screen: a semi-3D octagram you tilt by dragging (or that turns slowly by itself), points
 * that light up one by one, coloured paths (personality, talent, money, karma, love, father, mother, heart, work),
 * the ring of the ages with today marked, and for every point its card, energy and advice. Esc or ✕ closes it.
 */
export function MatrixStage({ m, date, lang, sel, onSel, onClose }: { m: ProMatrix; date?: string; lang: Lang; sel: ProKey; onSel: (k: ProKey) => void; onClose: () => void }) {
  const t = useTranslations("MatrixPro");
  const { arcanum } = useOracle();
  const [tilt, setTilt] = useState({ x: 28, y: -8 });
  const [spin, setSpin] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [path, setPath] = useState<string | null>(null);
  const [lit, setLit] = useState(0);
  const [sheet, setSheet] = useState(true);
  const drag = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);
  const reduce = useRef(false);

  // Opening animation: the points light up one after the other (all at once with «reduce motion»).
  useEffect(() => {
    reduce.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce.current) { setLit(ORDER.length); setSpin(false); return; }
    let i = 0;
    const id = setInterval(() => { i += 1; setLit(i); if (i >= ORDER.length) clearInterval(id); }, 55);
    return () => clearInterval(id);
  }, []);
  // A slow turn while nobody touches it.
  useEffect(() => {
    if (!spin) return;
    let raf = 0, last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000; last = now;
      setTilt((v) => ({ ...v, y: ((v.y + dt * 6 + 180) % 360) - 180 }));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [spin]);
  // Esc closes, the page behind does not scroll.
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    const o = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.documentElement.style.overflow = o; };
  }, [onClose]);

  const shown = useMemo(() => new Set(ORDER.slice(0, lit)), [lit]);
  const hot = useMemo(() => new Set(path ? LINES[path] ?? [] : Object.values(LINES).find((l) => l.includes(sel)) ?? [sel]), [path, sel]);
  const colourOf = (k: ProKey) => {
    const name = path ?? Object.keys(LINES).find((n) => LINES[n]!.includes(k));
    return name && LINES[name]!.includes(k) ? LINE_COLOUR[name] ?? "#C6A15B" : "#C6A15B";
  };
  const p = (k: ProKey) => POS[k]!;
  const ln = (x: ProKey, y: ProKey, o = 1, colour?: string) => <line x1={p(x)[0]} y1={p(x)[1]} x2={p(y)[0]} y2={p(y)[1]} opacity={o} stroke={colour} />;
  const line = useMemo(() => (date ? ageLine(m) : []), [m, date]);
  const age = date ? ageOn(date) : null;
  const now = date && line.length ? ageAt(line, age!).now : null;
  const card = arcanum(m[sel]);
  const role = ROLE[sel];

  const down = useCallback((e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, tx: tilt.x, ty: tilt.y };
    setSpin(false);
  }, [tilt]);
  const move = useCallback((e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    setTilt({ x: Math.max(-10, Math.min(60, d.tx - (e.clientY - d.y) * 0.25)), y: d.ty + (e.clientX - d.x) * 0.3 });
  }, []);

  const ui = (
    <div role="dialog" aria-modal="true" aria-label={t("title")} className="fixed inset-0 z-[90] flex flex-col bg-[#07060A] text-[#F3ECE0] lg:flex-row">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-70" style={{ background: "radial-gradient(60% 60% at 50% 45%, rgba(155,107,255,.18), transparent 70%), radial-gradient(40% 40% at 80% 10%, rgba(198,161,91,.14), transparent 70%)" }} />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(1px_1px_at_20%_30%,#fff,transparent),radial-gradient(1px_1px_at_70%_60%,#fff,transparent),radial-gradient(1px_1px_at_40%_80%,#fff,transparent),radial-gradient(1px_1px_at_85%_25%,#fff,transparent),radial-gradient(1px_1px_at_10%_70%,#fff,transparent)] [background-size:300px_300px]" />

      {/* The stage */}
      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 p-3 sm:p-5">
          <p className="min-w-0 truncate text-[10px] tracking-[0.3em] text-[#C6A15B] uppercase">{t("kicker")}</p>
          <div className="flex shrink-0 gap-1.5">
            <button type="button" onClick={() => setSpin((s) => !s)} aria-pressed={spin} className={cn("h-10 rounded-full border px-3 text-[10px] tracking-[0.18em] uppercase", spin ? "border-[#C6A15B] text-[#C6A15B]" : "border-white/20")}>{t("stageSpin")}</button>
            <button type="button" onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.15).toFixed(2)))} aria-label={t("stageZoomOut")} className="h-10 w-10 rounded-full border border-white/20 text-lg">−</button>
            <button type="button" onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.15).toFixed(2)))} aria-label={t("stageZoomIn")} className="h-10 w-10 rounded-full border border-white/20 text-lg">+</button>
            <button type="button" onClick={() => { setTilt({ x: 28, y: -8 }); setZoom(1); setPath(null); }} aria-label={t("stageReset")} className="h-10 w-10 rounded-full border border-white/20"><span aria-hidden className="text-base">↺</span></button>
            <button type="button" onClick={onClose} aria-label={t("stageClose")} className="h-10 w-10 rounded-full bg-[#F3ECE0] text-[#07060A]"><Icon name="close" className="mx-auto h-4 w-4" /></button>
          </div>
        </div>

        <div className="absolute inset-0 flex touch-none items-center justify-center [perspective:1100px]" onPointerDown={down} onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
          <div className="relative aspect-square w-[min(92vw,78vh)] transition-transform duration-300 ease-out lg:w-[min(62vw,86vh)]" style={{ transform: `scale(${zoom}) rotateX(${tilt.x}deg) rotateZ(${tilt.y * 0.15}deg) rotateY(${Math.sin((tilt.y * Math.PI) / 180) * 18}deg)`, transformStyle: "preserve-3d" }}>
            {/* Ring of the ages, flat on the «floor». */}
            <svg viewBox="0 0 440 440" className="absolute inset-0 h-full w-full" aria-hidden>
              <circle cx={C} cy={C} r={R + 26} fill="none" stroke="#C6A15B" strokeOpacity=".35" strokeDasharray="1 6" />
              {line.filter((x) => Number.isInteger(x.age) && x.age % 10 === 0).map((x) => {
                const a = Math.PI + (x.age / 80) * Math.PI * 2;
                const rx = C + Math.cos(a) * (R + 26), ry = C + Math.sin(a) * (R + 26);
                return <text key={x.age} x={rx} y={ry} dy="0.35em" textAnchor="middle" fontSize="8" fill="#F3ECE0" fillOpacity=".5">{x.age}</text>;
              })}
              {age != null && age <= 80 && (() => {
                const a = Math.PI + (age / 80) * Math.PI * 2;
                return <circle cx={C + Math.cos(a) * (R + 26)} cy={C + Math.sin(a) * (R + 26)} r="6" fill="#C6A15B" className="animate-pulse" />;
              })()}
              <g fill="none" strokeWidth="0.9" stroke="#C6A15B" className="[stroke-dasharray:600] [animation:hov-stage-draw_1.8s_ease-out_both] motion-reduce:[animation:none]">
                {ln("A", "B", 0.8)}{ln("B", "C", 0.8)}{ln("C", "D", 0.8)}{ln("D", "A", 0.8)}
                {ln("F", "G", 0.6)}{ln("G", "H", 0.6)}{ln("H", "I", 0.6)}{ln("I", "F", 0.6)}
                {ln("A", "C", 0.3)}{ln("B", "D", 0.3)}{ln("F", "H", 0.2)}{ln("G", "I", 0.2)}
                {ln("C2", "D2", 0.6)}{ln("C2", "money", 0.6)}{ln("D2", "love", 0.6)}
              </g>
              {path && (
                <g fill="none" strokeWidth="2.4" strokeLinecap="round">
                  {LINES[path]!.slice(1).map((k, i) => <g key={k}>{ln(LINES[path]![i]!, k, 0.95, LINE_COLOUR[path])}</g>)}
                </g>
              )}
            </svg>
            {/* The points float above the floor, each at its own depth. */}
            {(Object.keys(POS) as ProKey[]).map((k) => {
              const [x, y, z] = p(k);
              const big = BIG.has(k);
              const size = k === "E" ? 13 : big ? 10 : 7.2;
              const on = sel === k;
              const glow = colourOf(k);
              return (
                <button
                  key={k}
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => { onSel(k); setSheet(true); }}
                  aria-label={`${k} · ${m[k]}`}
                  className={cn("absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-mono transition-[opacity,transform,box-shadow] duration-500", shown.has(k) ? "opacity-100" : "scale-50 opacity-0")}
                  style={{
                    left: `${(x / 440) * 100}%`,
                    top: `${(y / 440) * 100}%`,
                    width: `${size}%`,
                    height: `${size}%`,
                    transform: `translate(-50%,-50%) translateZ(${z}px) rotateX(${-tilt.x}deg)`,
                    background: on ? glow : hot.has(k) ? `${glow}40` : "rgba(12,11,13,.9)",
                    border: `1px solid ${on || hot.has(k) ? glow : "rgba(198,161,91,.55)"}`,
                    boxShadow: on ? `0 0 28px ${glow}, 0 0 4px ${glow}` : hot.has(k) ? `0 0 14px ${glow}66` : "none",
                    color: on ? "#07060A" : "#F3ECE0",
                    fontSize: k === "E" ? "clamp(14px,2.4vw,22px)" : big ? "clamp(11px,1.7vw,16px)" : "clamp(9px,1.2vw,12px)",
                  }}
                >
                  {m[k]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Paths */}
        <div className="absolute inset-x-0 bottom-0 z-10 p-3 sm:p-5">
          <p className="mb-2 text-[10px] tracking-[0.24em] text-white/50 uppercase">{t("stagePaths")}</p>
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
            <p className="text-[10px] tracking-[0.28em] text-[#C6A15B] uppercase">{sel.length <= 2 ? `${sel} · ` : ""}{t(`roles.${role}.title`)}</p>
            <h3 className="mt-1 font-display text-2xl leading-tight">{card.numeral} · {card.name[lang]}</h3>
            <p className="mt-1 text-[12px] text-white/55">{card.keywords[lang].join(" · ")}</p>
            <div className="mt-2 flex gap-1.5">{card.palette.map((c) => <span key={c} className="h-4 w-4 rounded-full ring-1 ring-white/15" style={{ background: c }} />)}</div>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-white/70">{t(`roles.${role}.text`)}</p>
        <dl className="mt-4 space-y-3 text-[14px] leading-relaxed">
          {(["light", "shadow", "advice"] as const).map((f) => (
            <div key={f}><dt className="text-[10px] tracking-[0.24em] text-white/45 uppercase">{t(f)}</dt><dd className="mt-0.5">{t(`energy.${m[sel]}.${f}`)}</dd></div>
          ))}
          <div><dt className="text-[10px] tracking-[0.24em] text-white/45 uppercase">{t("stageStyle")}</dt><dd className="mt-0.5">{card.style[lang]}</dd></div>
        </dl>
        {now && (
          <p className="mt-5 rounded-2xl border border-[#C6A15B]/40 bg-[#C6A15B]/10 p-3 text-[13px] leading-snug">
            <span className="block text-[10px] tracking-[0.24em] text-[#C6A15B] uppercase">{t("ageNow", { age: age! })}</span>
            {now.n} · {arcanum(now.n).name[lang]} — {t(`energy.${now.n}.light`)}
          </p>
        )}
        <p className="mt-5 text-[11px] text-white/40">{t("stageHint")}</p>
      </aside>
    </div>
  );
  return typeof document === "undefined" ? null : createPortal(ui, document.body);
}
