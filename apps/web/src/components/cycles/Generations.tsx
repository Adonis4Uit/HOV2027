"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { cn } from "@/lib/cn";
import { houseOf, useChart } from "./chart";
import { PlanetDot } from "./HousesRing";
import { GOLD_BTN, H2, lineOf, Night, useBorn } from "./kit";

const SLOW = ["Pluto", "Neptune", "Uranus"] as const;
type Slow = (typeof SLOW)[number];
type Stay = { p: Slow; sign: Sign; from: number; to: number };
/** G31: the three slow planets by year of birth: what is shared with whoever was born in the same years, and where it touches each one (switch «generations»). */
export function Generations({ signsIn, app }: { signsIn: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("Generations"), tk = useTranslations("Skies"), b = useBorn(), c = useChart(b.born), line = lineOf(app), [all, setAll] = useState<Record<Slow, Stay[]> | null>(null), [open, setOpen] = useState<Slow>("Pluto");
  useEffect(() => {
    let off = false;
    void import("@hov/astro/skies").then(({ stays }) => {
      if (off) return;
      // Short steps back into the previous sign are joined: the years are given as people say them.
      const of = (p: Slow): Stay[] => { const seen = new Map<number, [number, number]>(); for (const s of stays(p, new Date(Date.UTC(1920, 0, 1)), new Date(Date.UTC(2031, 0, 1)), 20)) { const a = s.from.getUTCFullYear(), z = s.to.getUTCFullYear(), o = seen.get(s.sign); seen.set(s.sign, o ? [Math.min(o[0], a), Math.max(o[1], z)] : [a, z]); } return [...seen].map(([sign, [from, to]]) => ({ p, sign: SIGNS[sign]!, from, to })).sort((x, y) => x.from - y.from || x.to - y.to); };
      setAll({ Pluto: of("Pluto"), Neptune: of("Neptune"), Uranus: of("Uranus") });
    });
    return () => { off = true; };
  }, []);
  const signOf = (p: Slow) => SIGNS[Math.floor((c?.lon[p] ?? 0) / 30) % 12]!, span = (s?: Stay) => (s ? (s.from <= 1920 ? t("to", { b: s.to }) : s.to >= 2030 ? t("from", { a: s.from }) : t("years", { a: s.from, b: s.to })) : "");
  return (
    <div className="space-y-16 md:space-y-24">
      <Night pic="generations" b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#1d2a4a" art={c ? <ul className="mx-auto w-full max-w-[420px] space-y-4">{SLOW.map((p) => <li key={p} className="flex items-center gap-4 rounded-[20px] border border-white/15 p-4"><PlanetDot body={p} className="h-14 w-14 text-[26px]" /><span className="min-w-0 flex-1"><span className="block font-display text-[1.5rem] leading-tight">{t("inSign", { planet: tk(`planet.${p}`), sign: signsIn[signOf(p)] })}</span><span className="block text-[15.5px] text-white/70">{span(all?.[p].find((x) => x.sign === signOf(p)))}</span></span><SignGlyph sign={signOf(p)} variant="line" className="h-8 w-8 shrink-0 text-[#D9B36A]" /></li>)}</ul> : undefined}>
        {c && <><p className="mt-4 max-w-2xl font-display text-[clamp(2.1rem,6.4vw,3.9rem)] leading-[1.02] text-balance">{t(`pluto.${signOf("Pluto") as "leo"}.t`)}</p><p className="mt-5 max-w-xl text-[18px] leading-relaxed text-white/85">{t(`pluto.${signOf("Pluto") as "leo"}.x`)}</p></>}
      </Night>
      {c && <section><h2 className={H2}>{t("mine")}</h2>
        <div className="mt-7">{SLOW.map((p) => { const s = signOf(p), h = houseOf(c.first, c.lon[p]); return <article key={p} className={cn("grid gap-x-12 gap-y-4 border-t py-9 md:grid-cols-[18rem_minmax(0,1fr)]", line)}><div><h3 className="font-display text-[1.7rem] leading-tight">{t(`what.${p}.t`)}</h3><p className="mt-2 text-[16px] leading-relaxed opacity-75">{t(`what.${p}.x`)}</p></div><div className="text-[17.5px] leading-relaxed"><p>{p === "Pluto" ? t(`pluto.${s as "leo"}.x`) : p === "Neptune" ? t(`neptune.${s as "leo"}`) : t(`uranus.${s}`)}</p><p className="mt-3 opacity-90">{t("here", { n: h, about: tk(`house.${h as 1}`) })}</p></div></article>; })}</div>
        {c.asc === null && <><p className="mt-2 max-w-2xl text-[16px] leading-relaxed opacity-75">{tk("fromSun")}</p><button type="button" onClick={() => { b.setEdit(true); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={cn(GOLD_BTN, "mt-5")}>{tk("addTime")}</button></>}</section>}
      {all && <section><h2 className={H2}>{t("allT")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("allX")}</p>
        <div role="tablist" className="mt-6 flex flex-wrap gap-2">{SLOW.map((p) => <button key={p} type="button" role="tab" aria-selected={p === open} onClick={() => setOpen(p)} className={cn("inline-flex min-h-12 items-center gap-2.5 rounded-full border py-1 pr-5 pl-1.5 text-[16px]", p === open ? "border-gold bg-gold/15" : line)}><PlanetDot body={p} className="h-9 w-9 text-[18px]" />{tk(`planet.${p}`)}</button>)}</div>
        <ul className="mt-6 grid gap-x-14 md:grid-cols-2">{all[open].map((s) => <li key={s.sign} className={cn("border-t py-6", c && signOf(open) === s.sign ? "border-gold" : line)}><p className="flex items-center gap-3 font-display text-[1.35rem] leading-tight"><SignGlyph sign={s.sign} variant="line" className="h-6 w-6 shrink-0 text-gold" />{t("inSign", { planet: tk(`planet.${open}`), sign: signsIn[s.sign] })}</p><p className="mt-1 text-[15.5px] text-gold tabular-nums">{span(s)}</p><p className="mt-2 text-[17px] leading-relaxed opacity-90">{open === "Pluto" ? t(`pluto.${s.sign as "leo"}.x`) : open === "Neptune" ? t(`neptune.${s.sign as "leo"}`) : t(`uranus.${s.sign}`)}</p></li>)}</ul></section>}
    </div>
  );
}
