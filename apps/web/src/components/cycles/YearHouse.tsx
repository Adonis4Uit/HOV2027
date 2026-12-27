"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { RULES, type Ruler } from "@/lib/planets-rules";
import { houseOf, useChart } from "./chart";
import { HousesRing, PlanetDot } from "./HousesRing";
import { GOLD_BTN, H2, lineOf, Night, useBorn } from "./kit";

/** G28: every birthday lights the next astrological house; its ruler leads the year (switch «yearHouse»). */
export function YearHouse({ signsIn, app }: { signsIn: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("YearHouse"), tk = useTranslations("Skies"), fmt = useFormatter(), b = useBorn(), c = useChart(b.born), line = lineOf(app), [pick, setPick] = useState<number | null>(null);
  const me = useMemo(() => {
    if (!c || !b.born) return null;
    const [y, m, d] = b.born.date.split("-").map(Number) as [number, number, number], now = new Date(), last = (yy: number) => Date.UTC(yy, m - 1, d, 12);
    let year = now.getUTCFullYear(); if (last(year) > now.getTime()) year -= 1;
    return { y, m, d, age: year - y, year, months: Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(year, m - 1 + i, d, 12))) };
  }, [c, b.born]);
  const age = pick ?? me?.age ?? 0, h = (age % 12) + 1, sign = c ? SIGNS[(c.first + h - 1) % 12]! : "aries", lord = RULES[sign] as Ruler, lordHouse = c ? houseOf(c.first, c.lon[lord]) : 1, day = (x: Date) => fmt.dateTime(x, { day: "numeric", month: "long" }), guests = c ? (Object.entries(c.lon) as [Ruler, number][]).filter(([, l]) => houseOf(c.first, l) === h).map(([k]) => k) : [], thisYear = pick === null || pick === me?.age;
  const start = me ? new Date(Date.UTC(me.y + age, me.m - 1, me.d, 12)) : null, month = me ? me.months.filter((x) => x.getTime() <= Date.now()).length : 1;
  return (
    <div className="space-y-16 md:space-y-24">
      <Night pic="yearhouse" b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#3f2a12" art={me && c ? <HousesRing first={c.first} bodies={[{ body: lord, lon: c.lon[lord] }]} on={h} label={tk("ring")} name={(n) => `${tk("houseN", { n })}: ${tk(`house.${n}` as "house.1")}`} /> : undefined}>
        {me && c && <>
          <p className="mt-4 text-[17px] text-white/80">{t(thisYear ? "now" : "then", { a: age, y: me.y + age })}</p>
          <p className="mt-2 max-w-2xl font-display text-[clamp(2.2rem,6.8vw,4.2rem)] leading-[1] text-balance">{t(`house.${h as 1}.t`)}</p>
          <p className="mt-3 text-[16.5px] text-[#E8CB8F]">{t("in", { n: h, sign: signsIn[sign] })}</p>
          <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-white/88">{t(`house.${h as 1}.x`)}</p>
          {start && <p className="mt-5 text-[16px] text-white/70">{t("range", { a: fmt.dateTime(start, { day: "numeric", month: "long", year: "numeric" }), b: fmt.dateTime(new Date(Date.UTC(me.y + age + 1, me.m - 1, me.d - 1, 12)), { day: "numeric", month: "long", year: "numeric" }) })}</p>}
          {c.asc === null && <><p className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-white/70">{tk("fromSun")}</p><button type="button" onClick={() => b.setEdit(true)} className={cn(GOLD_BTN, "mt-5")}>{tk("addTime")}</button></>}
        </>}
      </Night>
      {me && c && <>
        <section className="grid gap-x-16 gap-y-12 md:grid-cols-2">
          <div><h2 className={H2}>{t("lordT")}</h2><p className="mt-6 flex items-center gap-4 font-display text-[2rem] leading-tight"><PlanetDot body={lord} className="h-14 w-14 text-[27px]" />{tk(`planet.${lord}`)}</p><p className="mt-4 text-[17.5px] leading-relaxed">{t(`lord.${lord}`)}</p><p className={cn("mt-5 border-t pt-5 text-[17px] leading-relaxed opacity-90", line)}>{t("lordIn", { planet: tk(`planet.${lord}`), n: lordHouse, about: tk(`house.${lordHouse as 1}`) })}</p></div>
          <div><h2 className={H2}>{t("doT")}</h2><p className="mt-6 text-[17.5px] leading-relaxed">{t(`house.${h as 1}.d`)}</p>{!!guests.length && <p className={cn("mt-5 border-t pt-5 text-[17px] leading-relaxed opacity-90", line)}>{t("guests", { list: fmt.list(guests.map((g) => tk(`planet.${g}`))) })}</p>}</div>
        </section>
        {thisYear && <section><h2 className={H2}>{t("monthsT")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("monthsX")}</p>
          <ol className="mt-7 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">{me.months.map((d, i) => { const n = ((h - 1 + i) % 12) + 1, act = i + 1 === month; return <li key={i} className={cn("border-t py-4", act ? "border-gold" : line)}><span className={cn("block text-[15.5px]", act ? "text-gold" : "opacity-70")}>{day(d)}{act && `, ${t("nowM")}`}</span><span className="mt-1 block text-[17px] leading-snug first-letter:uppercase">{tk(`house.${n as 1}`)}</span></li>; })}</ol></section>}
        <section><h2 className={H2}>{t("lifeT")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("lifeX")}</p>
          <div className="mt-7 grid grid-cols-[repeat(auto-fill,minmax(5.6rem,1fr))] gap-2">{Array.from({ length: 84 }, (_, i) => i).map((a) => { const same = a % 12 === h - 1; return <button key={a} type="button" aria-pressed={a === age} onClick={() => { setPick(a); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={cn("min-h-14 rounded-xl border px-2 py-1.5 text-center text-[16px] leading-tight transition-colors", a === age ? "border-gold bg-gold/20" : same ? "border-gold/60" : cn(line, "hover:border-gold/60"))}>{t("age", { a })}<span className="block text-[14px] opacity-65">{me.y + a}</span></button>; })}</div></section>
      </>}
    </div>
  );
}
