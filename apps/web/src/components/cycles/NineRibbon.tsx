"use client";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { personalCycles } from "@/lib/numerology";
import { H2, lineOf, Night, useBorn } from "./kit";

const HUE = ["#B4442F", "#C98A3C", "#E3BE74", "#6F8F5C", "#3F7F8A", "#C57B93", "#5B5C9C", "#7A2A45", "#D9D2C3"];
const W = 92;

/** H22 (switch «nineRibbon»): the personal cycle of nine years as a ribbon, from the birth to ninety: what a year asks, and what it brought back then. */
export function NineRibbon({ app }: { app?: boolean }) {
  const t = useTranslations("NineRibbon"), fmt = useFormatter(), b = useBorn(), date = b.born?.date ?? "", line = lineOf(app), [now, setNow] = useState(0), [pick, setPick] = useState(0), box = useRef<HTMLDivElement>(null);
  useEffect(() => setNow(new Date().getFullYear()), []);
  const born = Number(date.slice(0, 4)), years = useMemo(() => (date && now ? Array.from({ length: Math.max(91, now - born + 10) }, (_, i) => { const y = born + i; return { y, age: i, n: personalCycles(date, new Date(y, 6, 1)).year }; }) : []), [date, now, born]);
  const y = pick || now, cur = years.find((x) => x.y === y), begin = cur ? cur.y - (cur.n - 1) : 0, tense = cur ? (cur.y < now ? "past" : cur.y > now ? "next" : "now") : "now";
  const centre = (year: number, smooth?: boolean) => { const el = box.current; if (el) el.scrollTo({ left: (year - born) * W - el.clientWidth / 2 + W / 2, behavior: smooth ? "smooth" : "auto" }); };
  useEffect(() => { if (years.length) { setPick(0); requestAnimationFrame(() => centre(now)); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [years]);
  const go = (year: number) => { if (year < born || year > born + years.length - 1) return; setPick(year); centre(year, true); };
  return (
    <div className="space-y-16 md:space-y-24">
      <Night pic="tile.ribbon" b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#40233a">
        {cur && <><p className="mt-4 text-[17px] text-white/75">{t(tense === "past" ? "then" : tense === "next" ? "willBe" : "youAre", { y: cur.y, n: cur.n, age: cur.age })}</p><p className="mt-2 max-w-3xl font-display text-[clamp(2.2rem,6.6vw,4.2rem)] leading-[1] text-balance">{t(`y.${cur.n as 1}.t`)}</p><p className="mt-5 max-w-2xl text-[18px] leading-relaxed text-white/85">{t(`y.${cur.n as 1}.x`)}</p></>}
      </Night>
      {cur && <>
        <section aria-label={t("ribbon")} className={cn("-mx-5 md:mx-0", app && "-mx-4")}>
          <div className="mb-4 flex items-center justify-between gap-4 px-5 md:px-0"><p className="text-[16px] opacity-80">{t("cycle", { a: begin, b: begin + 8 })}</p><div className="flex gap-2">{([[-1, "prev"], [1, "next1"]] as const).map(([d, k]) => <button key={k} type="button" onClick={() => go(y + d)} disabled={y + d < born || y + d > born + years.length - 1} aria-label={t(k)} className={cn("grid h-12 w-12 place-items-center rounded-full border text-[20px] disabled:opacity-30", line)}>{d < 0 ? "‹" : "›"}</button>)}</div></div>
          <div ref={box} tabIndex={0} role="group" className="hov-scroll-x overflow-x-auto overscroll-x-contain pb-4 outline-offset-4">
            <ol className="flex" style={{ width: years.length * W }}>{years.map((x) => { const on = x.y === y; return <li key={x.y} style={{ width: W }} className="shrink-0"><button type="button" aria-pressed={on} onClick={() => go(x.y)} aria-label={t("yearL", { y: x.y, n: x.n, age: x.age })} className="group block w-full text-center"><span className={cn("block py-2 text-[15.5px] tabular-nums", on ? "font-medium" : "opacity-65")}>{x.y}</span><span className={cn("relative block h-24 transition-[height] duration-300", x.n === 1 && "rounded-l-2xl", x.n === 9 && "rounded-r-2xl")} style={{ background: HUE[x.n - 1], opacity: on ? 1 : x.y > now ? 0.5 : 0.78 }}><span className={cn("absolute inset-0 grid place-items-center font-display text-[2.1rem]", x.n === 9 || x.n === 3 ? "text-[#1d1420]" : "text-white", on && "scale-125")}>{x.n}</span>{on && <span aria-hidden className="absolute inset-x-0 -bottom-2 mx-auto h-1 w-10 rounded-full bg-gold" />}</span><span className={cn("block pt-4 text-[14.5px]", x.y === now ? "text-gold" : "opacity-60")}>{x.y === now ? t("today") : t("age", { n: x.age })}</span></button></li>; })}</ol>
          </div>
        </section>
        <section className="grid gap-x-14 gap-y-10 md:grid-cols-3">{(["d", "e", "w"] as const).map((k) => <div key={k} className={cn("border-t pt-7", line)}><h2 className="font-display text-[1.8rem] leading-tight">{t(`h.${k}`)}</h2><p className="mt-3 text-[17.5px] leading-relaxed">{t(`y.${cur.n as 1}.${k}`)}</p></div>)}</section>
        <section className={cn("grid gap-x-14 gap-y-6 border-t pt-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]", line)}><h2 className={H2}>{t("backT")}</h2><div><p className="max-w-2xl text-[18.5px] leading-relaxed">{t(`y.${cur.n as 1}.q`)}</p><p className="mt-6 flex flex-wrap gap-2.5">{years.filter((x) => x.n === cur.n && x.y <= now && x.y !== cur.y).slice(-6).map((x) => <button key={x.y} type="button" onClick={() => go(x.y)} className={cn("min-h-12 rounded-full border px-5 text-[16.5px] hover:border-gold", line)}>{x.y} · {t("age", { n: x.age })}</button>)}</p><p className="mt-5 max-w-2xl text-[16px] leading-relaxed opacity-75">{t("backX")}</p></div></section>
        <section className={cn("grid gap-x-14 gap-y-5 border-t pt-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]", line)}><h2 className={H2}>{t("howT")}</h2><p className="text-[17.5px] leading-relaxed">{t("how", { d: fmt.dateTime(new Date(`${date}T12:00:00Z`), { day: "numeric", month: "long" }), y: cur.y, n: cur.n })}</p></section>
      </>}
    </div>
  );
}
