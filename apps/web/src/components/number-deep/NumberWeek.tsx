"use client";
// F39 (switch «numberWeek»): seven days in a row, and the best one to ask, to sign, to rest, to go out. Worked out in the browser.
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { lineOf, Night, useBorn } from "@/components/cycles/kit";
import { useDay } from "@/components/matrix-deep/bits";
import { H2 } from "@/components/mine/kit";
import { AddToCalendar } from "@/components/ui/AddToCalendar";
import type { NumTexts } from "@/lib/brain/number-deep";
import { cn } from "@/lib/cn";
import { bestDays, WEEK_AIMS, type WeekAim, weekOf } from "@/lib/number-more";
import { track } from "@/lib/track";
import { low } from "./bits";

const AIMS = Object.keys(WEEK_AIMS) as WeekAim[], TINT: Record<WeekAim, string> = { ask: "#D9A441", sign: "#6FA3B8", rest: "#9C8AC4", out: "#D4707F" };
export function NumberWeek({ texts: x, app }: { texts: NumTexts; app?: boolean }) {
  const t = useTranslations("NumberWeek"), b = useBorn(), day = useDay(), line = lineOf(app), [now, setNow] = useState<Date | null>(null), [next, setNext] = useState(0), [i, setI] = useState(0);
  useEffect(() => setNow(new Date()), []);
  const w = useMemo(() => (b.born && now ? weekOf(b.born.date, new Date(now.getFullYear(), now.getMonth(), now.getDate() + next * 7, 12)) : []), [b.born, now, next]), best = useMemo(() => (w.length ? bestDays(w) : null), [w]), cur = w[i];
  const long = (d: Date) => day(d, { weekday: "long", day: "numeric", month: "long" }), marks = (k: number) => AIMS.filter((a) => best?.[a] === k);
  return (
    <div className="space-y-14 md:space-y-20">
      <Night pic="week" b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#2a3a5c">
        {cur && best ? <>
          <div className="mt-5 flex flex-wrap items-center gap-2.5" role="group" aria-label={t("which")}>{[0, 1].map((k) => <button key={k} type="button" aria-pressed={next === k} onClick={() => { setNext(k); setI(0); track("nweek.turn"); }} className={cn("min-h-11 rounded-full border px-5 text-[16px]", next === k ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-[#C9A46A]")}>{t(k ? "nextWeek" : "thisWeek")}</button>)}</div>
          <div role="group" aria-label={t("title")} className="mt-7 grid grid-cols-7 gap-1 sm:gap-2.5">{w.map((q, k) => <button key={k} type="button" aria-pressed={k === i} aria-label={`${long(q.d)}: ${q.mine}`} onClick={() => { setI(k); track("nweek.day"); }} className={cn("flex min-w-0 flex-col items-center rounded-2xl border px-0.5 py-3 transition-colors sm:py-5", k === i ? "border-[#C9A46A] bg-white/10" : "border-white/14 hover:border-white/40")}><span className="text-[14px] leading-none text-white/75 sm:text-[15.5px]">{day(q.d, { weekday: "short" })}</span><span className="mt-1.5 text-[14px] leading-none text-white/75 tabular-nums">{day(q.d, { day: "numeric" })}</span><span className="mt-3 font-display text-[clamp(2rem,6vw,3.4rem)] leading-none text-[#E8CB8F] tabular-nums">{q.mine}</span><span aria-hidden className="mt-3 flex h-2.5 gap-1">{marks(k).map((a) => <i key={a} className="h-2.5 w-2.5 rounded-full" style={{ background: TINT[a] }} />)}</span></button>)}</div>
          <div key={`${next}${i}`} aria-live="polite" className="hov-two-in mt-8 max-w-2xl"><p className="font-display text-[clamp(1.6rem,4vw,2.3rem)] leading-tight first-letter:uppercase">{long(cur.d)}</p><p className="mt-3 text-[18px] leading-relaxed">{x.say[`day.${cur.mine}.do`]}</p><p className="mt-2 text-[17px] leading-relaxed text-white/75">{t("leave")} {low(x.say[`day.${cur.mine}.no`]!)}</p></div>
        </> : undefined}
      </Night>
      {cur && best && <section><h2 className={H2}>{t("bestT")}</h2>
        <ul className="mt-8 grid gap-x-14 md:grid-cols-2">{AIMS.map((a) => { const q = w[best[a]]!; return <li key={a} className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 border-t py-6", line)}><div className="min-w-0"><h3 className="flex items-center gap-2.5 text-[16.5px]"><i aria-hidden className="h-3 w-3 shrink-0 rounded-full" style={{ background: TINT[a] }} />{t(`aim.${a}`)}</h3><p className="mt-2 font-display text-[1.6rem] leading-tight first-letter:uppercase">{long(q.d)}</p><AddToCalendar title={t(`cal.${a}`)} start={new Date(q.d.getFullYear(), q.d.getMonth(), q.d.getDate(), a === "out" ? 18 : 10).toISOString()} description={x.say[`day.${q.mine}.do`]} className="mt-3" /></div><span className="font-display text-[3.2rem] leading-[0.85] text-gold tabular-nums">{q.mine}</span></li>; })}</ul>
        <p className="mt-7 max-w-2xl text-[15.5px] leading-relaxed opacity-70">{t("note")}</p></section>}
    </div>
  );
}
