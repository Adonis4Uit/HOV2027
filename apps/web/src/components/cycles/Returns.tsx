"use client";
import type { Return } from "@hov/astro/cycles";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { bornAt, placeOf, signAt } from "@/lib/born";
import { cn } from "@/lib/cn";
import { H2, lineOf, Night, useBorn } from "./kit";

const DAY = 86_400_000, YEAR = 365.25 * DAY, SPAN = 92;
type Year = Return & { moon: Sign; house: number | null };
type Data = { birth: Date; venus: Sign; saturn: Sign; years: Year[]; at: number; sat: Return[]; now: number };

/** Ideas 14 and 16: the year that begins when Venus comes back to her place at birth, and the returns of Saturn. */
export function Returns({ signsIn, app }: { signsIn: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("Returns"), fmt = useFormatter(), b = useBorn(), [d, setD] = useState<Data | null>(null);
  useEffect(() => {
    if (!b.born) return setD(null);
    let off = false; const q = b.born;
    void (async () => {
      const [{ longitudeOf, saturnReturns, venusYears }, { ascendant }, place] = await Promise.all([import("@hov/astro/cycles"), import("@hov/astro"), q.city ? placeOf(q.city.id) : null]);
      if (off) return;
      const birth = bornAt(q), v = longitudeOf("Venus", birth), s = longitudeOf("Saturn", birth), now = Date.now();
      const years = venusYears(v, new Date(Math.max(birth.getTime() + 200 * DAY, now - 4.3 * YEAR)), new Date(now + 1.8 * YEAR)).map((y): Year => ({ ...y, moon: signAt(longitudeOf("Moon", y.from)), house: place ? ((SIGNS.indexOf(signAt(v)) - SIGNS.indexOf(signAt(ascendant(y.from, place.latitude, place.longitude))) + 12) % 12) + 1 : null }));
      setD({ birth, venus: signAt(v), saturn: signAt(s), years, at: years.filter((y) => y.from.getTime() <= now).length - 1, sat: saturnReturns(birth, s, SPAN), now });
    })();
    return () => { off = true; };
  }, [b.born]);
  const zone = b.born?.city?.timeZone ?? "Europe/Warsaw", day = (x: Date) => fmt.dateTime(x, { day: "numeric", month: "long", year: "numeric", timeZone: zone }), my = (x: Date) => fmt.dateTime(x, { month: "long", year: "numeric", timeZone: zone }), list = (a: Date[]) => fmt.list(a.map(day));
  const cur = d?.years[d.at], next = d?.years[d.at + 1], line = lineOf(app);
  const left = d && next ? Math.max(0, Math.ceil((next.from.getTime() - d.now) / DAY)) : 0, done = d && cur && next ? Math.min(1, (d.now - cur.from.getTime()) / (next.from.getTime() - cur.from.getTime())) : 0, R = 88, C = 2 * Math.PI * R;
  const pos = (x: Date | number) => `${Math.min(100, Math.max(0, (((typeof x === "number" ? x : x.getTime()) - (d?.birth.getTime() ?? 0)) / YEAR / SPAN) * 100))}%`;
  return (
    <div className="space-y-20 md:space-y-28">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} art={d && cur && next ? (
        <div className="relative mx-auto w-[min(70vw,340px)] lg:w-full lg:max-w-[400px]">
          <svg viewBox="0 0 200 200" className="block w-full -rotate-90" role="img" aria-label={t("left", { n: left })}>
            <circle cx="100" cy="100" r={R} fill="none" stroke="#fff" strokeOpacity=".13" strokeWidth="1.2" />
            <circle cx="100" cy="100" r={R} fill="none" stroke="#D9B36A" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${C * done} ${C}`} />
            <circle cx={100 + R * Math.cos(done * 2 * Math.PI)} cy={100 + R * Math.sin(done * 2 * Math.PI)} r="5.5" fill="#F6E3B8" />
          </svg>
          <div className="absolute inset-0 grid place-content-center justify-items-center px-10 text-center"><SignGlyph sign={d.venus} variant="line" className="h-10 w-10 text-[#D9B36A]" /><p className="mt-3 font-display text-[clamp(1.5rem,5vw,2.1rem)] leading-tight">{t("left", { n: left })}</p></div>
        </div>
      ) : undefined}>
        {d && cur && next && <>
          <p className="mt-4 font-display text-[clamp(2.2rem,6.6vw,3.9rem)] leading-[0.98] text-balance">{t("began", { date: day(cur.from) })}</p>
          <p className="mt-4 text-[17.5px] leading-relaxed text-[#E8CB8F]">{t("ends", { date: day(next.from) })}</p>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/80">{t("venusX", { sign: signsIn[d.venus] })}</p>
          {cur.exact.length > 1 && <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-white/70">{t("thrice", { dates: list(cur.exact) })}</p>}
        </>}
      </Night>

      {d && cur && <section>
        <h2 className={H2}>{t("venusT")}</h2>
        <div className="mt-8 grid gap-x-14 gap-y-10 md:grid-cols-2">
          <div className={cn("border-t pt-6", line)}><p className="flex items-center gap-2.5 text-[15px] opacity-70"><SignGlyph sign={cur.moon} variant="line" className="h-5 w-5" />{t("tasteBy", { sign: signsIn[cur.moon] })}</p><h3 className="mt-3 font-display text-2xl leading-tight">{t("tasteT")}</h3><p className="mt-2 text-[18px] leading-relaxed">{t(`taste.${cur.moon}`)}</p></div>
          <div className={cn("border-t pt-6", line)}>{cur.house && <p className="mb-3 text-[15px] opacity-70">{t("whereBy", { n: cur.house })}</p>}<h3 className="font-display text-2xl leading-tight">{t("whereT")}</h3>{cur.house ? <p className="mt-2 text-[18px] leading-relaxed">{t(`where.${cur.house}` as "where.1")}</p> : <button type="button" onClick={() => { b.setEdit(true); scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }} className="mt-2 min-h-12 text-left text-[17px] leading-relaxed text-gold underline decoration-1 underline-offset-[6px]">{t("whereNo")}</button>}</div>
        </div>
        {d.years.length > 2 && <>
          <h3 className="mt-14 font-display text-[clamp(1.6rem,4vw,2.2rem)] leading-tight">{t("diary")}</h3><p className="mt-2 text-[16.5px] opacity-75">{t("diaryX")}</p>
          <ol className={cn("mt-6 border-b", line)}>{[...d.years].reverse().map((y) => { const k = d.years.indexOf(y), tag = k === d.at ? t("current") : k === d.at + 1 ? t("upcoming") : ""; return (
            <li key={y.from.toISOString()} className={cn("grid gap-x-8 gap-y-1 border-t py-5 sm:grid-cols-[13rem_minmax(0,1fr)]", line, k > d.at && "opacity-70")}><p className="text-[16px]"><span className="tabular-nums">{day(y.from)}</span>{tag && <span className="block text-[14.5px] text-gold">{tag}</span>}</p><p className="text-[16.5px] leading-relaxed">{t(`taste.${y.moon}`)}</p></li>); })}</ol>
        </>}
      </section>}

      {d && <section>
        <h2 className={H2}>{t("saturnT")}</h2>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("saturnX", { sign: signsIn[d.saturn] })}</p>
        <div className="mt-10" role="img" aria-label={t("line")}>
          <div className="relative h-3 rounded-full bg-current/10">
            <span className="absolute inset-y-0 left-0 rounded-full bg-gold/30" style={{ width: pos(d.now) }} />
            {d.sat.map((r) => <span key={r.from.toISOString()} className="absolute inset-y-0 min-w-2 rounded-full bg-gold" style={{ left: pos(r.from), width: `max(8px, calc(${pos(r.to)} - ${pos(r.from)}))` }} />)}
            <span className="absolute top-1/2 h-6 w-[3px] -translate-y-1/2 rounded bg-current" style={{ left: pos(d.now) }} />
          </div>
          <div className="relative mt-3 h-6 text-[14.5px] opacity-75"><span className="absolute left-0">{t("born")}</span><span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `clamp(6.2rem, ${pos(d.now)}, calc(100% - 1.6rem))` }}>{t("today")}</span></div>
        </div>
        <ol className={cn("mt-10 border-b", line)}>{d.sat.slice(0, 3).map((r, i) => { const n = i + 1, age = Math.floor((r.exact[0]!.getTime() - d.birth.getTime()) / YEAR), st = d.now > r.to.getTime() ? "past" : d.now >= r.from.getTime() ? "now" : "next"; return (
          <li key={i} className={cn("grid gap-x-10 gap-y-3 border-t py-8 md:grid-cols-[15rem_minmax(0,1fr)]", line)}>
            <div><p className="font-display text-[clamp(1.6rem,4vw,2.1rem)] leading-tight">{t("nth", { n })}</p><p className="mt-1 text-[16px] opacity-75">{t("age", { n: age })}</p><p className={cn("mt-2 text-[15px]", st === "now" ? "text-gold" : "opacity-70")}>{st === "next" ? t("until", { years: Math.floor((r.from.getTime() - d.now) / YEAR) }) : t(`state.${st}`)}</p></div>
            <div className="min-w-0"><p className="text-[18px] leading-relaxed">{t(`stage.${n}` as "stage.1")}</p><p className="mt-4 text-[16px] opacity-80">{t("season", { from: my(r.from), to: my(r.to) })}</p><p className="mt-1 text-[16px] opacity-80">{t("exact", { n: r.exact.length, dates: list(r.exact) })}</p></div>
          </li>); })}</ol>
        <div className="mt-10 grid gap-x-14 gap-y-8 md:grid-cols-2">{([["askT", "ask"], ["giftT", "gift"]] as const).map(([k, x]) => <div key={k}><h3 className="font-display text-2xl leading-tight">{t(k)}</h3><p className="mt-2 text-[18px] leading-relaxed">{t(`${x}.${d.saturn}`)}</p></div>)}</div>
        <p className="mt-10 max-w-2xl text-[15px] opacity-65">{t("note")}</p>
      </section>}
    </div>
  );
}
