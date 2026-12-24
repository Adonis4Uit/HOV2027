"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { bornAt, signAt } from "@/lib/born";
import { cn } from "@/lib/cn";
import { H2, lineOf, Night, useBorn } from "./kit";

type Data = { trop: number; sid: number; gap: number; venus: number; moon: number; time: boolean };
const pt = (deg: number, r: number) => { const a = ((180 + deg) * Math.PI) / 180; return [Math.round(Math.cos(a) * r * 100) / 100, Math.round(-Math.sin(a) * r * 100) / 100] as const; };
/** Two zodiacs on one wheel: the outer one from the equinox, the inner one from the stars. */
function TwoWheels({ d, label, west, india }: { d: Data | null; label: string; west: string; india: string }) {
  const gap = d?.gap ?? 24.2, ring = (r0: number, r1: number, turn: number, on: number, c: string) => SIGNS.map((s, i) => { const [ax, ay] = pt(i * 30 + turn, r0), [bx, by] = pt(i * 30 + turn, r1), m = i * 30 + turn; const [p1x, p1y] = pt(m, r1), [p2x, p2y] = pt(m + 30, r1), [p3x, p3y] = pt(m + 30, r0), [p4x, p4y] = pt(m, r0); return <g key={s}>{on === i && <path d={`M${p1x} ${p1y}A${r1} ${r1} 0 0 0 ${p2x} ${p2y}L${p3x} ${p3y}A${r0} ${r0} 0 0 1 ${p4x} ${p4y}Z`} fill={c} fillOpacity=".4" />}<path d={`M${ax} ${ay}L${bx} ${by}`} stroke={c} strokeOpacity=".5" strokeWidth=".7" /></g>; });
  const glyphs = (r: number, turn: number, cls: string) => SIGNS.map((s, i) => { const [x, y] = pt(i * 30 + 15 + turn, r); return <span key={s} className={cn("pointer-events-none absolute grid h-[7.4%] w-[7.4%] -translate-x-1/2 -translate-y-1/2 place-items-center", cls)} style={{ left: `${50 + (x / 208) * 100}%`, top: `${50 + (y / 208) * 100}%` }}><SignGlyph sign={s} variant="line" className="h-[84%] w-[84%]" /></span>; });
  const [vx, vy] = pt(d?.trop ?? 0, 101), [ix, iy] = pt(d?.trop ?? 0, 34);
  return (
    <figure className="mx-auto w-full max-w-[400px] lg:max-w-[440px]"><div className="relative">
      <svg viewBox="-104 -104 208 208" className="block w-full" role="img" aria-label={label}>
        {[100, 80, 57].map((r) => <circle key={r} r={r} fill="none" stroke={r === 57 ? "#E9A08B" : "#E8CB8F"} strokeOpacity=".5" strokeWidth=".7" />)}
        {ring(80, 100, 0, d ? Math.floor(d.trop / 30) : -1, "#E8CB8F")}{ring(57, 80, gap, d ? Math.floor(d.sid / 30) : -1, "#E9A08B")}
        {d && <><path d={`M${ix} ${iy}L${vx} ${vy}`} stroke="#fff" strokeOpacity=".45" strokeWidth="1" /><circle cx={ix} cy={iy} r="9" fill="#E7A6B4" /><path d={`M${ix} ${iy + 1.4}v5M${ix - 2} ${iy + 4.2}h4`} stroke="#3a1425" strokeWidth="1.2" /><circle cx={ix} cy={iy - 1.8} r="3" fill="none" stroke="#3a1425" strokeWidth="1.2" /></>}
      </svg>{glyphs(90, 0, "text-[#E8CB8F]")}{glyphs(68.5, gap, "text-[#F0B5A3]")}</div>
      <figcaption className="mt-3 flex justify-center gap-6 text-[14.5px] text-white/75"><span className="flex items-center gap-2"><i aria-hidden="true" className="h-3 w-3 rounded-full bg-[#E8CB8F]" />{west}</span><span className="flex items-center gap-2"><i aria-hidden="true" className="h-3 w-3 rounded-full bg-[#E9A08B]" />{india}</span></figcaption>
    </figure>
  );
}
/** B24: Venus in the Indian zodiac, her lunar mansion, and why the two skies differ (switch «siderealVenus»). */
export function Sidereal({ signs, app }: { signs: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("Sidereal"), fmt = useFormatter(), b = useBorn(), [d, setD] = useState<Data | null>(null), line = lineOf(app);
  useEffect(() => {
    if (!b.born) return setD(null);
    let off = false; const q = b.born;
    void Promise.all([import("@hov/astro/cycles"), import("@hov/astro/skies")]).then(([{ longitudeOf }, { ayanamsa, mansionOf, siderealOf }]) => { if (off) return; const w = bornAt(q), v = longitudeOf("Venus", w), s = siderealOf(v, w); setD({ trop: v, sid: s, gap: ayanamsa(w), venus: mansionOf(s), moon: mansionOf(siderealOf(longitudeOf("Moon", w), w)), time: !!q.time }); });
    return () => { off = true; };
  }, [b.born]);
  const w = d ? signAt(d.trop) : null, e = d ? signAt(d.sid) : null, n1 = (x: number) => fmt.number(x, { maximumFractionDigits: 1 });
  const home = (k: "venusIn" | "moonIn", n: number) => <div className={cn("border-t py-6", line)}><h3 className="font-display text-[clamp(1.6rem,4.4vw,2.2rem)] leading-tight">{t(k, { name: t(`m.${n}.n` as "m.0.n") })}</h3><p className="mt-2 text-[16.5px] text-gold">{t("symbol", { x: t(`m.${n}.s` as "m.0.s") })}</p><p className="mt-1.5 text-[18px] leading-relaxed first-letter:uppercase">{t(`m.${n}.x` as "m.0.x")}.</p></div>;
  return (
    <div className="space-y-20 md:space-y-28">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#5a2414" art={<TwoWheels d={d} label={t("ring")} west={t("west")} india={t("india")} />}>
        {d && w && e && <>
          <p className="mt-4 font-display text-[clamp(2.4rem,7.4vw,4.2rem)] leading-[0.98] text-balance">{w === e ? t("same", { east: signs[e] }) : t("moved", { west: signs[w], east: signs[e] })}</p>
          <p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t(w === e ? "sameX" : "movedX", { deg: n1(d.trop % 30), gap: n1(d.gap) })}</p>
          <p className="mt-3 text-[15px] text-white/60">{t("ayan")}</p>
        </>}
      </Night>
      {d && e && <>
        <section className="grid gap-x-16 gap-y-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"><div><h2 className={H2}>{t("readT")}</h2><p className="mt-4 text-[16.5px] leading-relaxed opacity-80">{t("readX")}</p></div><p className={cn("border-t pt-6 font-display text-[clamp(1.6rem,4.4vw,2.3rem)] leading-snug md:border-t-0 md:border-l md:pt-0 md:pl-10", line)}>{t(`read.${e}`)}</p></section>
        <section><h2 className={H2}>{t("houseT")}</h2><p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("houseX")}</p><div className="mt-7 grid gap-x-14 md:grid-cols-2">{home("venusIn", d.venus)}{home("moonIn", d.moon)}</div>{!d.time && <p className="mt-2 text-[15px] opacity-65">{t("moonNo")}</p>}</section>
      </>}
      <section className="grid gap-x-16 gap-y-10 md:grid-cols-2"><div><h2 className={H2}>{t("whyT")}</h2><p className="mt-5 text-[17px] leading-relaxed opacity-85">{t("why1")}</p><p className="mt-4 text-[17px] leading-relaxed opacity-85">{t("why2")}</p></div><div><h2 className={H2}>{t("whichT")}</h2><p className="mt-5 text-[17px] leading-relaxed opacity-85">{t("which")}</p></div></section>
    </div>
  );
}
