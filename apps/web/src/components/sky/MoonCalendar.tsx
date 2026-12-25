"use client";
import Image from "next/image";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import type { MoonMonth } from "@/lib/sky";
import { ELEMENT_OF, type Sign } from "@hov/astro/zodiac";
import { MoonGlyph } from "./MoonGlyph";
import { useFeature } from "@/components/ui/SiteUi";
import { shopDay } from "@/lib/lunar-shop";

/** Three months of moons: tap a day for its phase, the Moon's sign and what to wear with it. */
export function MoonCalendar({ months, image, signs }: { months: MoonMonth[]; image?: string; signs: Record<string, string> }) {
  const t = useTranslations("MoonCal");
  const tl = useTranslations("LunarShop");
  const shop = useFeature("lunarShop");
  const tp = useTranslations("Astrology");
  const fmt = useFormatter();
  const locale = useLocale();
  const [m, setM] = useState(0);
  const [today, setToday] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => {
    const iso = new Date().toISOString().slice(0, 10);
    setToday(iso);
    setSel((s) => s ?? (months[0]?.days.some((d) => d.iso === iso) ? iso : months[0]?.days[0]?.iso ?? null));
  }, [months]);
  const month = months[m]!;
  const day = months.flatMap((x) => x.days).find((d) => d.iso === sel) ?? null;
  const phases = tp.raw("phases") as string[];
  const weekdays = t.raw("weekdays") as string[];
  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <div>
        <div className="flex items-center justify-between gap-4">
          <button type="button" aria-label={t("prev")} disabled={m === 0} onClick={() => setM(m - 1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-hairline transition hover:border-gold disabled:opacity-30"><Icon name="arrow" className="h-4 w-4 rotate-180" /></button>
          <p className="font-display text-2xl capitalize md:text-3xl">{fmt.dateTime(new Date(Date.UTC(month.year, month.month, 15)), { month: "long", year: "numeric" })}</p>
          <button type="button" aria-label={t("next")} disabled={m === months.length - 1} onClick={() => setM(m + 1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-hairline transition hover:border-gold disabled:opacity-30"><Icon name="arrow" className="h-4 w-4" /></button>
        </div>
        <div className="mt-6 grid grid-cols-7 gap-1 text-center text-[11px] tracking-[0.14em] text-muted uppercase">
          {weekdays.map((w) => <span key={w} className="py-2">{w}</span>)}
        </div>
        <div key={m} className="grid animate-[hov-fade-in_.4s_both] grid-cols-7 gap-1">
          {Array.from({ length: month.firstWeekday }, (_, i) => <span key={`e${i}`} />)}
          {month.days.map((d) => (
            <button
              key={d.iso}
              type="button"
              onClick={() => setSel(d.iso)}
              aria-pressed={sel === d.iso}
              className={cn(
                "group relative flex aspect-square flex-col items-center justify-center gap-0.5 rounded-xl border text-[11px] transition-all duration-300",
                sel === d.iso ? "border-gold bg-gold/10" : "border-transparent hover:border-hairline hover:bg-surface",
                d.iso === today && "ring-1 ring-plum/50",
              )}
            >
              <span className={cn("font-mono", d.iso === today && "font-semibold text-plum dark:text-gold")}>{d.day}</span>
              {d.peak && <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-gold" />}
              {shop && shopDay(d.phase, d.sign as Sign).score >= 5 && <span aria-label={tl("best")} className="absolute bottom-1 left-1 h-1.5 w-1.5 rounded-sm bg-plum dark:bg-[#E8B7C8]" />}
              <MoonGlyph angle={d.angle} className={cn("h-5 w-5 text-ink transition-transform duration-500 group-hover:scale-125 sm:h-6 sm:w-6", d.peak && "scale-125 drop-shadow-[0_0_8px_rgba(201,164,106,.9)]")} />
            </button>
          ))}
        </div>
        <a href={`/api/sky-ics?locale=${locale}`} download className="mt-5 inline-flex h-11 items-center gap-2 rounded-full border border-hairline px-5 text-[11px] tracking-[0.16em] uppercase transition-colors hover:border-gold hover:text-gold">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5" /></svg>
          {t("ics")}
        </a>
        <p className="mt-4 flex flex-wrap gap-4 text-[11px] text-muted">
          <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full ring-1 ring-plum/50" /> {t("today")}</span>
          <span className="flex items-center gap-2"><MoonGlyph angle={180} className="h-4 w-4 drop-shadow-[0_0_6px_rgba(201,164,106,.8)]" /> {t("key")}</span>
          {shop && <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-sm bg-plum dark:bg-[#E8B7C8]" /> {tl("best")}</span>}
        </p>
      </div>
      {day && (
        <div key={day.iso} className="relative animate-[hov-fade-in_.5s_both] overflow-hidden rounded-3xl bg-[#0C0B0D] p-7 text-[#EDE6DA] md:p-9">
          {image && <Image src={image} alt="" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover opacity-35" />}
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0C0B0D] via-[#0C0B0D]/70 to-transparent" />
          <div className="relative">
            <p className="text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">{fmt.dateTime(new Date(`${day.iso}T12:00:00Z`), { weekday: "long", day: "numeric", month: "long" })}</p>
            <div className="mt-5 flex items-center gap-5">
              <MoonGlyph angle={day.angle} className="h-20 w-20 shrink-0 animate-[hov-float_7s_ease-in-out_infinite] text-white" />
              <div>
                <p className="font-display text-3xl leading-tight">{phases[day.phase]}</p>
                <p className="mt-1 font-mono text-xs text-[#EDE6DA]/60">{t("lit", { n: day.illum })}</p>
              </div>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm">
              <Icon name="moon" className="h-4 w-4 text-[#C9A46A]" /> {t("moonIn")} <Icon name={ZODIAC_ICONS[day.sign as Sign]} className="h-4 w-4 text-[#C9A46A]" /> <strong className="font-normal">{signs[day.sign]}</strong>
            </p>
            <p className="mt-5 text-[11px] tracking-[0.19em] text-[#EDE6DA]/50 uppercase">{t("wear")}</p>
            <p className="mt-2 font-display text-xl leading-snug italic">{(t.raw("phaseTips") as string[])[day.phase]}</p>
            <p className="mt-3 text-sm leading-relaxed text-[#EDE6DA]/75">{t(`element.${ELEMENT_OF[day.sign as Sign]}` as "element.fire")}</p>
            {shop && (() => {
              const sd = shopDay(day.phase, day.sign as Sign);
              const title = tl(`kind.${sd.kind}.title`), text = tl(`kind.${sd.kind}.text`);
              return (
                <div className="mt-6 rounded-2xl border border-white/15 bg-white/[0.04] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="min-w-0 text-[11px] tracking-[0.19em] text-[#C9A46A] uppercase">{tl("kicker")}</p>
                    <p className="shrink-0 text-[#C9A46A]" aria-label={`${tl("score")}: ${sd.score}/5`}>{"★".repeat(sd.score)}<span className="text-white/25">{"★".repeat(5 - sd.score)}</span></p>
                  </div>
                  <p className="mt-2 font-display text-xl leading-tight">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#EDE6DA]/75">{text}</p>
                  <p className="mt-2 text-xs text-[#EDE6DA]/60">{tl(`element.${sd.element}`)}</p>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
