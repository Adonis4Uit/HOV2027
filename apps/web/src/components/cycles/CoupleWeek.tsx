"use client";
import { type Sign, SIGNS } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { MoonDisc } from "./kit";
import { useFeature } from "@/components/ui/SiteUi";
import { signAt } from "@/lib/born";
import { cn } from "@/lib/cn";

type K = "both" | "a" | "b" | "tense" | "desire" | "calm";
type Day = { at: Date; moon: Sign; angle: number; k: K };
/** How the Moon of the evening meets the two Venuses: signs apart 0 = beside, 2 and 4 = kind, 3 and 6 = sharp. */
const kindOf = (moon: Sign, a: Sign, b: Sign): K => {
  const d = (x: Sign) => { const n = Math.abs(SIGNS.indexOf(moon) - SIGNS.indexOf(x)) % 12; return Math.min(n, 12 - n); }, p = d(a), q = d(b), soft = (n: number) => n === 0 || n === 2 || n === 4, hard = (n: number) => n === 3 || n === 6;
  if (soft(p) && soft(q)) return p === 0 || q === 0 ? "desire" : "both";
  if (p === 0 || q === 0) return "desire";
  if (soft(p)) return "a"; if (soft(q)) return "b";
  return hard(p) || hard(q) ? "tense" : "calm";
};
const RANK: K[] = ["both", "desire", "a", "b", "calm", "tense"];
const COL: Record<K, string> = { both: "#D9B36A", desire: "#D9587A", a: "#C98B6B", b: "#8F8BC9", calm: "#8AA79A", tense: "#8b7d86" };

/** Idea 21: seven evenings for two people. */
export function CoupleWeek({ a, b, signsIn }: { a: { name: string; venus: Sign }; b: { name: string; venus: Sign }; signsIn: Record<Sign, string> }) {
  const t = useTranslations("CoupleWeek"), fmt = useFormatter(), on = useFeature("coupleWeek"), [days, setDays] = useState<Day[]>([]), [pick, setPick] = useState(0);
  useEffect(() => {
    if (!on) return; let off = false;
    void import("@hov/astro").then(({ eclipticLongitude, moonPhase }) => {
      if (off) return; const base = new Date(); base.setHours(20, 0, 0, 0);
      const list = Array.from({ length: 7 }, (_, i): Day => { const at = new Date(base); at.setDate(at.getDate() + i); const moon = signAt(eclipticLongitude("Moon", at)); return { at, moon, angle: moonPhase(at).angle, k: kindOf(moon, a.venus, b.venus) }; });
      setDays(list); setPick(list.reduce((m, x, i) => (RANK.indexOf(x.k) < RANK.indexOf(list[m]!.k) ? i : m), 0));
    });
    return () => { off = true; };
  }, [on, a.venus, b.venus]);
  if (!on || !days.length) return null;
  const best = days.reduce((m, x, i) => (RANK.indexOf(x.k) < RANK.indexOf(days[m]!.k) ? i : m), 0), d = days[pick]!, names = { a: a.name, b: b.name }, wd = (x: Date, w: "short" | "long") => fmt.dateTime(x, { weekday: w });
  return (
    <section id="couple-week" className="mt-14 scroll-mt-32 overflow-hidden rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_60%)] p-6 text-[#F3E9DD] sm:p-10">
      <h3 className="font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1] text-balance">{t("title")}</h3><p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-white/80">{t("lead")}</p>
      <p className="mt-5 text-[17px] text-[#E8CB8F]">{t("best", { day: fmt.dateTime(days[best]!.at, { weekday: "long", day: "numeric", month: "long" }) })}</p>
      <ol className="mt-7 grid grid-cols-7 gap-1.5 sm:gap-3">{days.map((x, i) => <li key={i}><button type="button" aria-pressed={i === pick} aria-label={`${fmt.dateTime(x.at, { weekday: "long", day: "numeric", month: "long" })}: ${t(`k.${x.k}.t`, names)}`} onClick={() => setPick(i)} className={cn("flex w-full flex-col items-center gap-2 rounded-2xl border py-3 transition-colors", i === pick ? "border-[#C9A46A] bg-white/[0.07]" : "border-transparent hover:border-white/25")}><span className="text-[14px] text-white/75 first-letter:uppercase sm:text-[15px]">{wd(x.at, "short")}</span><MoonDisc angle={x.angle} label="" className="w-[min(8.5vw,3.4rem)]" /><i aria-hidden className="h-2 w-2 rounded-full" style={{ background: COL[x.k] }} /></button></li>)}</ol>
      <div aria-live="polite" className="mt-7 border-t border-white/15 pt-6"><p className="text-[16px] text-white/75 first-letter:uppercase">{fmt.dateTime(d.at, { weekday: "long", day: "numeric", month: "long" })} · {t("moon", { sign: signsIn[d.moon] })}</p><p className="mt-2 font-display text-[clamp(1.7rem,5vw,2.5rem)] leading-tight">{t(`k.${d.k}.t`, names)}</p><p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed text-white/85">{t(`k.${d.k}.x`, names)}</p></div>
    </section>
  );
}
