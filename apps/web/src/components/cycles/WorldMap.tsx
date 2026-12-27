"use client";
import type { Body } from "@hov/astro";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { ATLAS_CITIES } from "@/lib/atlas-cities";
import { placeOf } from "@/lib/born";
import { cityName } from "@/lib/city-names";
import { cn } from "@/lib/cn";
import { ANGLES, type Angle, lineOfAngle, nearestAngle, type Spot } from "@/lib/world-lines";
import { DISC, PlanetDot } from "./HousesRing";
import { GOLD_BTN, H2, lineOf, Night, useBorn } from "./kit";
import { bornAt } from "@/lib/born";

const SEVEN: Body[] = ["Venus", "Sun", "Jupiter", "Moon", "Mars", "Mercury", "Saturn"], DASH: Record<Angle, string> = { mc: "", ic: "1.6 1.8", asc: "", dsc: "1.6 1.8" };
type Line = { b: Body; angle: Angle; km: number };
/** G26: the places of the Earth where a planet of the birth stands on one of the four angles (switch «worldMap»). */
export function WorldMap({ app }: { app?: boolean }) {
  const t = useTranslations("WorldMap"), tk = useTranslations("Skies"), loc = useLocale(), fmt = useFormatter(), b = useBorn(), line = lineOf(app), ok = !!b.born?.time && !!b.born.city, [subs, setSubs] = useState<Record<string, Spot> | null>(null), [on, setOn] = useState<Body>("Venus"), [city, setCity] = useState<CityOption | null>(null), [here, setHere] = useState<Spot | null>(null);
  useEffect(() => { if (!ok || !b.born) return setSubs(null); let off = false; const at = bornAt(b.born); void import("@hov/astro").then(({ subPoint }) => { if (!off) setSubs(Object.fromEntries(SEVEN.map((x) => [x, subPoint(x, at)]))); }); return () => { off = true; }; }, [b.born, ok]);
  useEffect(() => { if (!city) return setHere(null); let off = false; void placeOf(city.id).then((p) => { if (!off) setHere(p ? { lat: p.latitude, lon: p.longitude } : null); }); return () => { off = true; }; }, [city]);
  const lines = useMemo(() => (subs ? Object.fromEntries(ANGLES.map((a) => [a, lineOfAngle(subs[on]!, a)])) as Record<Angle, string> : null), [subs, on]);
  const best = useMemo(() => (subs ? ANGLES.map((a) => ({ a, list: ATLAS_CITIES.map(([n, c, lat, lon]) => ({ n: cityName(n, loc), c, lat, lon, ...nearestAngle(subs[on]!, { lat, lon }) })).filter((x) => x.angle === a && x.km < 900).sort((x, y) => x.km - y.km).slice(0, 5) })) : []), [subs, on, loc]);
  const mine = useMemo<Line[]>(() => (subs && here ? SEVEN.map((x) => { const n = nearestAngle(subs[x]!, here); return { b: x, angle: n.angle, km: n.km }; }).sort((x, y) => x.km - y.km) : []), [subs, here]);
  const region = useMemo(() => { try { return new Intl.DisplayNames([loc], { type: "region" }); } catch { return null; } }, [loc]), km = (n: number) => t("km", { n: fmt.number(Math.round(n / 10) * 10) }), dots = best.flatMap((x) => x.list).filter((c, i, l) => !l.slice(0, i).some((o) => Math.abs(o.lon - c.lon) < 24 && Math.abs(o.lat - c.lat) < 7)), map = useRef<HTMLDivElement>(null);
  // On a narrow screen the map opens on Europe.
  const drawn = !!subs; useEffect(() => { const el = map.current; if (el) el.scrollLeft = el.scrollWidth * 0.53 - el.clientWidth / 2; }, [drawn]);
  return (
    <div className="space-y-16 md:space-y-24">
      <Night pic="world" b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#123044">
        {b.born && !ok && <><p className="mt-4 max-w-xl font-display text-[clamp(1.7rem,5vw,2.6rem)] leading-tight">{t("needT")}</p><p className="mt-4 max-w-xl text-[17px] leading-relaxed text-white/80">{t("need")}</p><button type="button" onClick={() => b.setEdit(true)} className={cn(GOLD_BTN, "mt-6")}>{tk("addTime")}</button></>}
        {subs && <>
          <p className="mt-3 max-w-3xl font-display text-[clamp(1.9rem,5.4vw,3.4rem)] leading-[1.02] text-balance">{t(`gives.${on}.t`)}</p><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed text-white/85">{t(`gives.${on}.x`)}</p>
          <div role="group" aria-label={t("which")} className="mt-7 flex flex-wrap gap-2">{SEVEN.map((x) => <button key={x} type="button" aria-pressed={x === on} onClick={() => setOn(x)} className={cn("inline-flex min-h-12 items-center gap-2.5 rounded-full border py-1 pr-5 pl-1.5 text-[16px] transition-colors", x === on ? "border-[#E8CB8F] bg-white/12" : "border-white/20 text-white/80 hover:border-white/50")}><PlanetDot body={x} className="h-9 w-9 text-[18px]" />{tk(`planet.${x}`)}</button>)}</div>
        </>}
      </Night>
      {subs && lines && <>
        <section>
          <div ref={map} className="hov-world overflow-x-auto rounded-[22px] bg-[#0b1420]" tabIndex={0} role="group" aria-label={t("mapT", { planet: tk(`planet.${on}`) })}>
            <svg viewBox="-180 -80 360 150" className="block min-w-[760px]">
              <image href="/gen/planets/earth.jpg" x="-180" y="-90" width="360" height="180" preserveAspectRatio="none" opacity=".72" />
              <rect x="-180" y="-90" width="360" height="180" fill="#0a1626" opacity=".34" />
              {ANGLES.map((a) => <path key={a} d={lines[a]} fill="none" stroke={DISC[on][0]} strokeWidth={a === "mc" || a === "ic" ? 0.9 : 1.1} strokeDasharray={DASH[a]} strokeLinecap="round" />)}
              {ANGLES.map((a) => { const m = /M(-?[\d.]+) /.exec(lines[a])!, x = Math.max(-170, Math.min(168, Number(m[1]))); return a === "mc" || a === "ic" ? <text key={a} x={x + 2} y={-73} fontSize="4.6" fill="#F6EBD6">{t(`short.${a}`)}</text> : null; })}
              {dots.map((c) => <g key={c.n}><circle cx={c.lon} cy={-c.lat} r="1.15" fill="#fff" /><text x={c.lon + 2} y={-c.lat + 1.4} fontSize="4.4" fill="#fff" stroke="#0a1626" strokeWidth=".9" paintOrder="stroke">{c.n}</text></g>)}
              {here && city && <g><circle cx={here.lon} cy={-here.lat} r="2" fill="#E8CB8F" stroke="#0a1626" strokeWidth=".5" /><text x={here.lon + 3} y={-here.lat + 1.6} fontSize="5" fill="#F6E3B8" stroke="#0a1626" strokeWidth="1" paintOrder="stroke">{city.name}</text></g>}
            </svg>
          </div>
          <ul className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-[15.5px]">{ANGLES.map((a) => <li key={a} className="flex items-center gap-3"><svg viewBox="0 0 24 22" className="h-6 w-6 shrink-0" aria-hidden><path d={a === "mc" || a === "ic" ? "M12 1V21" : "M2 19C9 18 14 4 22 3"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray={DASH[a] && "3 4"} /></svg>{t(`angle.${a}.n`)}</li>)}</ul>
          <p className="mt-3 text-[15px] opacity-70">{t("credit")}</p>
        </section>
        <section><h2 className={H2}>{t("whereT", { planet: tk(`planet.${on}`) })}</h2>
          <div className="mt-7 grid gap-x-14 md:grid-cols-2">{best.map(({ a, list }) => <div key={a} className={cn("border-t py-7", line)}><h3 className="font-display text-[1.6rem] leading-tight first-letter:uppercase">{t(`angle.${a}.n`)}</h3><p className="mt-2 text-[17px] leading-relaxed opacity-85">{t(`angle.${a}.x`)}</p>
            {list.length ? <ul className="mt-4 space-y-1.5 text-[16.5px]">{list.map((c) => <li key={c.n} className="flex items-baseline justify-between gap-4"><span>{c.n}<span className="opacity-65">, {region?.of(c.c)}</span></span><span className="shrink-0 tabular-nums opacity-75">{km(c.km)}</span></li>)}</ul> : <p className="mt-4 text-[16px] opacity-70">{t("sea")}</p>}</div>)}</div></section>
        <section className={cn("rounded-[24px] border p-6 sm:p-10", line)}><h2 className={H2}>{t("cityT")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("cityX")}</p>
          <div className="mt-5 max-w-md"><CityField label={<span className="text-[16px] tracking-normal normal-case">{t("city")}</span>} hint="" placeholder={t("cityPh")} emptyText={t("cityNone")} value={city} onChange={setCity} tone={app ? "dark" : "light"} /></div>
          {here && city && mine[0] && <div className="mt-8"><p className="max-w-3xl font-display text-[clamp(1.5rem,4.2vw,2.3rem)] leading-tight text-balance">{mine[0].km < 800 ? t("strong", { city: city.name, planet: tk(`planet.${mine[0].b}`), angle: t(`angle.${mine[0].angle}.n`) }) : t("quiet", { city: city.name })}</p>
            {mine[0].km < 800 && <p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed">{t(`gives.${mine[0].b}.x`)} {t(`angle.${mine[0].angle}.x`)}</p>}
            <ul className="mt-6 max-w-2xl">{mine.slice(0, 4).map((x) => <li key={x.b} className={cn("flex items-center gap-4 border-t py-3.5 text-[16.5px]", line)}><PlanetDot body={x.b} className="h-9 w-9 text-[18px]" /><span className="min-w-0 flex-1">{tk(`planet.${x.b}`)}, {t(`angle.${x.angle}.n`)}</span><span className="tabular-nums opacity-75">{km(x.km)}</span></li>)}</ul></div>}</section>
        <p className="max-w-3xl text-[16px] leading-relaxed opacity-75">{t("how")}</p>
      </>}
    </div>
  );
}
