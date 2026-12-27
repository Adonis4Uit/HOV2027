"use client";
import type { Night as NightT, Seen } from "@hov/astro/skies";
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { Opening } from "@/components/mine/kit";
import { PlayBar, usePlayer } from "@/components/ui/Player";
import { useFeature } from "@/components/ui/SiteUi";
import { type Place, placeOf } from "@/lib/born";
import { cn } from "@/lib/cn";
import { DISC, PlanetDot } from "./HousesRing";
import { H2, lineOf } from "./kit";

type Body = Seen["body"]; type Lib = typeof import("@hov/astro/skies");
type Town = CityOption & Partial<Place>;
const WARSAW: Town = { id: 0, name: "Warszawa", country: "PL", region: "", timeZone: "Europe/Warsaw", latitude: 52.23, longitude: 21.01 }, KEY = "hov.sky.city", ORDER: Body[] = ["Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"], STEP = 5 * 60_000;
const DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const, dirOf = (az: number) => DIRS[Math.round(az / 45) % 8]!;
/** The little stars of the drawing: always the same ones. */
const STARS = Array.from({ length: 70 }, (_, i) => { const a = Math.sin(i * 127.1) * 43758.5, b = Math.sin(i * 311.7) * 24634.6; const r1 = (n: number) => Math.round(n * 10) / 10; return { x: r1((a - Math.floor(a)) * 270), y: r1(8 + (b - Math.floor(b)) * 142), r: [0.35, 0.48, 0.61, 0.74, 0.87][(i * 7) % 5]! }; });
const mix = (a: number[], b: number[], f: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * f)).join(" ")})`;

/** B21: the planets to see tonight with the naked eye from a city, on a sky that follows the hour (switch «tonightSky»). */
export function Tonight({ app }: { app?: boolean }) {
  const t = useTranslations("Tonight"), tk = useTranslations("Skies"), fmt = useFormatter(), id = useId(), line = lineOf(app), lib = useRef<Lib | null>(null), sky = useRef<HTMLDivElement>(null);
  const [town, setTown] = useState<Town>(WARSAW), [place, setPlace] = useState<Place | null>(null), [bad, setBad] = useState(false), [night, setNight] = useState<NightT | null | undefined>(undefined), [at, setAt] = useState(0);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Town | null; if (v?.name && v.timeZone) setTown(v); } catch { /* storage blocked */ } }, []);
  useEffect(() => {
    if (town.id === 0) { setBad(false); return setPlace(WARSAW as Place); }
    let off = false; void placeOf(town.id).then((p) => { if (!off) { setBad(!p); if (p) setPlace(p); } });
    return () => { off = true; };
  }, [town]);
  useEffect(() => {
    if (!place) return; let off = false;
    void import("@hov/astro/skies").then((m) => {
      if (off) return; lib.current = m; const now = new Date(), n = m.nightSky(place.latitude, place.longitude, now); setNight(n);
      if (n) { const x = now.getTime(); setAt(x > n.sunset.getTime() && x < n.sunrise.getTime() ? x : Math.min(n.sunrise.getTime(), Math.max(n.dark.getTime(), n.seen[0]?.best.getTime() ?? 0) || n.dark.getTime())); }
    });
    return () => { off = true; };
  }, [place]);
  // The night goes by itself, slowly, from sunset to sunrise and again (switch «tonightAuto»).
  const auto = useFeature("tonightAuto"), box = useRef<HTMLDivElement>(null), p = usePlayer({ at, set: setAt, min: night?.sunset.getTime() ?? 0, max: night?.sunrise.getTime() ?? 1, secs: 34, step: 60_000, auto, from: night?.sunset.getTime(), box, ready: !!night });
  const choose = (c: CityOption | null) => { if (!c) return; setTown(c); try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* no room */ } };
  const zone = place?.timeZone ?? "Europe/Warsaw", hm = useCallback((d: Date | number) => fmt.dateTime(new Date(d), { hour: "2-digit", minute: "2-digit", timeZone: zone }), [fmt, zone]);
  const pos = useMemo(() => { if (!lib.current || !place || !night) return null; const d = new Date(at); return { sun: lib.current.heightOf("Sun", d, place.latitude, place.longitude).alt, list: ORDER.map((b) => ({ b, ...lib.current!.heightOf(b, d, place.latitude, place.longitude) })) }; }, [at, place, night]);
  const mid = (place?.latitude ?? 1) >= 0 ? 180 : 0, X = (az: number) => ((((az - mid + 540) % 360) - 180) + 135), Y = (alt: number) => 158 - alt * 1.6;
  const see = (b: Body) => night?.seen.find((s) => s.body === b), visible = (b: Body) => { const s = see(b); return !!s && at >= s.from.getTime() - STEP && at <= s.to.getTime() + STEP; };
  const up = (pos?.list ?? []).filter((x) => visible(x.b)), f = pos ? Math.min(1, Math.max(0, -pos.sun / 14)) : 1, high = (alt: number) => (alt < 8 ? t("high.low") : alt > 72 ? t("high.top") : t("high.fists", { n: Math.round(alt / 10) }));
  // The name stands beside the planet: on the other side when another name is already there.
  const marks: { b: Body; px: number; py: number; r: number; left: boolean }[] = [];
  for (const x of up) { const px = X(x.az), py = Y(x.alt), r = x.b === "Moon" ? 6.4 : x.b === "Venus" ? 3.4 : x.b === "Jupiter" ? 3 : 2.2; if (px < 0 || px > 270) continue; const busy = marks.some((m) => Math.abs(m.py - py) < 10 && !m.left && Math.abs(m.px - px) < 50); marks.push({ b: x.b, px, py, r, left: px > 205 || (busy && px > 60) }); }
  const span = (s: Seen) => { const n = night!, all = s.from.getTime() - n.dark.getTime() < 40 * 60_000 && n.dawn.getTime() - s.to.getTime() < 40 * 60_000; return t(all ? "allNight" : "fromTo", { from: hm(s.from), to: hm(s.to) }); };
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening title={t("title")} lead={t("lead")} glow="#1b2c55" art={<div className="self-end lg:pb-1"><CityField label={<span className="text-[15px] tracking-normal text-white/75 normal-case">{t("city")}</span>} hint="" placeholder={t("cityPh")} emptyText={t("cityNo")} value={town} onChange={choose} invalid={bad} />{bad && <p role="alert" className="mt-2 text-[15.5px] text-[#F0A79A]">{t("noCity")}</p>}</div>} />
      <section ref={sky} className="-mt-8 scroll-mt-24 md:-mt-14">
        {night === null ? <div className={cn("rounded-[22px] border p-6 sm:p-9", line)}><h2 className="font-display text-[clamp(1.7rem,4.6vw,2.5rem)] leading-tight">{t("whiteT")}</h2><p className="mt-3 text-[17px] leading-relaxed">{t("white")}</p></div> : <>
          <div ref={box} className="overflow-hidden rounded-[22px] bg-[#0b0d1c] text-[#F3E9DD]">
            <svg viewBox="0 0 270 178" className="block w-full" role="img" aria-label={night && pos ? (up.length ? t("sky", { time: hm(at), list: fmt.list(up.map((x) => `${tk(`planet.${x.b}`)} (${t(`dir.${dirOf(x.az)}`)})`)) }) : t("skyNone", { time: hm(at) })) : t("busy")}>
              <defs><linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix([52, 74, 128], [9, 10, 26], f)} /><stop offset=".72" stopColor={mix([150, 110, 140], [22, 24, 52], f)} /><stop offset="1" stopColor={mix([236, 150, 110], [48, 40, 66], f)} /></linearGradient></defs>
              <rect width="270" height="178" fill={`url(#${id}s)`} />
              {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={Math.round(f * (35 + (i % 4) * 16)) / 100} />)}
              {[30, 60].map((a) => <path key={a} d={`M0 ${Y(a)}H270`} stroke="#fff" strokeOpacity=".1" strokeWidth=".4" strokeDasharray="1.5 2.5" />)}
              {marks.map((x) => <g key={x.b}><circle cx={x.px} cy={x.py} r={x.r * 2.6} fill={DISC[x.b][0]} opacity=".16" /><circle cx={x.px} cy={x.py} r={x.r} fill={DISC[x.b][0]} /><text x={x.left ? x.px - x.r * 2.6 - 2 : x.px + x.r * 2.6 + 2} y={x.py} fill="#F3E9DD" textAnchor={x.left ? "end" : "start"} dominantBaseline="central" className="text-[8.6px] md:text-[6px]">{tk(`planet.${x.b}`)}</text></g>)}
              <path d="M0 160C18 154 30 159 46 156S74 160 92 157s26-6 44-3 30 6 50 2 34 4 52 1 22 1 32-1V178H0Z" fill="#07070f" />
              {([[0, "N"], [90, "E"], [180, "S"], [270, "W"]] as const).map(([a, k]) => { const x = X(a); return x < 6 || x > 264 ? null : <text key={k} x={x} y="172" fill="#F3E9DD" fillOpacity=".85" textAnchor="middle" className="text-[8px] md:text-[6px]">{t(`ax.${k}`)}</text>; })}
            </svg>
            <div className="px-5 pt-4 pb-6 sm:px-8">
              {night ? <><div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><label htmlFor={`${id}r`} className="font-display text-[1.7rem] leading-none tabular-nums">{hm(at)}</label><p className="text-[15px] text-white/70">{t("night", { from: hm(night.sunset), to: hm(night.sunrise), day: fmt.dateTime(night.sunset, { day: "numeric", month: "long", timeZone: zone }) })}</p></div>
                <input id={`${id}r`} type="range" aria-label={t("time")} aria-valuetext={hm(at)} min={night.sunset.getTime()} max={night.sunrise.getTime()} step={60_000} value={at} onChange={(e) => { p.stop(); setAt(Number(e.target.value)); }} className="mt-4 h-11 w-full accent-[#D9B36A]" /><PlayBar p={p} className="mt-3">{(() => { const now = Date.now(); return now > night.sunset.getTime() && now < night.sunrise.getTime() ? <button type="button" onClick={() => { p.stop(); setAt(now); }} className="min-h-12 rounded-full border border-white/25 px-5 text-[15px] hover:border-[#E3C27E]">{t("nowB")}</button> : null; })()}</PlayBar></> : <p className="py-6 text-[16px] text-white/75">{t("busy")}</p>}
            </div>
          </div>
          {night && <>
            <h2 className={cn(H2, "mt-14")}>{night.seen.length ? t("seenT", { n: night.seen.length }) : t("noneT")}</h2>
            {night.seen.length ? <ol className={cn("mt-7 border-b", line)}>{night.seen.map((s) => (
              <li key={s.body} className={cn("grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-5 border-t py-6 md:grid-cols-[3.5rem_minmax(0,5fr)_minmax(0,6fr)] md:gap-x-10", line)}><PlanetDot body={s.body} className="h-14 w-14 text-[26px]" />
                <div className="min-w-0"><h3 className="font-display text-[1.9rem] leading-none">{tk(`planet.${s.body}`)}</h3><p className="mt-2 text-[16.5px] tabular-nums">{span(s)}</p><p className="mt-1 text-[16.5px] leading-relaxed text-gold">{t("best", { time: hm(s.best), dir: t(`dir.${dirOf(s.az)}`), high: high(s.alt) })}</p></div>
                <div className="col-start-2 mt-3 min-w-0 md:col-start-3 md:mt-0"><p className="text-[17px] leading-relaxed opacity-85">{t(`look.${s.body}`)}{s.body === "Moon" && ` ${t("moon", { n: Math.round(s.lit * 100) })}`}</p><button type="button" onClick={() => { setAt(s.best.getTime()); sky.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }} className="mt-2 min-h-11 text-[16px] underline underline-offset-[6px] hover:text-gold">{t("show")}</button></div></li>))}</ol> : <p className="mt-4 text-[17px]">{t("none")}</p>}
            {night.hidden.length > 0 && <div className="mt-8"><h3 className="font-display text-2xl">{t("hiddenT")}</h3><p className="mt-2 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("hidden", { list: fmt.list(night.hidden.map((b) => tk(`planet.${b}`))) })}</p></div>}
            <div className="mt-10 grid gap-x-14 gap-y-4 text-[16.5px] leading-relaxed opacity-80 md:grid-cols-2"><p>{t("fist")}</p><p>{t("clear")}</p></div>
          </>}
        </>}
      </section>
    </div>
  );
}
