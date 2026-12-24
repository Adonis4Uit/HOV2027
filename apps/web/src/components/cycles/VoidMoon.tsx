"use client";
import type { VoidMoon as V } from "@hov/astro/cycles";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { H2, lineOf } from "./kit";

const ZONE = "Europe/Warsaw";
/** Idea 19: the hours when the Moon is «void». `list` = the next two weeks too; without it one compact block. */
export function VoidMoon({ signsIn, app, list = true, className }: { signsIn: Record<Sign, string>; app?: boolean; list?: boolean; className?: string }) {
  const t = useTranslations("VoidMoon"), fmt = useFormatter(), on = useFeature("voidMoon"), [d, setD] = useState<{ rows: V[]; now: number } | null>(null), line = lineOf(app);
  useEffect(() => {
    if (!on) return;
    let off = false;
    const run = () => void import("@hov/astro/cycles").then(({ voidMoons }) => { if (off) return; const now = Date.now(); setD({ rows: voidMoons(new Date(now - 2 * 86_400_000), list ? 16 : 6).filter((v) => v.to.getTime() > now), now }); });
    run(); const id = window.setInterval(() => setD((x) => (x ? { rows: x.rows.filter((v) => v.to.getTime() > Date.now()), now: Date.now() } : x)), 60_000);
    return () => { off = true; window.clearInterval(id); };
  }, [on, list]);
  if (!on) return null;
  const first = d?.rows[0], now = !!first && !!d && first.from.getTime() <= d.now, day = (x: Date) => fmt.dateTime(x, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: ZONE }), hour = (x: Date) => fmt.dateTime(x, { hour: "2-digit", minute: "2-digit", timeZone: ZONE });
  const same = (a: Date, b: Date) => fmt.dateTime(a, { day: "numeric", month: "numeric", timeZone: ZONE }) === fmt.dateTime(b, { day: "numeric", month: "numeric", timeZone: ZONE });
  const span = (v: V) => t("span", { from: day(v.from), to: same(v.from, v.to) ? hour(v.to) : day(v.to) }), long = (v: V) => { const h = (v.to.getTime() - v.from.getTime()) / 3_600_000; return h < 1 ? t("short") : t("for", { n: Math.round(h) }); }, into = (v: V) => t("into", { sign: signsIn[SIGNS[v.into]!] });
  return (
    <section id="void-moon" className={cn("scroll-mt-32", className)}>
      <h2 className={H2}>{t("title")}</h2>
      <p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p>
      <div className={cn("mt-7 rounded-[22px] border p-6 sm:p-8", now ? "border-gold bg-gold/10" : line)} aria-live="polite">
        <p className="min-h-[2.4em] font-display text-[clamp(1.5rem,4.4vw,2.2rem)] leading-tight">{!first ? " " : now ? t("now", { time: same(new Date(d!.now), first.to) ? hour(first.to) : day(first.to) }) : t("next", { time: span(first) })}</p>
        {first && <p className="mt-2 text-[16.5px] opacity-80">{long(first)}. {into(first)}.</p>}
        <dl className="mt-6 grid gap-x-12 gap-y-4 text-[16.5px] leading-relaxed md:grid-cols-2"><div><dt className="text-gold">{t("yesT")}</dt><dd className="mt-1">{t("yes")}</dd></div><div><dt className="text-gold">{t("noT")}</dt><dd className="mt-1">{t("no")}</dd></div></dl>
      </div>
      {list && d && <><h3 className="mt-10 font-display text-2xl">{t("list")}</h3><ol className={cn("mt-4 border-b", line)}>{d.rows.map((v) => <li key={v.from.getTime()} className={cn("grid gap-x-8 gap-y-1 border-t py-4 text-[16.5px] md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]", line)}><span className="first-letter:uppercase">{span(v)}</span><span className="opacity-75">{long(v)}. {into(v)}.</span></li>)}</ol><p className="mt-3 text-[15px] opacity-65">{t("zone")}</p></>}
    </section>
  );
}
