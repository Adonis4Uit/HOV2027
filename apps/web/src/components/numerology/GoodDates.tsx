"use client";
// Idea 62 (22/12): the good dates for something, by the number of the day and the personal day. Everything stays in the browser.
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { offerBirth, useBirth } from "@/components/auth/useBirth";
import { AddToCalendar } from "@/components/ui/AddToCalendar";
import { cn } from "@/lib/cn";
import { DATE_AIMS, goodDates, type DateAim } from "@/lib/numerology";

const AIMS = Object.keys(DATE_AIMS) as DateAim[];

export function GoodDates() {
  const t = useTranslations("GoodDates");
  const fmt = useFormatter();
  const birth = useBirth();
  const [aim, setAim] = useState<DateAim>("begin");
  const [date, setDate] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  const ok = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(date);
  // No more than two days with the same numbers, so that there is a real choice.
  const seen = new Map<string, number>(), list = (now ? goodDates(aim, now, ok ? date : null) : []).filter((x) => { const k = `${x.day}-${x.mine}`, n = (seen.get(k) ?? 0) + 1; seen.set(k, n); return n <= 2; }).slice(0, 6);
  const top = list[0]?.score ?? 1;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-12">
      <div>
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
        <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <div role="group" aria-label={t("title")} className="mt-6 grid max-w-md grid-cols-2 gap-2">
          {AIMS.map((k) => <button key={k} type="button" aria-pressed={k === aim} onClick={() => setAim(k)} className={cn("min-h-12 rounded-2xl border px-3 text-[14px] leading-tight transition-colors", k === aim ? "border-gold bg-gold/15" : "border-hairline hover:border-gold")}>{t(`aim.${k}`)}</button>)}
        </div>
        <label className="mt-6 block max-w-xs"><span className="block text-sm text-muted">{t("birth")}</span>
          <input type="date" min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} onBlur={(e) => offerBirth(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" />
        </label>
      </div>
      <ol key={aim} aria-live="polite" className="grid content-start gap-3 sm:grid-cols-2">
        {list.map((x, i) => (
          <li key={+x.date} style={{ animationDelay: `${i * 60}ms` }} className={cn("flex animate-[hov-fade-in_.5s_both] flex-col rounded-[18px] border p-5", i === 0 ? "border-gold bg-gold/10 sm:col-span-2" : "border-hairline")}>
            <p className={cn("font-display leading-tight first-letter:uppercase", i === 0 ? "text-3xl" : "text-xl")}>{fmt.dateTime(x.date, { weekday: "long", day: "numeric", month: "long" })}</p>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">{t("day", { n: x.day })} {t(`n.${x.day}` as "n.1")}{x.mine ? ` ${t("mine", { n: x.mine })}` : ""}</p>
            <div className="mt-auto flex items-center justify-between gap-4 pt-4">
              <span role="img" aria-label={t("fit", { n: Math.round((x.score / top) * 5) })} className="flex gap-1">{[1, 2, 3, 4, 5].map((k) => <span key={k} className={cn("h-2 w-2 rounded-full", k <= Math.round((x.score / top) * 5) ? "bg-gold" : "bg-hairline")} />)}</span>
              {i === 0 && <AddToCalendar title={t(`aim.${aim}`)} start={x.date.toISOString()} description="House of Venus · houseofvenus.pl" />}
            </div>
          </li>
        ))}
        <li className="text-[13px] text-muted sm:col-span-2">{t("note")}</li>
      </ol>
    </div>
  );
}
