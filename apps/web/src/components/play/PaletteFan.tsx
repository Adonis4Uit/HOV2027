"use client";
// The fan of the twelve signs (3D idea 69 of 23/12, drawn again on 25/12): a pleated silk leaf on lacquered ribs, gold thread, a rivet
// and a tassel. It is one drawing computed from how open it is, so the pleats meet exactly at every width. It opens with the finger,
// the mouse, the button or the arrow keys; the sign chosen slides out with its three colours.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { iconPaths } from "@/components/icons/Icon";
import { KeepColour } from "@/components/mine/KeepColour";
import { Link } from "@/i18n/navigation";
import { PALETTES } from "@/lib/style";

const ALL = SIGNS as readonly Sign[], CX = 400, CY = 432, STEP = 12.8, SHUT = 0.05;
/** Radii of the silk: outer edge, end of the first and second colour, gold braid, lower hem. */
const R = [388, 304, 238, 184, 176] as const;
const pt = (r: number, deg: number) => { const a = (deg * Math.PI) / 180; return `${(CX + r * Math.sin(a)).toFixed(1)} ${(CY - r * Math.cos(a)).toFixed(1)}`; };
/** Four pleat faces for each sign: a fold up, a fold down… the lower folds stand a little nearer to the pivot. */
const FOLDS = [0, 1, 2, 3, 4], dip = (k: number) => (k % 2 ? 0.984 : 1);
const band = (out: number, inn: number, a: number, w: number) => `M${FOLDS.map((k) => pt(out * dip(k), a + (w * k) / 4)).join("L")}L${[...FOLDS].reverse().map((k) => pt(inn * dip(k), a + (w * k) / 4)).join("L")}Z`;
const line = (r: number, a: number, w: number) => `M${FOLDS.map((k) => pt(r * dip(k), a + (w * k) / 4)).join("L")}`;

export function PaletteFan() {
  const t = useTranslations("PaletteFan"), ts = useTranslations("Signs"), st = useTranslations("Style");
  const { chart } = useMyChart();
  const [open, setOpen] = useState<number>(SHUT), [chosen, setChosen] = useState<Sign | null>(null), [over, setOver] = useState<Sign | null>(null);
  const box = useRef<HTMLDivElement>(null), now = useRef<number>(SHUT), raf = useRef(0), from = useRef<{ x: number; o: number; moved: boolean } | null>(null), moved = useRef(false);
  const pick = chosen ?? chart?.venus.sign ?? null;
  const set = (v: number) => { now.current = v; setOpen(v); };
  const swing = (to: number) => {
    cancelAnimationFrame(raf.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return set(to);
    const a = now.current, t0 = performance.now(), ms = 350 + 950 * Math.abs(to - a);
    const step = (n: number) => { const k = Math.min(1, (n - t0) / ms), e = 1 - (1 - k) ** 3; set(a + (to - a) * e); if (k < 1) raf.current = requestAnimationFrame(step); };
    raf.current = requestAnimationFrame(step);
  };
  // It opens by itself the first time it is seen.
  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { swing(1); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const choose = (s: Sign) => { setChosen(s); if (now.current < 0.6) swing(1); };
  const arrows = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (d) { e.preventDefault(); const n = (i + d + 12) % 12; choose(ALL[n]!); box.current?.querySelector<SVGGElement>(`[data-i="${n}"]`)?.focus(); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(ALL[i]!); }
  };
  const w = STEP * open, left = -6 * w, shown = Math.max(0, Math.min(1, (open - 0.45) / 0.35)), dark = 0.2 + 0.25 * (1 - open);
  const leaves = ALL.map((s, i) => ({ s, i, a: left + i * w }));
  const wide = open > 0.6;
  return (
    <div className="@container">
      <div className="grid items-center gap-x-14 gap-y-7 @[50rem]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div ref={box} className="mx-auto w-full max-w-[720px] touch-pan-y select-none" role="group" aria-label={t("title")}
          onPointerDown={(e) => { cancelAnimationFrame(raf.current); moved.current = false; from.current = { x: e.clientX, o: now.current, moved: false }; }}
          onPointerMove={(e) => { const f = from.current; if (!f) return; const d = e.clientX - f.x; if (f.moved || Math.abs(d) > 6) { f.moved = moved.current = true; set(Math.max(SHUT, Math.min(1, f.o + d / ((box.current?.clientWidth ?? 600) * 0.6)))); } }}
          onPointerUp={() => { const f = from.current; from.current = null; if (f && !f.moved && now.current < 1 && now.current > SHUT) swing(1); }}
          onPointerCancel={() => { from.current = null; }} onPointerLeave={() => { from.current = null; }}>
          <svg viewBox="0 0 800 556" className="block h-auto w-full overflow-visible">
            <defs>
              <linearGradient id="pf-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F6E3B0" /><stop offset=".45" stopColor="#C9A46A" /><stop offset="1" stopColor="#8A6430" /></linearGradient>
              <linearGradient id="pf-lacquer" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2A0F20" /><stop offset=".4" stopColor="#6B2C4C" /><stop offset="1" stopColor="#220B19" /></linearGradient>
              <radialGradient id="pf-light" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r="400"><stop offset=".42" stopColor="#000" stopOpacity=".3" /><stop offset=".56" stopColor="#000" stopOpacity="0" /><stop offset=".86" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity=".16" /></radialGradient>
              <radialGradient id="pf-rivet" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#FFF4CF" /><stop offset=".55" stopColor="#C9A46A" /><stop offset="1" stopColor="#6D4A18" /></radialGradient>
              <radialGradient id="pf-floor"><stop offset="0" stopColor="#000" stopOpacity=".26" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
            </defs>
            <ellipse aria-hidden cx={CX} cy={CY + 26} rx={60 + 300 * open} ry="17" fill="url(#pf-floor)" />

            {/* The ribs: two behind every leaf, lacquer with a gold edge and three small openings. */}
            <g aria-hidden>
              {Array.from({ length: 24 }, (_, n) => left + (n + 0.5) * (w / 2)).map((a, n) => (
                <g key={n} transform={`rotate(${a.toFixed(2)} ${CX} ${CY})`}>
                  <path d={`M${CX - 3.4} ${CY + 9}L${CX - 6.2} ${CY - 184}H${CX + 6.2}L${CX + 3.4} ${CY + 9}Z`} fill="url(#pf-lacquer)" stroke="#C9A46A" strokeWidth=".9" />
                  <path d={`M${CX} ${CY - 172}l2.6 7-2.6 7-2.6-7zM${CX} ${CY - 152}l2.4 7-2.4 7-2.4-7zM${CX} ${CY - 132}l2.2 7-2.2 7-2.2-7z`} fill="url(#pf-gold)" />
                </g>))}
            </g>

            {/* The silk. The leaf chosen is drawn last, so it lies on the others. */}
            {[...leaves].sort((x, y) => Number(x.s === pick) - Number(y.s === pick)).map(({ s, i, a }) => {
              const c = PALETTES[s], on = pick === s && wide, mid = a + w / 2, out = on ? 20 : over === s && wide ? 8 : 0, rad = (mid * Math.PI) / 180;
              return (
                <g key={s} data-i={i} role="button" tabIndex={0} aria-pressed={pick === s} aria-label={ts(s)} onClick={() => { if (!moved.current) choose(s); }} onKeyDown={(e) => arrows(e, i)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setOver(s); }} onPointerLeave={() => setOver(null)}
                  className="group cursor-pointer outline-none [transition:transform_.45s_cubic-bezier(.2,.8,.2,1)]" style={{ transform: `translate(${(out * Math.sin(rad)).toFixed(1)}px, ${(-out * Math.cos(rad)).toFixed(1)}px)` }}>
                  {on && <path aria-hidden d={band(R[0], R[4], a, w)} fill="#000" opacity=".28" transform="translate(0 7)" />}
                  <path d={band(R[0], R[1] - 0.6, a, w)} fill={c[0]} /><path d={band(R[1], R[2] - 0.6, a, w)} fill={c[1]} /><path d={band(R[2], R[3] - 0.6, a, w)} fill={c[2]} /><path d={band(R[3], R[4], a, w)} fill="url(#pf-gold)" />
                  <g aria-hidden pointerEvents="none">
                    {[0, 1, 2, 3].map((k) => <path key={k} d={`M${pt(R[0] * dip(k), a + (w * k) / 4)}L${pt(R[0] * dip(k + 1), a + (w * (k + 1)) / 4)}L${pt(R[4] * dip(k + 1), a + (w * (k + 1)) / 4)}L${pt(R[4] * dip(k), a + (w * k) / 4)}Z`} fill={k % 2 ? "#000" : "#fff"} opacity={k % 2 ? dark : 0.09} />)}
                    <path d={band(R[0], R[4], a, w)} fill="url(#pf-light)" />
                    <path d={`${line(R[1], a, w)}${line(R[2], a, w)}`} fill="none" stroke="#E8CC90" strokeWidth="1.1" opacity=".75" />
                    <path d={line(R[0] - 9, a, w)} fill="none" stroke="#E8CC90" strokeWidth=".9" strokeDasharray="1.5 4" strokeLinecap="round" opacity=".8" />
                    <path d={`M${pt(R[0], a)}L${pt(R[4], a)}`} stroke="#000" strokeWidth=".8" opacity=".35" />
                    <path d={line(R[0], a, w)} fill="none" stroke="url(#pf-gold)" strokeWidth={on ? 4 : 2.6} strokeLinejoin="round" />
                    {shown > 0 && <g opacity={shown} transform={`rotate(${mid.toFixed(2)} ${CX} ${CY}) translate(${CX} ${CY - 345})`}>
                      <circle r="25" fill="#120A10" fillOpacity=".42" stroke="#E8CC90" strokeWidth={on ? 1.8 : 1} />
                      <g transform="translate(-16.8 -16.8) scale(1.4)" fill="none" stroke="#FBEFD2" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">{iconPaths(s)}</g>
                    </g>}
                  </g>
                  {on && <path aria-hidden d={band(R[0], R[4], a, w)} fill="none" stroke="#E8CC90" strokeWidth="1.8" strokeLinejoin="round" />}
                  <path aria-hidden d={band(R[0] - 5, R[4] + 5, a, w)} fill="none" stroke="#fff" strokeWidth="3.5" className="opacity-0 group-focus-visible:opacity-100" />
                </g>);
            })}

            {/* The two guard ribs, wider, that hold the leaf when it is shut. */}
            <g aria-hidden>
              {[left, left + 12 * w].map((a, n) => (
                <g key={n} transform={`rotate(${(a + (n ? 0.6 : -0.6)).toFixed(2)} ${CX} ${CY})`}>
                  <path d={`M${CX - 5} ${CY + 12}L${CX - 9} ${CY - 380}Q${CX} ${CY - 398} ${CX + 9} ${CY - 380}L${CX + 5} ${CY + 12}Q${CX} ${CY + 18} ${CX - 5} ${CY + 12}Z`} fill="url(#pf-lacquer)" stroke="url(#pf-gold)" strokeWidth="1.8" />
                  <path d={`M${CX} ${CY - 366}V${CY - 40}`} stroke="#C9A46A" strokeWidth=".9" opacity=".8" />
                  {[360, 300, 240, 180, 120].map((r) => <path key={r} d={`M${CX} ${CY - r - 9}l4 9-4 9-4-9z`} fill="url(#pf-gold)" />)}
                </g>))}
            </g>

            {/* Rivet, ring and tassel. */}
            <g aria-hidden>
              <g className="hov-fan-tassel" style={{ transformOrigin: `${CX}px ${CY + 14}px` }}>
                <path d={`M${CX} ${CY + 14}C${CX - 7} ${CY + 30} ${CX + 7} ${CY + 40} ${CX} ${CY + 56}`} fill="none" stroke="url(#pf-gold)" strokeWidth="2.4" />
                <circle cx={CX} cy={CY + 60} r="6.5" fill="url(#pf-rivet)" />
                <path d={`M${CX - 6} ${CY + 65}h12l5 46q-11 5-22 0z`} fill="#6B2C4C" /><path d={`M${CX - 3} ${CY + 66}l-3 46M${CX} ${CY + 66}v47M${CX + 3} ${CY + 66}l3 46`} stroke="#B0688A" strokeWidth="1" opacity=".7" />
                <path d={`M${CX - 7} ${CY + 71}h14`} stroke="url(#pf-gold)" strokeWidth="3.4" />
              </g>
              <circle cx={CX} cy={CY} r="12.5" fill="url(#pf-rivet)" stroke="#6D4A18" strokeWidth=".8" /><circle cx={CX} cy={CY} r="4" fill="#7A2E4E" stroke="#F6E3B0" strokeWidth="1" />
            </g>
          </svg>
        </div>
        <div className="min-w-0">
          <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
          <p className="mt-3 max-w-md text-[16px] leading-relaxed opacity-75">{t("lead")}</p>
          <div className="mt-6 @[50rem]:min-h-[15.5rem]">
            {pick ? (
              <div key={pick} aria-live="polite" className="animate-[hov-fade-in_.4s_both]">
                <p className="font-display text-[1.9rem] leading-tight">{ts(pick)}</p><p className="mt-1 max-w-md text-[17px] leading-relaxed">{st(`${pick}.essence`)}</p>
                <ul className="mt-4 flex max-w-md gap-2.5">{PALETTES[pick].map((c) => <li key={c} className="relative h-20 min-w-0 flex-1 rounded-2xl border border-current/15" style={{ background: c }}><KeepColour hex={c} name="" from={ts(pick)} className="absolute right-0 bottom-0" /></li>)}</ul>
              </div>
            ) : <p className="text-[17px]">{t("tap")}</p>}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
            {pick && <Link href={`/venus/${pick}`} className="inline-flex min-h-12 items-center rounded-full border border-current px-7 text-[16px] transition-opacity hover:opacity-70">{t("more")}</Link>}
            <button type="button" onClick={() => swing(wide ? SHUT : 1)} className="min-h-12 text-[16px] underline underline-offset-[6px]">{t(wide ? "shut" : "open")}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
