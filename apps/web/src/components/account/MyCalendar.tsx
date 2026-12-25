"use client";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { MoonGlyph } from "@/components/sky/MoonGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { CalDay } from "@/lib/my-calendar";

export type ShownEvent = { day: string; at: string; k: string; icon: string; title: string; note: string };
const DOT: Record<string, string> = { new: "bg-ink", full: "bg-gold", venus: "bg-[#C2417C]", transit: "bg-[#5E7FA6]", birthday: "bg-[#CD98A2]", return: "bg-gold", parcel: "bg-[#6F7253]" };

/** The little drawing of an event: the Moon, a gift, a truck, or the sign of the sky. */
const Mark = ({ e }: { e: ShownEvent }) => e.k === "new" || e.k === "full" ? <MoonGlyph angle={e.k === "new" ? 0 : 180} className="h-5 w-5" /> : e.k === "birthday" ? <Icon name="gift" className="h-5 w-5" /> : e.k === "parcel" ? <Icon name="truck" className="h-5 w-5" /> : <>{e.icon}{"\uFE0E"}</>;

/** The month: personal number and Moon of every day, dots for what happens; a tap opens the day. */
export function MyCalendar({ days, first, events, today, prev, next, month, hasBirth }: { days: CalDay[]; first: number; events: ShownEvent[]; today: string; prev: string; next: string; month: string; hasBirth: boolean }) {
  const t = useTranslations("MyCalendar");
  const tc = useTranslations("Cycles");
  const ta = useTranslations("Astrology");
  const ts = useTranslations("SignsIn");
  const locale = useLocale();
  const fmt = useFormatter();
  const [sel, setSel] = useState(() => (days.some((d) => d.iso === today) ? today : (events[0]?.day ?? days[0]!.iso)));
  const by = useMemo(() => { const m = new Map<string, ShownEvent[]>(); for (const e of events) m.set(e.day, [...(m.get(e.day) ?? []), e]); return m; }, [events]);
  const day = days.find((d) => d.iso === sel) ?? days[0]!;
  const date = (iso: string) => new Date(`${iso}T12:00:00`);
  const row = (e: ShownEvent, i: number) => <li key={i} className="flex gap-3"><span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-hairline text-base"><Mark e={e} /></span><span className="min-w-0"><span className="block font-display text-lg leading-tight">{e.title}</span><span className="mt-0.5 block text-sm text-muted">{e.note}</span></span></li>;
  const arrow = "grid h-11 w-11 shrink-0 place-items-center rounded-full border border-hairline hover:border-gold";
  return (
    <div className="space-y-8">
        {!hasBirth && <p className="rounded-[14px] border border-gold/50 bg-gold/5 p-4 text-sm">{t("needBirth")} <Link href="/account/profile" className="underline underline-offset-4">{t("addBirth")}</Link></p>}
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div>
          <div className="flex items-center justify-between gap-3">
            <Link href={`/account/calendar?m=${prev}`} scroll={false} aria-label={t("prev")} className={arrow}>←</Link>
            <p className="font-display text-2xl first-letter:uppercase">{fmt.dateTime(date(`${month}-01`), { month: "long", year: "numeric" })}</p>
            <Link href={`/account/calendar?m=${next}`} scroll={false} aria-label={t("next")} className={arrow}>→</Link>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1 text-center">
            {(tc.raw("weekdays") as string[]).map((w) => <span key={w} className="py-1 text-xs text-muted">{w}</span>)}
            {Array.from({ length: first }, (_, i) => <span key={`e${i}`} />)}
            {days.map((d) => {
              const ev = by.get(d.iso) ?? [];
              return (
                <button key={d.iso} type="button" aria-pressed={sel === d.iso} aria-label={`${fmt.dateTime(date(d.iso), { day: "numeric", month: "long" })}${ev.length ? `: ${ev.map((e) => e.title).join(", ")}` : ""}`} onClick={() => setSel(d.iso)} className={cn("flex min-h-[62px] flex-col items-center gap-1 rounded-[10px] border py-1.5 transition-colors", sel === d.iso ? "border-gold bg-gold/15" : d.path ? "border-gold/40" : "border-hairline hover:border-gold/60")}>
                  <span className={cn("text-sm leading-none", d.iso === today && "rounded-full bg-ink px-1.5 py-0.5 text-bg")}>{Number(d.iso.slice(8))}</span>
                  {d.personal !== null && <span className={cn("font-mono text-[11px] leading-none", d.personal === 6 ? "text-plum dark:text-[#CD98A2]" : "text-muted")}>{d.personal}</span>}
                  <span className="mt-auto flex h-2 gap-0.5">{ev.slice(0, 4).map((e, i) => <span key={i} className={cn("h-1.5 w-1.5 rounded-full", DOT[e.k])} />)}</span>
                </button>
              );
            })}
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">{(["new", "full", "venus", "transit", "birthday", "parcel"] as const).map((k) => <li key={k} className="flex items-center gap-1.5"><span className={cn("h-2 w-2 rounded-full", DOT[k])} />{t(`legend.${k}`)}</li>)}</ul>
        </div>
        <div className="rounded-[18px] border border-hairline p-5 md:p-7" aria-live="polite">
          <p className="font-display text-2xl leading-tight first-letter:uppercase">{fmt.dateTime(date(day.iso), { weekday: "long", day: "numeric", month: "long" })}</p>
          <p className="mt-3 flex items-center gap-3 text-sm text-muted"><MoonGlyph angle={day.angle} className="h-8 w-8 shrink-0" />{(ta.raw("phases") as string[])[day.phase]} · {t("moonIn", { sign: ts(day.sign) })}</p>
          {day.personal !== null && <p className="mt-4 flex items-start gap-4"><span className="font-display text-5xl leading-[0.85] text-gold">{day.personal}</span><span className="text-[15px] leading-snug">{tc(`day.${day.personal}` as "day.1")}{day.path && <span className="mt-1 block text-sm text-gold">{t("path")}</span>}</span></p>}
          <ul className="mt-6 space-y-4 border-t border-hairline pt-5">{(by.get(day.iso) ?? []).length ? by.get(day.iso)!.map(row) : <li className="text-sm text-muted">{t("quiet")}</li>}</ul>
        </div>
      </div>
      {events.length > 0 && (
        <section><h3 className="font-display text-2xl">{t("month")}</h3>
          <ul className="mt-4 grid gap-2 md:grid-cols-2">{events.map((e, i) => <li key={i}><button type="button" onClick={() => setSel(e.day)} className="flex w-full items-center gap-3 rounded-[14px] border border-hairline p-3 text-left hover:border-gold"><span className="w-14 shrink-0 text-center text-sm text-muted">{fmt.dateTime(date(e.day), { day: "numeric", month: "short" })}</span><span aria-hidden className="grid w-5 shrink-0 place-items-center"><Mark e={e} /></span><span className="min-w-0 flex-1 text-[15px] leading-snug">{e.title}</span></button></li>)}</ul>
        </section>
      )}
      <div className="flex flex-col gap-3 rounded-[18px] border border-hairline p-5 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-muted">{t("icsLead")}</p><a href={`/api/me/calendar-ics?locale=${locale}`} download className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-ink px-6 text-sm text-bg hover:bg-plum">{t("ics")}</a></div>
    </div>
  );
}
