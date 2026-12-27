"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { DIGNITY, type Seat, seatOf } from "@/lib/dignity";
import type { Ruler } from "@/lib/planets-rules";
import { useChart } from "./chart";
import { PlanetDot } from "./HousesRing";
import { H2, lineOf, Night, useBorn } from "./kit";

const SEVEN: Ruler[] = ["Venus", "Moon", "Sun", "Mercury", "Mars", "Jupiter", "Saturn"], ORDER: Seat[] = ["home", "honour", "guest", "abroad", "tired"], TONE: Record<Seat, string> = { home: "#E8C27A", honour: "#F0D59B", guest: "#BFB6C4", abroad: "#C98A6B", tired: "#8E86A8" };
/** The five places a planet can sit in, as steps of a staircase. */
function Steps({ rows, label, name }: { rows: { b: Ruler; seat: Seat }[]; label: string; name: (s: Seat) => string }) {
  return <div role="group" aria-label={label} className="mx-auto grid w-full max-w-[440px] grid-cols-5 items-end gap-2">{(["tired", "abroad", "guest", "home", "honour"] as Seat[]).map((s, i) => <div key={s} className="flex flex-col items-center gap-2"><div className="flex flex-col items-center gap-1.5">{rows.filter((r) => r.seat === s).map((r) => <PlanetDot key={r.b} body={r.b} className="h-9 w-9 text-[18px]" />)}</div><span className="block w-full rounded-t-lg" style={{ height: 34 + i * 26, background: `linear-gradient(${TONE[s]}, color-mix(in srgb, ${TONE[s]} 18%, transparent))` }} /><span className="min-h-[2.5em] text-center text-[14px] leading-tight text-white/80">{name(s)}</span></div>)}</div>;
}
/** G29: where the planets of the birth are at ease, where they struggle and what helps them (switch «homeAway»). */
export function HomeAway({ signsIn, signs, app }: { signsIn: Record<Sign, string>; signs: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("HomeAway"), tk = useTranslations("Skies"), b = useBorn(), c = useChart(b.born), line = lineOf(app), rows = c ? SEVEN.map((x) => { const sign = SIGNS[Math.floor(c.lon[x] / 30) % 12]!; return { b: x, sign, seat: seatOf(x, sign) }; }).sort((x, y) => ORDER.indexOf(x.seat) - ORDER.indexOf(y.seat)) : [], easy = rows.filter((r) => r.seat === "home" || r.seat === "honour").length, hard = rows.filter((r) => r.seat === "abroad" || r.seat === "tired").length;
  const list = (l: Sign[]) => l.map((s) => signs[s]).join(", ");
  return (
    <div className="space-y-16 md:space-y-24">
      <Night pic="homeaway" b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#2c2440" art={rows.length ? <Steps rows={rows} label={t("stairs")} name={(s) => t(`seat.${s}.n`)} /> : undefined}>
        {!!rows.length && <><p className="mt-4 max-w-2xl font-display text-[clamp(2.1rem,6.4vw,3.9rem)] leading-[1.02] text-balance">{t(easy > hard ? "easy" : hard > easy ? "hard" : "even")}</p><p className="mt-5 max-w-xl text-[18px] leading-relaxed text-white/85">{t(easy > hard ? "easyX" : hard > easy ? "hardX" : "evenX")}</p></>}
      </Night>
      {!!rows.length && <section><h2 className={H2}>{t("mine")}</h2><div className="mt-7">{ORDER.filter((k) => rows.some((r) => r.seat === k)).map((k) => <div key={k} className={cn("grid gap-x-12 gap-y-6 border-t py-9 md:grid-cols-[17rem_minmax(0,1fr)]", line)}><div><p className="font-display text-[1.6rem] flex items-center gap-3 leading-tight"><span aria-hidden className="h-3 w-3 shrink-0 rounded-full" style={{ background: TONE[k] }} /><span className="block first-letter:uppercase">{t(`seat.${k}.n`)}</span></p><p className="mt-2 text-[16.5px] leading-relaxed opacity-80">{t(`seat.${k}.x`)}</p></div>
        <ul className="space-y-8">{rows.filter((r) => r.seat === k).map((r) => <li key={r.b} className="flex items-start gap-4 sm:gap-5"><PlanetDot body={r.b} className="h-13 w-13 text-[26px]" /><div className="min-w-0 text-[17.5px] leading-relaxed"><h3 className="font-display text-[1.5rem] leading-tight">{t("inSign", { planet: tk(`planet.${r.b}`), sign: signsIn[r.sign] })}</h3><p className="mt-1.5">{t(`about.${r.b}`)}{k !== "home" && k !== "honour" && <> {t(`help.${r.b}`)}</>}</p></div></li>)}</ul></div>)}</div></section>}
      <section><h2 className={H2}>{t("allT")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("allX")}</p>
        <div className="mt-7 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-[16.5px]"><thead><tr>{[t("planet"), t("seat.home.n"), t("seat.honour.n"), t("seat.abroad.n"), t("seat.tired.n")].map((x) => <th key={x} className="py-3 pr-5 align-bottom text-[15.5px] font-normal text-gold">{x}</th>)}</tr></thead><tbody>{SEVEN.map((x) => <tr key={x} className={cn("border-t", line)}><th className="py-4 pr-5 font-display text-[1.25rem] font-normal">{tk(`planet.${x}`)}</th><td className="py-4 pr-5">{list(DIGNITY[x].home)}</td><td className="py-4 pr-5">{list([DIGNITY[x].honour])}</td><td className="py-4 pr-5">{list(DIGNITY[x].abroad)}</td><td className="py-4 pr-5">{list([DIGNITY[x].tired])}</td></tr>)}</tbody></table></div></section>
    </div>
  );
}
