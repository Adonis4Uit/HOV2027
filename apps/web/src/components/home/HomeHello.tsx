"use client";
// Ideas 69 and 91 (22/12): the Home says hello by the hour and the Moon, tells the number of the day and proposes three things to do in
// three minutes, different every day. Everything is worked out in the browser; nothing is saved.
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { eclipticLongitude, moonPhase } from "@hov/astro";
import { SIGNS } from "@hov/astro/zodiac";
import { MoonGlyph } from "@/components/sky/MoonGlyph";
import { openTour } from "@/components/layout/SiteTour";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { dayNumber } from "@/lib/numerology";

const READ = ["/journal", "/horoscope", "/care", "/astrology/glossary", "/icons", "/astrology/planets", "/whats-new"] as const;
const TRY = ["/astrology#dice", "/tarot#two", "/numerology#dates", "/shop/colours", "/venus-quiz", "/numerology#around", "/matrix#calc"] as const;
const LOOK = ["/numerology#peaks", "/astrology#moon", "/astrology#seasons", "/astrology#eclipses", "/venus", "/astrology#clock", "/icons"] as const;

export function HomeHello() {
  const t = useTranslations("HomeHello");
  const tp = useTranslations("Astrology");
  const tin = useTranslations("SignsIn");
  const fmt = useFormatter();
  const tour = useFeature("siteTour");
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  const h = now?.getHours() ?? 12, part = h < 5 ? "night" : h < 12 ? "morning" : h < 18 ? "day" : h < 23 ? "evening" : "night";
  const angle = now ? moonPhase(now).angle : 0, phase = Math.round(angle / 45) % 8, sign = now ? SIGNS[Math.floor(eclipticLongitude("Moon", now) / 30) % 12]! : "libra";
  const k = now ? Math.floor((now.getTime() - now.getTimezoneOffset() * 6e4) / 864e5) : 0;
  const three = [["read", READ[k % 7]!], ["try", TRY[(k + 2) % 7]!], ["look", LOOK[(k + 4) % 7]!]] as const;
  const n = now ? dayNumber(now) : 0;
  return (
    <section aria-label={t("label")} className="mx-auto max-w-[1440px] hov-x pt-10 md:pt-14">
      {/* The room is kept while the clock of the visitor is read, so nothing jumps. */}
      <div className={`grid gap-6 rounded-[22px] border border-hairline p-5 transition-opacity duration-500 md:grid-cols-[auto_minmax(0,1fr)] md:items-center md:gap-9 md:p-8 ${now ? "" : "opacity-0"}`}>
        <div className="flex items-center gap-5">
          <MoonGlyph angle={angle} className="h-20 w-20 shrink-0 md:h-28 md:w-28" />
          <div className="min-w-0 md:hidden"><p className="font-display text-3xl leading-none">{t(`hello.${part}`)}</p><p className="mt-2 text-[14px] text-muted first-letter:uppercase">{now && fmt.dateTime(now, { weekday: "long", day: "numeric", month: "long" })}</p></div>
        </div>
        <div className="min-w-0">
          <p className="hidden font-display text-[clamp(2.2rem,3.6vw,3.4rem)] leading-none md:block">{t(`hello.${part}`)}</p>
          <p className="text-[16px] leading-relaxed md:mt-3">{t("moon", { phase: ((tp.raw("phases") as string[])[phase] ?? "").toLowerCase(), sign: tin(sign) })} {t(`say.${phase}` as "say.0")} <Link href="/numerology" className="underline decoration-gold/60 underline-offset-4">{t("number", { n })}</Link></p>
          <p className="mt-5 text-[13px] text-muted">{t("three")}</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-3">
            {three.map(([kind, href]) => <li key={kind}><Link href={href} className="group flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-hairline px-4 py-2.5 transition-colors hover:border-gold"><span className="min-w-0"><span className="block text-[13px] text-gold">{t(kind)}</span><span className="block text-[15px] leading-snug">{t(`go.${href.replace(/[^a-z]/g, "")}` as "go.journal")}</span></span><span aria-hidden className="shrink-0 text-muted transition-transform group-hover:translate-x-1">→</span></Link></li>)}
          </ul>
          {tour && <button type="button" onClick={openTour} className="mt-4 min-h-11 text-[14px] text-muted underline decoration-hairline underline-offset-4 hover:text-ink">{t("tour")}</button>}
        </div>
      </div>
    </section>
  );
}
