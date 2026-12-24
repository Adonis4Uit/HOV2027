"use client";
import type { Stay } from "@hov/astro/skies";
import { SIGNS } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { cn } from "@/lib/cn";
import { houseOf, useChart } from "./chart";
import { HousesRing, PlanetDot } from "./HousesRing";
import { H2, lineOf, Night, useBorn } from "./kit";

const DAY = 86_400_000, POINTS = ["Sun", "Moon", "Mercury", "Venus", "Mars"] as const;
type Point = (typeof POINTS)[number];
type Data = { now: number; at: number; stays: Stay[]; back: { from: Date; to: Date }[]; days: { at: Date; point: Point; much: boolean }[]; ret: Date | null };

/** B13: the house Jupiter is crossing, until when, the good days and his return (switch «jupiterYear»). */
export function JupiterYear({ app }: { app?: boolean }) {
  const t = useTranslations("JupiterYear"), tk = useTranslations("Skies"), fmt = useFormatter(), b = useBorn(), c = useChart(b.born), [d, setD] = useState<Data | null>(null), line = lineOf(app);
  useEffect(() => {
    if (!c) return setD(null);
    let off = false;
    void Promise.all([import("@hov/astro/cycles"), import("@hov/astro/skies")]).then(([{ longitudeOf, passages }, { backwards, stays }]) => {
      if (off) return;
      const n = Date.now(), now = new Date(n), end = new Date(n + 500 * DAY), all = stays("Jupiter", new Date(n - 400 * DAY), end), days: Data["days"] = [];
      for (const point of POINTS) for (const a of [0, 60, 90, 120, 180, 240, 270, 300]) for (const at of passages("Jupiter", (c.lon[point] + a) % 360, now, new Date(n + 365 * DAY), 6)) days.push({ at, point, much: a === 90 || a === 180 || a === 270 });
      const ret = passages("Jupiter", c.lon.Jupiter, new Date(Math.max(n - 40 * DAY, c.when.getTime() + 9 * 365 * DAY)), new Date(n + 13 * 365 * DAY), 8)[0] ?? null;
      const i = all.findIndex((s) => s.from.getTime() <= n && s.to.getTime() > n);
      setD({ now: n, at: longitudeOf("Jupiter", now), stays: all.slice(Math.max(0, i)), back: backwards("Jupiter", new Date(n - 150 * DAY), end).filter((x) => x.to.getTime() > n && x.to.getTime() < end.getTime()), days: days.sort((x, y) => x.at.getTime() - y.at.getTime()), ret });
    });
    return () => { off = true; };
  }, [c]);
  const day = (x: Date) => fmt.dateTime(x, { day: "numeric", month: "long", year: "numeric" }), cur = d?.stays[0], h = c && cur ? houseOf(c.first, cur.sign * 30) : 0;
  return (
    <div className="space-y-20 md:space-y-28">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#2c2350" art={<HousesRing first={c?.first ?? 0} bodies={d ? [{ body: "Jupiter", lon: d.at }] : []} on={h || undefined} label={tk("ring")} name={(n) => `${tk("houseN", { n })}: ${tk(`house.${n}` as "house.1")}`} />}>
        {c && d && cur && <>
          <p className="mt-4 font-display text-[clamp(2.3rem,7vw,4.2rem)] leading-[0.98] text-balance first-letter:uppercase">{tk(`house.${h}` as "house.1")}</p>
          <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-[#E8CB8F]">{t("until", { n: h, date: day(cur.to) })}</p>
          <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-white/65">{tk(c.asc === null ? "fromSun" : "fromAsc")}</p>
        </>}
      </Night>
      {c && d && cur && <>
        <section className="grid gap-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-16">
          <div><h2 className={H2}>{t("luckT")}</h2><p className="mt-5 max-w-2xl text-[19px] leading-relaxed">{t(`luck.${h}` as "luck.1")}</p></div>
          <div className={cn("border-t pt-6 md:border-t-0 md:border-l md:pt-1 md:pl-10", line)}><h3 className="text-[17px] text-gold">{t("doT")}</h3><p className="mt-3 font-display text-[clamp(1.6rem,4.6vw,2.2rem)] leading-tight text-balance">{t(`do.${h}` as "do.1")}</p></div>
        </section>
        <section><h2 className={H2}>{t("path")}</h2>
          <ol className={cn("mt-7 border-b", line)}>{d.stays.map((s, i) => { const n = houseOf(c.first, s.sign * 30); return (
            <li key={i} className={cn("grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4 border-t py-6 md:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)] md:gap-x-8", line)}><SignGlyph sign={SIGNS[s.sign]!} variant="line" className="mt-1 h-7 w-7 text-gold" />
              <div><p className="font-display text-2xl leading-tight first-letter:uppercase">{tk(`house.${n}` as "house.1")}</p><p className="mt-1 text-[15.5px] opacity-75">{i === d.stays.length - 1 ? `${day(s.from)} →` : t("stay", { from: day(s.from), to: day(s.to) })}{i > 1 && d.stays.slice(0, i - 1).some((x) => x.sign === s.sign) ? `. ${t("backTo")}` : ""}</p></div>
              <p className="col-start-2 mt-3 text-[16.5px] leading-relaxed opacity-85 md:col-start-3 md:mt-0">{t(`luck.${n}` as "luck.1")}</p></li>); })}</ol>
          {d.back[0] && <div className="mt-8 max-w-2xl"><h3 className="font-display text-2xl">{t("rxT")}</h3><p className="mt-2 text-[17px] leading-relaxed">{t("rx", { from: day(d.back[0].from), to: day(d.back[0].to) })}</p></div>}
        </section>
        <section><h2 className={H2}>{t("daysT")}</h2><p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("daysX")}</p>
          {d.days.length ? <ul className="mt-8 grid gap-x-14 md:grid-cols-2">{d.days.map((x, i) => <li key={i} className={cn("flex items-start gap-4 border-t py-5", line)}><PlanetDot body={x.point} className={cn(x.much && "opacity-60")} /><div className="min-w-0"><p className="text-[17px] tabular-nums">{day(x.at)}</p><p className="mt-1 text-[16.5px] leading-relaxed opacity-85"><span className="text-gold">{tk(`planet.${x.point}`)}.</span> {t(x.much ? "much" : `good.${x.point}`)}</p></div></li>)}</ul> : <p className="mt-6 text-[17px]">{t("noDays")}</p>}
        </section>
        {d.ret && <section className={cn("rounded-[22px] border p-6 sm:p-9", line)}><h2 className="font-display text-[clamp(1.8rem,4.6vw,2.6rem)] leading-tight">{t("retT")}</h2><p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed">{t("ret", { date: fmt.dateTime(d.ret, { month: "long", year: "numeric" }) })}</p></section>}
      </>}
    </div>
  );
}
