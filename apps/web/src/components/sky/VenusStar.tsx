"use client";
// 3D idea 25 (approved 22/12): Venus as evening or morning star. The horizon of the visitor's town at dusk or at dawn, with
// Venus where she really stands that day; the slider walks through the next twelve months.
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { PlayBar, usePlayer } from "@/components/ui/Player";
import { useEffect, useId, useMemo, useState } from "react";
import { ATLAS_CITIES } from "@/lib/atlas-cities";
import { cityName } from "@/lib/city-names";
import { sunTimes } from "@/lib/planetary-hours";
import { dayAt, STEP, venusStar, type VenusStarDay } from "@/lib/venus-star";

const W = 720, H = 440, GROUND = 368, K = 7.2;
const ROOFS = "M0 440V372h34v-20h26v14h30v-34l18-16 18 16v26h40v-10h22v-30h10v-18h8v18h10v40h44v-16h30v-14l14-10 14 10v24h48v-8h26v-26h36v30h34v-12h22v-40l6-20 6 20v46h40v-18l20-14 20 14v14h42v-22h28v26h34v-10h30v14h26H720V440H0Z";

export function VenusStar({ year, from }: { year: VenusStarDay[]; from: string }) {
  const t = useTranslations("VenusStar");
  const fmt = useFormatter();
  const locale = useLocale();
  const id = useId();
  const [city, setCity] = useState(0);
  const [mine, setMine] = useState<{ lat: number; lon: number } | null>(null);
  const [day, setDay] = useState(0);
  // The first town of the visitor's time zone (Europe/Rome → Rome); Warsaw when there is none.
  useEffect(() => {
    const z = Intl.DateTimeFormat().resolvedOptions().timeZone?.split("/").pop()?.replace(/_/g, " ");
    const i = ATLAS_CITIES.findIndex(([n]) => n === z);
    if (i > 0) setCity(i);
  }, []);
  const [name, , la, lo] = ATLAS_CITIES[city]!;
  const lat = mine?.lat ?? la, lon = mine?.lon ?? lo;
  const max = (year.length - 1) * STEP;
  const p = usePlayer({ at: day, set: setDay, min: 0, max, secs: 32, step: 1 });
  const v = useMemo(() => venusStar(lat, dayAt(year, day)), [lat, year, day]);
  // The months in which she can be seen, one after the other.
  const seasons = useMemo(() => {
    const out: { a: number; b: number; side: "evening" | "morning" | "none" }[] = [];
    for (let d = 0; d <= max; d += STEP) { const x = venusStar(lat, dayAt(year, d)), side = x?.seen ? x.side : "none", l = out[out.length - 1]; if (l && l.side === side) l.b = d; else out.push({ a: d, b: d, side }); }
    return out;
  }, [lat, year, max]);
  const date = new Date(Date.parse(from) + day * 864e5);
  const ev = v?.side !== "morning";
  const st = sunTimes(date, lat, lon);
  const hm = (d: Date) => fmt.dateTime(d, { hour: "2-digit", minute: "2-digit" });
  // The day with its year when it is not this year's; the end of the last season is not known yet, so it stays open.
  const dm = (n: number) => { const d = new Date(Date.parse(from) + n * 864e5); return fmt.dateTime(d, { day: "numeric", month: "long", ...(d.getFullYear() !== new Date(from).getFullYear() ? { year: "numeric" as const } : {}) }); };
  // The view looks at the point between the Sun and Venus.
  const wrap = (x: number) => ((x + 540) % 360) - 180;
  const mid = v ? v.sun.az + wrap(v.v.az - v.sun.az) / 2 : 270;
  // Closer when the two are near, wider when they are far apart, so both always fit.
  const k = v ? Math.min(K, 390 / Math.max(1, Math.abs(wrap(v.v.az - v.sun.az))), 300 / Math.max(1, v.v.alt)) : K;
  const X = (az: number) => W / 2 + wrap(az - mid) * k, Y = (alt: number) => GROUND - 14 - alt * k;
  const side = v ? ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(mid / 45) % 8]! : "W";
  const when = v && st ? (ev ? { sun: st.set, venus: new Date(st.set.getTime() + v.minutes * 6e4) } : { sun: st.rise, venus: new Date(st.rise.getTime() - v.minutes * 6e4) }) : null;
  const colour = { evening: "#E3C27E", morning: "#E59AB4", none: "rgba(255,255,255,.14)" };
  return (
    <div className="overflow-hidden rounded-[28px] bg-[#0C0B14] text-[#EDE6DA] lg:grid lg:grid-cols-[1.35fr_1fr]">
      <div className="relative aspect-[5/4] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[460px]">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" role="img" aria-label={v?.seen ? t(ev ? "evening" : "morning") : t("hidden")} className="absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">{(ev ? [["0", "#0E1436"], [".45", "#3A2E63"], [".72", "#A5506A"], [".86", "#EE9A62"]] : [["0", "#10183C"], [".45", "#3C4B82"], [".72", "#B98AA0"], [".86", "#F7CFA0"]]).map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>
            <radialGradient id={`${id}g`}><stop offset="0" stopColor="#FFE3A8" stopOpacity=".95" /><stop offset="1" stopColor="#FFB45E" stopOpacity="0" /></radialGradient>
            <radialGradient id={`${id}v`}><stop offset="0" stopColor="#fff" /><stop offset=".18" stopColor="#FFF6DC" stopOpacity=".9" /><stop offset="1" stopColor="#FFE9B0" stopOpacity="0" /></radialGradient>
          </defs>
          <rect width={W} height={H} fill={`url(#${id}s)`} />
          {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 137.5) % W} cy={(i * 61.3) % 210} r={0.6 + (i % 3) * 0.4} fill="#fff" opacity={0.5 - ((i * 61.3) % 210) / 480} />)}
          {v && <ellipse cx={X(v.sun.az).toFixed(1)} cy={GROUND} rx="250" ry="120" fill={`url(#${id}g)`} />}
          {v && v.v.alt > -1 && (
            <g opacity={v.seen ? 1 : 0.35}>
              <polyline points={v.path.filter((p) => p.alt > -3).map((p) => `${X(p.az).toFixed(1)},${Y(p.alt).toFixed(1)}`).join(" ")} fill="none" stroke="#FFF3D2" strokeOpacity=".55" strokeWidth="1.5" strokeDasharray="2 7" strokeLinecap="round" />
              <circle cx={X(v.v.az)} cy={Y(v.v.alt)} r="34" fill={`url(#${id}v)`} />
              <path d={`M${X(v.v.az)} ${Y(v.v.alt) - 24}l2 22 22 2-22 2-2 22-2-22-22-2 22-2Z`} fill="#fff" opacity=".9" />
            </g>
          )}
          <path d={ROOFS} fill="#0B0810" />
          {[62, 118, 246, 372, 470, 588, 664].map((x, i) => <rect key={x} x={x} y={392 + (i % 3) * 12} width="5" height="8" fill="#FFCE7A" opacity=".75" />)}
        </svg>
        <span className="absolute top-4 left-4 rounded-full bg-black/45 px-3 py-1.5 text-[13px] backdrop-blur">{t("look", { side: t(`dir.${side}` as "dir.W") })}</span>
      </div>
      <div className="p-6 md:p-9">
        <h2 className="font-display text-[clamp(1.9rem,3.6vw,3rem)] leading-[1]">{t("title")}</h2>
        <p className="mt-3 text-[14px] leading-relaxed text-white/70">{t("lead")}</p>
        <p aria-live="polite" className="mt-5 font-display text-2xl leading-snug text-[#F1D9A3]">{v?.seen ? t(ev ? "evening" : "morning") : t("hidden")}</p>
        <p className="mt-2 min-h-[4.5em] text-[15px] leading-relaxed text-white/85">{v?.seen && when ? t(ev ? "eveningText" : "morningText", { sun: hm(when.sun), venus: hm(when.venus), h: Math.floor(v.minutes / 60), m: v.minutes % 60 }) : t("hiddenText")}</p>
        <label className="mt-4 block text-[14px]" htmlFor={`${id}d`}>{fmt.dateTime(date, { day: "numeric", month: "long", year: "numeric" })}</label>
        <input id={`${id}d`} type="range" min={0} max={max} value={day} onChange={(e) => { p.stop(); setDay(Number(e.target.value)); }} aria-label={t("slider")} className="h-9 w-full accent-[#C6A15B]" />
        <PlayBar p={p} className="mt-1 mb-4" />
        <div aria-hidden className="flex h-2 gap-px overflow-hidden rounded-full">{seasons.map((s) => <span key={s.a} style={{ flexGrow: s.b - s.a + STEP, background: colour[s.side] }} />)}</div>
        <ul className="mt-3 space-y-1 text-[13px] text-white/70">{seasons.filter((s) => s.side !== "none" && s.b > s.a).map((s) => <li key={s.a} className="flex items-center gap-2"><i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colour[s.side] }} />{t(s.side === "evening" ? "eveningFrom" : "morningFrom", { a: dm(s.a), b: s === seasons.at(-1) ? "…" : dm(s.b) })}</li>)}</ul>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <select aria-label={t("town")} value={mine ? "mine" : city} onChange={(e) => { setMine(null); setCity(Number(e.target.value)); }} className="min-h-11 min-w-0 flex-[1_1_100%] sm:flex-1 rounded-full border border-white/25 bg-[#17151F] px-4 text-[14px]">
            {mine && <option value="mine">{t("here")}</option>}
            {ATLAS_CITIES.map(([n, c], i) => <option key={`${n}${c}`} value={i}>{cityName(n, locale)}, {c}</option>)}
          </select>
          <button type="button" onClick={() => navigator.geolocation?.getCurrentPosition((p) => setMine({ lat: p.coords.latitude, lon: p.coords.longitude }), () => {}, { maximumAge: 3_600_000 })} className="min-h-11 rounded-full border border-white/25 px-4 text-[14px] hover:border-[#C9A46A]">{t("useMine")}</button>
        </div>
        <p className="mt-3 text-[12px] text-white/50">{t("note", { town: mine ? t("here") : cityName(name, locale) })}</p>
      </div>
    </div>
  );
}
