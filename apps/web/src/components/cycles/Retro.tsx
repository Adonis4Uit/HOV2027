"use client";
import type { AnyBody } from "@hov/astro/cycles";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useState } from "react";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { signAt } from "@/lib/born";
import { useSiteUi } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { RETRO, type RetroKey } from "@/lib/retro";
import { mediaPic } from "@/lib/tile-pics";
import { houseOf, useChart } from "./chart";
import { H2, lineOf, Night, useBorn } from "./kit";

const BODY: Record<RetroKey, AnyBody> = { mercury: "Mercury", venus: "Venus", mars: "Mars" }, YEARS: Record<RetroKey, number> = { mercury: 1.15, venus: 3.4, mars: 4.6 }, GLOW: Record<RetroKey, string> = { mercury: "#263a4a", venus: "#4a1f38", mars: "#4d1f17" };
type Run = { from: Date; to: Date; a: number; b: number };
const wrap = (x: number) => ((x % 360) + 360) % 360;

/** H16 (switch «retroPages»): one page for each planet that goes backwards: the dates, what it stirs in one chart, what to do and what to leave. */
export function Retro({ planet, signsIn, app }: { planet: RetroKey; signsIn: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("RetroPage"), tk = useTranslations("Skies"), fmt = useFormatter(), b = useBorn(), c = useChart(b.born), line = lineOf(app), src = mediaPic(useSiteUi().media, "tile.retro"), [runs, setRuns] = useState<Run[]>([]), [k, setK] = useState(0), [kept, setKept] = useState<RetroKey | null>(null);
  useEffect(() => {
    let off = false;
    void Promise.all([import("@hov/astro/skies"), import("@hov/astro/cycles")]).then(([{ backwards }, { longitudeOf }]) => {
      if (off) return;
      const now = Date.now(), all = backwards(BODY[planet], new Date(now - 420 * 864e5), new Date(now + YEARS[planet] * 365 * 864e5 + 60 * 864e5)).slice(0, 6).map((x) => ({ ...x, a: longitudeOf(BODY[planet], x.from), b: longitudeOf(BODY[planet], x.to) }));
      const list = all.filter((x) => x.to.getTime() - x.from.getTime() > 15 * 864e5), cur = Math.max(0, list.findIndex((x) => x.to.getTime() > now));
      setRuns(list.slice(Math.max(0, cur - 1), cur + 4)); setK(cur > 0 ? 1 : 0); setKept(planet);
    });
    return () => { off = true; };
  }, [planet]);
  const list = kept === planet ? runs : [], r = list[k], now = Date.now(), live = !!r && r.from.getTime() <= now && r.to.getTime() > now, past = !!r && r.to.getTime() <= now, d = (x: Date) => fmt.dateTime(x, { day: "numeric", month: "long", year: "numeric" });
  const span = (x: Run) => { const p = signAt(wrap(x.a)), q = signAt(wrap(x.b)); return p === q ? t("in", { sign: signsIn[p] }) : t("fromTo", { a: signsIn[p], b: signsIn[q] }); };
  const inside = (lon: number, x: Run) => { const w = wrap(x.a - x.b), p = wrap(lon - x.b); return p <= w + 1 || p >= 359; };
  const h = c && r ? houseOf(c.first, wrap(r.b + wrap(r.a - r.b) / 2)) : 1;
  const hit = c && r ? (["Sun", "Moon", "Mercury", "Venus", "Mars", "Asc"] as const).filter((p) => { const lon = p === "Asc" ? c.asc : c.lon[p]; return lon != null && inside(lon, r); }) : [];
  return (
    <div className="space-y-16 md:space-y-24">
      <nav aria-label={t("tabs")} className="flex flex-wrap gap-2.5">{RETRO.map((p) => <Link key={p} href={`${app ? "/hovapp" : "/astrology"}/retrograde/${p}`} aria-current={p === planet ? "page" : undefined} scroll={false} className={cn("inline-flex min-h-12 items-center rounded-full border px-6 text-[17px]", p === planet ? "border-gold bg-gold/15" : cn(line, "hover:border-gold/60"))}>{t(`name.${p}`)}</Link>)}</nav>
      <div className="relative overflow-hidden rounded-[26px] text-[#F3E9DD]" style={{ background: `radial-gradient(120% 90% at 85% 0%, ${GLOW[planet]} 0%, #160d14 62%)` }}>
        {src && <div aria-hidden className="hov-open-pic relative aspect-[5/4] w-full sm:aspect-[2/1] lg:absolute lg:top-0 lg:right-0 lg:aspect-auto lg:h-full lg:w-[44%]"><Image src={src} alt="" fill priority sizes="(min-width: 1024px) 44vw, 100vw" className="object-cover" /></div>}
        <div className="relative -mt-10 p-6 pt-0 sm:-mt-16 sm:p-10 sm:pt-0 lg:mt-0 lg:min-h-[540px] lg:p-14"><div className="lg:max-w-[56%]"><h1 className="max-w-4xl font-display text-[clamp(2.6rem,8vw,5rem)] leading-[0.95] text-balance">{t(`p.${planet}.t`)}</h1>
        <p className="mt-5 max-w-2xl text-[18px] leading-relaxed text-white/80">{t(`p.${planet}.x`)}</p>
        {r ? <div className="mt-9 max-w-2xl border-t border-white/15 pt-7"><p className="text-[16.5px] text-[#E8CB8F]">{t(live ? "now" : past ? "was" : "next")}</p><p className="mt-1.5 font-display text-[clamp(1.7rem,4.6vw,2.7rem)] leading-tight">{t("dates", { a: d(r.from), b: d(r.to) })}</p><p className="mt-2 text-[17px] text-white/75">{span(r)}</p>
          {live && <div className="mt-6"><span role="img" aria-label={t("done", { n: Math.round(((now - r.from.getTime()) / (r.to.getTime() - r.from.getTime())) * 100) })} className="block h-1.5 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-[#C9A46A]" style={{ width: `${((now - r.from.getTime()) / (r.to.getTime() - r.from.getTime())) * 100}%` }} /></span></div>}</div> : <div className="mt-9 min-h-40" aria-busy="true" />}</div></div>
      </div>
      <section className="grid gap-x-14 gap-y-12 md:grid-cols-3">{(["do", "no", "wear"] as const).map((x) => <div key={x} className={cn("border-t pt-7", line)}><h2 className="font-display text-[1.9rem] leading-tight">{t(`h.${x}`)}</h2><p className="mt-3 text-[17.5px] leading-relaxed">{t(`p.${planet}.${x}`)}</p></div>)}</section>
      {c && r ? <section className={cn("border-t pt-9", line)}><h2 className={H2}>{t("youT")}</h2>
        <p className="mt-6 max-w-3xl font-display text-[clamp(1.5rem,3.8vw,2.2rem)] leading-snug text-balance">{t("houseL", { house: tk(`house.${h as 1}`) })}</p><p className="mt-4 max-w-2xl text-[18px] leading-relaxed">{t(`p.${planet}.h.${h as 1}`)}</p>
        {hit.length > 0 ? <ul className="mt-8 grid gap-x-12 md:grid-cols-2">{hit.map((p) => <li key={p} className={cn("border-t py-5 text-[17px] leading-relaxed", line)}><strong className="font-display text-[1.35rem] font-normal">{t(`pt.${p}.n`)}</strong><br />{t(`pt.${p}.x`)}</li>)}</ul> : <p className="mt-6 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("noHit")}</p>}
        {c.asc == null && <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed opacity-70">{t("rough")}</p>}<button type="button" onClick={() => b.setEdit(!b.edit)} className="mt-4 min-h-12 text-[16px] underline underline-offset-[6px]">{t("change")}</button>{b.edit && <Night b={b} title={t("youT")} lead={t("youLead")} button={t("go")} />}</section>
        : b.ready && !b.born && <Night b={b} pic="tile.planets" title={t("youT")} lead={t("youLead")} button={t("go")} glow={GLOW[planet]} />}
      {list.length > 1 && <section><h2 className={H2}>{t("allT")}</h2><ul className="mt-7">{list.map((x, i) => <li key={i} className={cn("border-t", line)}><button type="button" aria-pressed={i === k} onClick={() => { setK(i); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="grid w-full gap-x-8 gap-y-1 py-5 text-left sm:grid-cols-[minmax(0,5fr)_minmax(0,5fr)_auto] sm:items-center"><span className="font-display text-[1.35rem] leading-tight">{t("dates", { a: d(x.from), b: d(x.to) })}</span><span className="text-[16.5px] opacity-80">{span(x)}</span><span className={cn("flex items-center gap-2 text-[15.5px]", i === k ? "text-gold" : "opacity-60")}><SignGlyph sign={SIGNS[Math.floor(wrap(x.b) / 30)]!} variant="line" className="h-5 w-5" />{t(i === k ? "open" : "see")}</span></button></li>)}</ul></section>}
      <section className={cn("grid gap-x-14 gap-y-5 border-t pt-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]", line)}><h2 className={H2}>{t("whatT")}</h2><p className="text-[17.5px] leading-relaxed">{t("what")}</p></section>
    </div>
  );
}
