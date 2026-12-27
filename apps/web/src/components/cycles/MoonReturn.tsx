"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { bornAt, placeOf } from "@/lib/born";
import { cn } from "@/lib/cn";
import { houseOf, useChart } from "./chart";
import { HousesRing } from "./HousesRing";
import { GOLD_BTN, H2, lineOf, Night, useBorn } from "./kit";

type Month = { at: Date; asc: number | null; moon: number; angle: number; venus: number; now: boolean };
/** G27: the moment of every month when the Moon is back where she was at the birth, and the month that opens then (switch «moonReturn»). */
export function MoonReturn({ signsIn, app }: { signsIn: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("MoonReturn"), tk = useTranslations("Skies"), fmt = useFormatter(), b = useBorn(), c = useChart(b.born), line = lineOf(app), [rows, setRows] = useState<Month[]>([]), [k, setK] = useState(0), exact = c?.asc != null;
  useEffect(() => {
    if (!c || !b.born) return setRows([]);
    let off = false; const born = b.born;
    void (async () => {
      const [{ passages, longitudeOf }, { ascendant, moonPhase }, place] = await Promise.all([import("@hov/astro/cycles"), import("@hov/astro"), born.city ? placeOf(born.city.id) : null]);
      if (off) return;
      const now = Date.now(), all = passages("Moon", c.lon.Moon, new Date(now - 29 * 864e5), new Date(now + 118 * 864e5), 1).sort((x, y) => x.getTime() - y.getTime()), past = all.filter((x) => x.getTime() <= now).slice(-1), next = all.filter((x) => x.getTime() > now).slice(0, 4);
      setRows([...past, ...next].map((at) => ({ at, asc: exact && place ? Math.floor(ascendant(at, place.latitude, place.longitude) / 30) % 12 : null, moon: longitudeOf("Moon", at), venus: longitudeOf("Venus", at), angle: moonPhase(at).angle, now: at.getTime() <= now }))); setK(0);
    })();
    return () => { off = true; };
  }, [c, b.born, exact]);
  const m = rows[k], next = rows[k + 1], first = m ? (m.asc ?? c?.first ?? 0) : 0, h = m ? houseOf(first, m.moon) : 0, hv = m ? houseOf(first, m.venus) : 0, zone = b.born?.city?.timeZone, day = (d: Date, hour?: boolean) => fmt.dateTime(d, { day: "numeric", month: "long", ...(hour ? { hour: "2-digit", minute: "2-digit" } : {}), ...(zone ? { timeZone: zone } : {}) });
  return (
    <div className="space-y-16 md:space-y-24">
      <Night pic="moonreturn" b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#24304f" art={m ? <HousesRing first={first} bodies={[{ body: "Moon", lon: m.moon }, { body: "Venus", lon: m.venus }]} on={h} label={tk("ring")} name={(n) => `${tk("houseN", { n })}: ${tk(`house.${n}` as "house.1")}`} /> : undefined}>
        {m && <>
          <p className="mt-4 text-[17px] text-white/80">{t(m.now ? "since" : "from", { d: day(m.at, exact) })}</p>
          <p className="mt-2 max-w-2xl font-display text-[clamp(2.2rem,6.8vw,4.2rem)] leading-[1] text-balance">{t(`house.${h as 1}.t`)}</p>
          <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-[#F0DDBB]">{t(`house.${h as 1}.x`)}</p>
          {next && <p className="mt-5 text-[16px] text-white/70">{t("until", { d: day(next.at) })}</p>}
          {!exact && <><p className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-white/70">{t("rough")}</p><button type="button" onClick={() => b.setEdit(true)} className={cn(GOLD_BTN, "mt-5")}>{tk("addTime")}</button></>}
        </>}
      </Night>
      {m && c && <>
        <section className={cn("grid gap-x-12 gap-y-10", m.asc !== null ? "lg:grid-cols-3" : "md:grid-cols-2")}>
          {m.asc !== null && <div className={cn("border-t pt-7", line)}><h2 className="flex items-center gap-3.5 font-display text-[1.8rem] leading-tight"><SignGlyph sign={SIGNS[m.asc]!} variant="line" className="h-8 w-8 shrink-0 text-gold" />{t("toneT", { sign: signsIn[SIGNS[m.asc]!] })}</h2><p className="mt-3 text-[17.5px] leading-relaxed">{t(`tone.${SIGNS[m.asc]!}`)}</p></div>}
          <div className={cn("border-t pt-7", line)}><h2 className="font-display text-[1.8rem] leading-tight">{t("venusT", { n: hv })}</h2><p className="mt-3 text-[17.5px] leading-relaxed">{t(`venus.${hv as 1}`)}</p></div>
          <div className={cn("border-t pt-7", line)}><h2 className="font-display text-[1.8rem] leading-tight">{t("doT")}</h2><p className="mt-3 text-[17.5px] leading-relaxed">{t(`house.${h as 1}.d`)}</p></div>
        </section>
        <section><h2 className={H2}>{t("nextT")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("nextX")}</p>
          <ul className="mt-7">{rows.map((x, i) => { const n = houseOf(x.asc ?? c.first, x.moon); return <li key={i} className={cn("border-t", line)}><button type="button" aria-pressed={i === k} onClick={() => { setK(i); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 py-5 text-left sm:grid-cols-[14rem_minmax(0,1fr)_auto]"><span className="text-[17px] tabular-nums">{day(x.at, exact)}</span><span className="col-span-2 font-display text-[1.35rem] leading-tight sm:col-span-1">{t(`house.${n as 1}.t`)}</span><span className={cn("text-[15.5px] max-sm:col-start-2 max-sm:row-start-1", i === k ? "text-gold" : "opacity-60")}>{t(i === k ? "open" : x.now ? "nowM" : "see")}</span></button></li>; })}</ul></section>
      </>}
    </div>
  );
}
