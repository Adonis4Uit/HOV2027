"use client";
// 3D idea 69 (23/12): a fan with twelve ribs, one per sign. It opens with the finger; a rib chosen comes forward with its three colours.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { Link } from "@/i18n/navigation";
import { PALETTES } from "@/lib/style";

const GLYPH = [..."♈♉♊♋♌♍♎♏♐♑♒♓"];
export function PaletteFan() {
  const t = useTranslations("PaletteFan"), ts = useTranslations("Signs"), st = useTranslations("Style");
  const { chart } = useMyChart();
  const [open, setOpen] = useState(0.06), [pick, setPick] = useState<Sign | null>(null), box = useRef<HTMLDivElement>(null), from = useRef<{ x: number; o: number; moved: boolean } | null>(null);
  // It opens by itself the first time it is seen.
  useEffect(() => { const el = box.current; if (!el) return; const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setOpen(1); io.disconnect(); } }, { threshold: 0.45 }); io.observe(el); return () => io.disconnect(); }, []);
  useEffect(() => { if (chart) setPick((p) => p ?? chart.venus.sign); }, [chart]);
  const drag = !!from.current;
  return (
    <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-14">
      <div ref={box} className="relative mx-auto aspect-[1/0.66] w-full max-w-[680px] touch-pan-y select-none [perspective:1400px]" role="group" aria-label={t("title")}
        onPointerDown={(e) => { from.current = { x: e.clientX, o: open, moved: false }; }} onPointerMove={(e) => { const f = from.current; if (!f) return; const d = e.clientX - f.x; if (Math.abs(d) > 6) { f.moved = true; setOpen(Math.max(0.05, Math.min(1, f.o + d / 320))); } }} onPointerUp={() => { setTimeout(() => { from.current = null; }, 0); }} onPointerLeave={() => { from.current = null; }}>
        <div className="absolute inset-0 [transform-style:preserve-3d] [transform:rotateX(14deg)]">
          {(SIGNS as readonly Sign[]).map((s, i) => { const a = (i - 5.5) * 13.2 * open, c = PALETTES[s], on = pick === s; return (
            <button key={s} type="button" aria-pressed={on} aria-label={ts(s)} onClick={() => { if (!from.current?.moved) { setPick(s); if (open < 0.5) setOpen(1); } }} className="absolute bottom-[3%] left-1/2 h-[88%] w-[15.5%] origin-[50%_98%] focus-visible:outline-none"
              style={{ transform: `translateX(-50%) rotateZ(${a}deg) rotateY(${(i % 2 ? 1 : -1) * 9 * open}deg) translateZ(${i * 1.2 + (on ? 34 : 0)}px) translateY(${on ? -3.5 : 0}%)`, transition: drag ? "none" : `transform .9s cubic-bezier(.2,.8,.2,1) ${i * 18}ms` }}>
              <span className="absolute inset-0 [clip-path:polygon(0_0,50%_-2%,100%_0,55%_100%,45%_100%)]" style={{ background: `linear-gradient(90deg,rgba(0,0,0,.28),transparent 22% 70%,rgba(0,0,0,.22)),linear-gradient(180deg,${c[0]} 0 24%,${c[1]} 24% 45%,${c[2]} 45% 63%,#caa468 63% 64.5%,#5a3a20 64.5%)` }} />
              <span aria-hidden className="absolute inset-x-0 top-[5%] text-center text-[clamp(14px,2.6vw,24px)] text-white [text-shadow:0_1px_3px_rgba(0,0,0,.7)]">{GLYPH[i]}{"\uFE0E"}</span>
            </button>); })}
          <span aria-hidden className="absolute bottom-[1.6%] left-1/2 h-5 w-5 -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#FFF1C4,#C08F3E_60%,#6d4a18)] shadow-lg [transform:translateZ(60px)]" />
        </div>
      </div>
      <div>
        <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        {pick ? (
          <div key={pick} aria-live="polite" className="mt-6 animate-[hov-fade-in_.4s_both]"><p className="font-display text-2xl leading-tight">{ts(pick)}</p><p className="mt-1 max-w-md text-[16px] leading-relaxed">{st(`${pick}.essence`)}</p>
            <div className="mt-4 flex gap-2">{PALETTES[pick].map((c) => <span key={c} title={c} className="h-14 flex-1 rounded-xl border border-ink/10 sm:max-w-24" style={{ background: c }} />)}</div>
            <Link href={`/venus/${pick}`} className="mt-5 inline-flex min-h-12 items-center rounded-full border border-ink px-7 text-[15px] hover:bg-ink hover:text-bg">{t("more")}</Link></div>
        ) : <p className="mt-6 text-[15px] text-muted">{t("tap")}</p>}
      </div>
    </div>
  );
}
