"use client";
// 3D idea 32: the year as a ring. The twelve months lie on a ring seen at an angle; each pearl is the day Venus enters a new
// sign (rose pearls: she turns retrograde or direct). Drag, or use the arrows; the pearl in front tells its story.
import { useEffect, useRef, useState } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import type { Sign } from "@hov/astro/zodiac";

export type YearPearl = { day: number; date: string; kind: "sign" | "rx" | "direct"; sign: Sign; text: string };
type Labels = { title: string; lead: string; prev: string; next: string; today: string; hint: string; kinds: Record<YearPearl["kind"], string> };

export function VenusYear({ year, days, today, months, pearls, colours, labels: t, className }: { year: number; days: number; today: number | null; months: string[]; pearls: YearPearl[]; colours: Record<string, string>; labels: Labels; className?: string }) {
  const n = pearls.length;
  // Opens on the next pearl to come; at the end of the year on the last one.
  const start = today === null ? 0 : pearls.findIndex((p) => p.day >= today);
  const [cur, setCur] = useState(start < 0 ? n - 1 : start);
  const [rot, setRot] = useState(() => -(pearls[start < 0 ? n - 1 : start]?.day ?? 0) / days * 360);
  const [anim, setAnim] = useState(true);
  const drag = useRef<{ x: number; r: number; moved: boolean } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [R, setR] = useState(150);
  useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(() => setR(Math.min(430, el.clientWidth * 0.43))); ro.observe(el); return () => ro.disconnect(); }, []);
  const at = (day: number) => (day / days) * 360;
  // The shortest way round.
  const go = (i: number) => { const k = ((i % n) + n) % n; const want = -at(pearls[k]!.day); setAnim(true); setRot((r) => r + (((want - r) % 360) + 540) % 360 - 180); setCur(k); };
  const nearest = (r: number) => pearls.reduce((b, p, i) => { const d = Math.abs((((at(p.day) + r) % 360) + 540) % 360 - 180); return d < b.d ? { d, i } : b; }, { d: 999, i: 0 }).i;
  if (!n) return null;
  const c = pearls[cur]!;
  // Position on the ring: angle 0 = in front. y is flattened by the tilt, size and light follow the depth.
  const pos = (deg: number, r: number) => { const a = ((deg + rot) * Math.PI) / 180; const q = (n: number) => Math.round(n * 1000) / 1000, z = q(Math.cos(a)); return { x: q(Math.sin(a) * r), y: q(z * r * 0.36), z, s: q(0.62 + (z + 1) * 0.24) }; };
  const trans = anim ? "transform .8s cubic-bezier(.2,.8,.2,1), opacity .8s" : "none";
  return (
    <section className={cn("relative overflow-hidden rounded-[28px] bg-[#0F0A14] text-[#EDE6DA]", className)} aria-label={t.title}>
      <div aria-hidden className="pointer-events-none absolute inset-0 transition-[background] duration-700" style={{ background: `radial-gradient(60% 55% at 50% 75%, ${colours[c.sign] ?? "#C6A15B"}30, transparent 70%)` }} />
      <div className="relative px-5 pt-9 text-center md:px-10">
        <h2 className="font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.98]">{t.title}</h2>
        <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-white/65">{t.lead}</p>
      </div>
      <div
        ref={box}
        className="relative mx-auto h-[300px] max-w-[1000px] cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-[400px]"
        onPointerDown={(e) => { drag.current = { x: e.clientX, r: rot, moved: false }; setAnim(false); }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 4) d.moved = true; const r = d.r + (dx / R) * 57; setRot(r); setCur(nearest(r)); }}
        onPointerUp={() => { const d = drag.current; drag.current = null; if (d?.moved) go(nearest(rot)); else setAnim(true); }}
        onPointerCancel={() => { drag.current = null; go(cur); }}
        onPointerLeave={(e) => { if (drag.current && e.pointerType === "mouse") { drag.current = null; go(nearest(rot)); } }}
      >
        <div className="absolute top-[46%] left-1/2">
          {/* The ring itself, with a tick for every day. */}
          <svg aria-hidden className="absolute overflow-visible" style={{ left: -R, top: -R * 0.36 }} width={R * 2} height={R * 0.72} viewBox={`${-R} ${-R * 0.36} ${R * 2} ${R * 0.72}`}>
            <defs><linearGradient id="vy-g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#6B4E24" stopOpacity=".5" /><stop offset="1" stopColor="#F3E2B8" /></linearGradient></defs>
            <ellipse rx={R} ry={R * 0.36} fill="none" stroke="url(#vy-g)" strokeWidth="7" /><ellipse rx={R} ry={R * 0.36} fill="none" stroke="#0F0A14" strokeWidth=".8" opacity=".6" />
            <ellipse rx={R * 0.86} ry={R * 0.36 * 0.86} fill="none" stroke="#C6A15B" strokeOpacity=".22" />
          </svg>
          {months.map((m, i) => { const p = pos(((i + 0.5) / 12) * 360, R * 0.6); return <span key={m} aria-hidden className="absolute -translate-x-1/2 -translate-y-1/2 text-[11px] tracking-[0.12em] uppercase" style={{ transform: `translate(${p.x}px, ${p.y}px) scale(${p.s})`, opacity: 0.25 + (p.z + 1) * 0.36, transition: trans, marginLeft: "-1.4em", marginTop: "-.6em" }}>{m}</span>; })}
          {today !== null && (() => { const p = pos(at(today), R); return <span aria-hidden className="absolute" style={{ transform: `translate(${p.x}px, ${p.y}px)`, transition: trans, zIndex: Math.round(p.z * 50) + 60 }}><span className={cn("absolute -left-px h-10 w-0.5 bg-[#9fe8c5]", p.z > 0 ? "top-0" : "-translate-y-full")} /><span className={cn("absolute -translate-x-1/2 rounded-full bg-[#120A14]/80 px-2 text-[13px] whitespace-nowrap text-[#9fe8c5]", p.z > 0 ? "top-10" : "-top-[3.8rem]")}>{t.today}</span></span>; })()}
          {pearls.map((p, i) => {
            const q = pos(at(p.day), R), on = i === cur, size = p.kind === "sign" ? 26 : 18;
            return (
              <button key={p.date + p.kind} type="button" aria-label={`${p.date} · ${p.text}`} aria-current={on || undefined} onClick={() => { if (!drag.current?.moved) go(i); }} className="absolute rounded-full" style={{ width: size, height: size, left: -size / 2, top: -size / 2, transform: `translate(${q.x}px, ${q.y}px) scale(${q.s * (on ? 1.55 : 1)})`, opacity: 0.45 + (q.z + 1) * 0.28, zIndex: Math.round(q.z * 50) + 55, transition: trans, background: p.kind === "sign" ? `radial-gradient(circle at 32% 28%, #fff 0 8%, ${colours[p.sign] ?? "#F3E2B8"} 42%, #3a2a1c 105%)` : "radial-gradient(circle at 32% 28%, #fff 0 10%, #e58aa8 45%, #4a1a2c 105%)", boxShadow: on ? "0 0 0 2px #F3E2B8, 0 8px 26px rgba(243,226,184,.45)" : "0 4px 10px rgba(0,0,0,.5)" }} />
            );
          })}
        </div>
      </div>
      <div className="relative flex items-center justify-center gap-3 px-4 pb-9 sm:gap-6">
        <button type="button" aria-label={t.prev} onClick={() => go(cur - 1)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 hover:border-white">←</button>
        <div className="min-h-[104px] w-full max-w-sm text-center" aria-live="polite">
          <p className="text-[11px] tracking-[0.14em] text-[#C6A15B]">{c.date} {year}</p>
          <p className="mt-1.5 flex items-center justify-center gap-2 font-display text-2xl leading-tight"><Icon name={ZODIAC_ICONS[c.sign]} className="h-5 w-5 text-[#C6A15B]" />{c.text}</p>
          <p className="mt-1.5 text-xs text-white/55">{t.kinds[c.kind]}</p>
        </div>
        <button type="button" aria-label={t.next} onClick={() => go(cur + 1)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 hover:border-white">→</button>
      </div>
    </section>
  );
}
