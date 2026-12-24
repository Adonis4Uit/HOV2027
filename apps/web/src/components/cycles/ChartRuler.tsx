"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { COLOURS_OF } from "@/lib/planet-colours";
import { RULES, type Ruler } from "@/lib/planets-rules";
import { houseOf, useChart } from "./chart";
import { HousesRing, PlanetDot } from "./HousesRing";
import { GOLD_BTN, H2, lineOf, Night, useBorn } from "./kit";

const SEVEN: Ruler[] = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"], signOf = (l: number) => SIGNS[Math.floor(l / 30) % 12]!;
/** B20: the planet that rules the Ascendant: what it is like, where it lives, how it dresses her (switch «chartRuler»). */
export function ChartRuler({ signsIn, app }: { signsIn: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("ChartRuler"), tk = useTranslations("Skies"), tp = useTranslations("Planets"), fmt = useFormatter(), b = useBorn(), c = useChart(b.born), [now, setNow] = useState<{ lon: number; rx: boolean } | null>(null), line = lineOf(app);
  const asc = c ? SIGNS[c.first]! : null, r = asc ? RULES[asc] : null;
  useEffect(() => { if (!r) return setNow(null); let off = false; void import("@hov/astro").then(({ eclipticLongitude, isRetrograde }) => { if (!off) { const d = new Date(); setNow({ lon: eclipticLongitude(r, d), rx: isRetrograde(r, d) }); } }); return () => { off = true; }; }, [r]);
  const h = c && r ? houseOf(c.first, c.lon[r]) : 0, sw = (x: Ruler) => <span aria-hidden="true" className="inline-flex overflow-hidden rounded-full align-top">{COLOURS_OF[x].map((k) => <span key={k} className="h-7 w-10" style={{ background: k }} />)}</span>;
  return (
    <div className="space-y-20 md:space-y-28">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#4a2a12" art={<HousesRing first={c?.first ?? 0} bodies={c && r ? [{ body: r, lon: c.lon[r] }] : []} on={h || undefined} label={tk("ring")} name={(n) => `${tk("houseN", { n })}: ${tk(`house.${n}` as "house.1")}`} />}>
        {c && r && asc && <>
          <p className="mt-4 text-[17.5px] leading-relaxed text-white/80">{t(c.asc === null ? "bySun" : "byAsc", { sign: signsIn[asc] })}</p>
          <p className="mt-2 flex items-center gap-5 font-display text-[clamp(3rem,10vw,5.4rem)] leading-[0.95]"><PlanetDot body={r} className="h-14 w-14 text-[28px] sm:h-[4.4rem] sm:w-[4.4rem] sm:text-[36px]" />{tk(`planet.${r}`)}</p>
          <p className="mt-5 max-w-xl text-[19px] leading-relaxed text-[#F0DDBB]">{t(`who.${r}`)}</p>
          {asc in { scorpio: 1, aquarius: 1, pisces: 1 } && <p className="mt-4 text-[15.5px] text-white/65">{t(`modern.${asc as "scorpio"}`)}</p>}
          {c.asc === null && <><p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-white/65">{tk("fromSun")}</p><button type="button" onClick={() => b.setEdit(true)} className={cn(GOLD_BTN, "mt-5")}>{tk("addTime")}</button></>}
        </>}
      </Night>
      {c && r && <>
        <section className="grid gap-12 md:grid-cols-2 md:gap-16">
          <div className="min-w-0"><h2 className={H2}>{t("dressT")}</h2><p className="mt-5 text-[19px] leading-relaxed">{t(`dress.${r}`)}</p><div className="mt-6">{sw(r)}</div>
            <dl className="mt-6 text-[16.5px]">{([["fabrics", "fabrics"], ["day", "day"], ["metal", "metal"]] as const).map(([k, v]) => <div key={k} className={cn("grid grid-cols-[7rem_minmax(0,1fr)] gap-4 border-t py-3.5", line)}><dt className="text-gold">{t(k)}</dt><dd>{tp(`${r}.${v}`)}</dd></div>)}</dl></div>
          <div className="min-w-0"><h2 className={H2}>{t("lives", { n: h })}</h2><p className="mt-5 text-[19px] leading-relaxed">{t(`place.${h}` as "place.1")}</p><p className={cn("mt-6 border-t pt-5 text-[17px] leading-relaxed", line)}><span className="block text-gold">{t("inSign", { sign: signsIn[signOf(c.lon[r])] })}</span><span className="block first-letter:uppercase">{t(`speaks.${signOf(c.lon[r])}`)}.</span></p>
            {now && <p className={cn("mt-5 border-t pt-5 text-[17px] leading-relaxed", line)}><span className="block text-gold">{t("nowT")}, {fmt.dateTime(new Date(), { day: "numeric", month: "long" })}</span>{t("now", { sign: signsIn[signOf(now.lon)], n: houseOf(c.first, now.lon) })}{now.rx && ` ${t("nowRx")}`}</p>}</div>
        </section>
      </>}
      <section><h2 className={H2}>{t("allT")}</h2>
        <ul className="mt-8 grid gap-x-14 md:grid-cols-2">{SEVEN.map((x) => <li key={x} className={cn("flex items-start gap-5 border-t py-7", line)}><PlanetDot body={x} className={cn("h-14 w-14 text-[26px]", x === r && "outline-2 outline-offset-4 outline-gold")} /><div className="min-w-0"><h3 className="font-display text-2xl leading-tight">{tk(`planet.${x}`)}</h3><p className="mt-1 text-[15.5px] text-gold">{t("rules", { signs: fmt.list(SIGNS.filter((s) => RULES[s] === x).map((s) => signsIn[s])) })}</p><p className="mt-2 text-[17px] leading-relaxed opacity-85">{t(`who.${x}`)} {t(`dress.${x}`)}</p></div></li>)}</ul></section>
    </div>
  );
}
