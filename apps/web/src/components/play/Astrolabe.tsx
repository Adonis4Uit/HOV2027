"use client";
// 3D idea 63 (23/12): an astrolabe that works. Stereographic projection from the south pole, as in the brass ones: the plate has the horizon and the heights of
// the chosen city, the net above it carries the ecliptic, the bright stars and the seven planets, and turns with the hour.
import { useFormatter, useTranslations } from "next-intl";
import { PlayBar, usePlayer } from "@/components/ui/Player";
import { useEffect, useMemo, useState } from "react";

const CITY = { Warszawa: [52.23, 21.01], Kraków: [50.06, 19.94], Gdańsk: [54.35, 18.65], Wrocław: [51.11, 17.03], Milano: [45.46, 9.19], Roma: [41.9, 12.5], Napoli: [40.85, 14.27], London: [51.51, -0.13], Paris: [48.86, 2.35], "New York": [40.71, -74.01] } as const;
type City = keyof typeof CITY;
const STAR: [string, number, number][] = [["Sirius", 101.29, -16.72], ["Vega", 279.23, 38.78], ["Arcturus", 213.92, 19.18], ["Capella", 79.17, 46], ["Rigel", 78.63, -8.2], ["Betelgeuse", 88.79, 7.41], ["Aldebaran", 68.98, 16.51], ["Regulus", 152.09, 11.97], ["Spica", 201.3, -11.16], ["Altair", 297.7, 8.87], ["Deneb", 310.36, 45.28], ["Procyon", 114.83, 5.22], ["Pollux", 116.33, 28.03]];
const BODY = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const, GL = ["☉", "☽", "☿", "♀", "♂", "♃", "♄"], TINT = ["#FFC94D", "#EEF1FF", "#A8E0CF", "#FF9DBB", "#FF8468", "#D3B2FF", "#E6CE97"], SG = [..."♈♉♊♋♌♍♎♏♐♑♒♓"];
const D = Math.PI / 180, EPS = 23.436, OUT = 186, EQ = OUT / Math.tan(((90 + EPS) / 2) * D), rho = (polar: number) => EQ * Math.tan((polar / 2) * D);
// The same number on the server and in the browser.
const r2 = (n: number) => Math.round(n * 100) / 100;
const equ = (lon: number): [number, number] => [Math.atan2(Math.cos(EPS * D) * Math.sin(lon * D), Math.cos(lon * D)) / D, Math.asin(Math.sin(EPS * D) * Math.sin(lon * D)) / D];

export function Astrolabe() {
  const t = useTranslations("Astrolabe"), tb = useTranslations("Astrology.bodies"), fmt = useFormatter();
  const [city, setCity] = useState<City>("Warszawa"), [now, setNow] = useState<number | null>(null), [h, setH] = useState(0), [lon, setLon] = useState<number[] | null>(null);
  useEffect(() => { setNow(Date.now()); const id = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(id); }, []);
  const hours = usePlayer({ at: h, set: setH, min: -12, max: 12, secs: 30, step: 0.02 });
  const at = now === null ? null : now + h * 36e5, slot = at === null ? 0 : Math.floor(at / 18e5);
  useEffect(() => { if (!slot) return; let stop = false; void import("@hov/astro").then((A) => { if (!stop) setLon(BODY.map((b) => A.eclipticLongitude(b, new Date(slot * 18e5)))); }); return () => { stop = true; }; }, [slot]);
  const [lat, east] = CITY[city], lst = at === null ? 0 : (((280.46061837 + 360.98564736629 * (at / 864e5 - 10957.5) + east) % 360) + 360) % 360;
  // South above, east on the left: the net turns clockwise with the hours.
  const xy = (ra: number, dec: number): [number, number] => { const H = -ra * D, r = rho(90 - dec); return [r2(200 + Math.sin(H) * r), r2(200 - Math.cos(H) * r)]; };
  const high = (ra: number, dec: number) => Math.asin(Math.sin(lat * D) * Math.sin(dec * D) + Math.cos(lat * D) * Math.cos(dec * D) * Math.cos((lst - ra) * D)) / D;
  const plate = useMemo(() => { const z0 = 90 - lat; return [0, 10, 20, 30, 40, 50, 60, 70, 80].map((alt) => { const z = 90 - alt, a = rho(z0 - z), b = rho(z0 + z); return { alt, cy: r2(200 - (a + b) / 2), r: r2(Math.abs(b - a) / 2) }; }); }, [lat]);
  const ecl = useMemo(() => Array.from({ length: 73 }, (_, i) => { const [r, d] = equ(i * 5), p = xy(r, d); return `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`; }).join(""), []);
  const pl = (lon ?? []).map((l, i) => { const [r, d] = equ(l); return { i, p: xy(r, d), up: high(r, d) }; }), sun = pl[0]?.up ?? 0, seen = pl.filter((x) => x.i > 0 && x.up > 0).map((x) => tb(BODY[x.i]!)), stars = STAR.filter(([, r, d]) => high(r, d) > 8).map(([s]) => s);
  const upright = (x: number, y: number) => `rotate(${-lst} ${x} ${y})`;
  return (
    <div className="grid items-center gap-8 overflow-hidden rounded-[22px] bg-[radial-gradient(80%_80%_at_30%_30%,#27324f,#0A0D18)] p-5 text-[#F3EBD8] md:grid-cols-2 md:p-12">
      <svg viewBox="0 0 400 420" className="mx-auto block w-full max-w-[500px] drop-shadow-[0_26px_40px_rgba(0,0,0,.6)]" role="img" aria-label={t("title")}>
        <defs>
          <linearGradient id="al-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FBE9B8" /><stop offset=".35" stopColor="#C99B4E" /><stop offset=".55" stopColor="#EFD08B" /><stop offset="1" stopColor="#8A6126" /></linearGradient>
          <radialGradient id="al-d" cx=".4" cy=".3" r=".9"><stop offset="0" stopColor={sun > 0 ? "#6F94BE" : "#28365E"} /><stop offset="1" stopColor={sun > 0 ? "#34557F" : "#0D1430"} /></radialGradient>
          <clipPath id="al-c"><circle cx="200" cy="200" r={OUT} /></clipPath><mask id="al-n"><rect width="400" height="400" fill="#fff" /><circle cx="200" cy={plate[0]!.cy} r={plate[0]!.r} fill="#000" /></mask>
        </defs>
        <circle cx="200" cy="8" r="9" fill="none" stroke="url(#al-b)" strokeWidth="4" transform="translate(0 2)" />
        <circle cx="200" cy="210" r="199" fill="url(#al-b)" /><g transform="translate(0 10)">
          {Array.from({ length: 24 }, (_, i) => { const a = i * 15 * D, x = r2(200 + Math.sin(a) * 192.6), y = r2(200 - Math.cos(a) * 192.6); return <text key={i} x={x} y={y + 3.6} textAnchor="middle" fontSize="10.5" fontFamily="Georgia, serif" fill="#3a2508" transform={`rotate(${i * 15} ${x} ${y})`}>{(i + 12) % 24}</text>; })}
          <g clipPath="url(#al-c)">
            <rect width="400" height="400" fill="url(#al-d)" /><rect width="400" height="400" fill="#05070F" opacity=".62" mask="url(#al-n)" />
            {plate.map((c) => <circle key={c.alt} cx="200" cy={c.cy} r={c.r} fill="none" stroke="#E9C987" strokeWidth={c.alt ? 0.6 : 2} opacity={c.alt ? 0.42 : 0.95} />)}
            {[r2(rho(90 - EPS)), r2(EQ)].map((r) => <circle key={r} cx="200" cy="200" r={r} fill="none" stroke="#fff" strokeOpacity=".2" strokeDasharray="3 4" />)}
            <path d="M200 0V400M0 200H400" stroke="#E9C987" strokeOpacity=".25" />
            <g transform={`rotate(${lst} 200 200)`} style={{ transition: hours.on ? "none" : "transform .5s ease-out" }}>
              <path d={ecl} fill="none" stroke="url(#al-b)" strokeWidth="14" /><path d={ecl} fill="none" stroke="#2a1a06" strokeOpacity=".35" strokeWidth=".7" />
              {SG.map((g, i) => { const [a, b] = xy(...equ(i * 30 + 15)); return <text key={g} x={a} y={b + 4.6} textAnchor="middle" fontSize="13" fill="#3a2508" transform={upright(a, b)}>{g}{"\uFE0E"}</text>; })}
              {STAR.map(([s, r, d]) => { const [a, b] = xy(r, d), on = high(r, d) > 0; return <g key={s} opacity={on ? 1 : 0.3}><path d={`M${a} ${b - 6}l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z`} fill="#FFF6DC" /><text x={a} y={b + 16} textAnchor="middle" fontSize="10.5" fill="#FFF6DC" transform={upright(a, b)}>{s}</text></g>; })}
              {pl.map(({ i, p: [a, b], up }) => <g key={i} transform={upright(a, b)} opacity={up > 0 ? 1 : 0.5}><circle cx={a} cy={b} r="12" fill="#10162C" stroke={TINT[i]} strokeWidth="1.6" /><text x={a} y={b + 5.2} textAnchor="middle" fontSize="15" fill={TINT[i]}>{GL[i]}{"\uFE0E"}</text></g>)}
            </g>
          </g>
          <circle cx="200" cy="200" r={OUT} fill="none" stroke="#6d4a18" strokeWidth="1.4" /><circle cx="200" cy="200" r="6" fill="url(#al-b)" stroke="#5a3a12" />
        </g>
      </svg>
      <div>
        <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
        <label className="mt-5 block max-w-xs"><span className="block text-sm text-white/65">{t("city")}</span><select value={city} onChange={(e) => setCity(e.target.value as City)} className="h-12 w-full border-b border-white/40 bg-[#141B30] text-lg focus:outline-none">{(Object.keys(CITY) as City[]).map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
        <label className="mt-5 block max-w-md"><span className="flex justify-between text-[15px]"><span>{at === null ? " " : fmt.dateTime(new Date(at), { weekday: "long", hour: "2-digit", minute: "2-digit" })}</span>{h !== 0 && <button type="button" onClick={() => { hours.stop(); setH(0); }} className="text-[#E8C27A] underline underline-offset-4">{t("now")}</button>}</span><input type="range" min={-12} max={12} step={0.25} value={h} aria-label={t("hour")} onChange={(e) => { hours.stop(); setH(Number(e.target.value)); }} className="mt-2 h-8 w-full accent-[#E8C27A]" /></label>
        <PlayBar p={hours} className="mt-3" />
        {lon && <div className="mt-4 max-w-md space-y-2 text-[16px] leading-relaxed"><p>{seen.length ? t("up", { list: seen.join(", ") }) : t("none")}</p><p className="text-white/75">{sun > -6 ? t("day") : t("stars", { list: stars.slice(0, 5).join(", ") })}</p></div>}
      </div>
    </div>
  );
}
