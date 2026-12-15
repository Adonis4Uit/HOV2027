import { getFormatter, getTranslations } from "next-intl/server";
import type { Sign } from "@hov/astro/zodiac";
import { AddToCalendar } from "@/components/ui/AddToCalendar";
import { venusVisit } from "@/lib/sky";

/** "Venus is here now until…" or "Venus comes back on…", with a reminder for the calendar. */
export async function VenusVisit({ sign, signIn }: { sign: Sign; signIn: string }) {
  const t = await getTranslations("VenusVisit");
  const fmt = await getFormatter();
  const v = venusVisit(sign);
  if (!v.here && !v.enter) return null;
  const date = (s: string) => fmt.dateTime(new Date(s), { day: "numeric", month: "long", year: "numeric" });
  const days = v.enter ? Math.max(1, Math.round((Date.parse(v.enter) - Date.now()) / 86_400_000)) : 0;
  return (
    <div className="relative overflow-hidden rounded-3xl border border-gold/40 bg-gradient-to-br from-gold/10 via-transparent to-transparent p-7 md:p-10">
      <span aria-hidden className="absolute -top-10 -right-6 font-display text-[10rem] leading-none text-gold/10">♀</span>
      <p className="text-[11px] tracking-[0.32em] text-gold uppercase">{t("kicker")}</p>
      {v.here ? (
        <>
          <p className="mt-4 font-display text-[clamp(1.8rem,3.6vw,2.8rem)] leading-tight">{t("here", { sign: signIn })}</p>
          {v.leave && <p className="mt-3 text-[15px] text-muted">{t("until", { date: date(v.leave) })}</p>}
        </>
      ) : (
        <>
          <p className="mt-4 font-display text-[clamp(1.8rem,3.6vw,2.8rem)] leading-tight">{t("next", { sign: signIn, date: date(v.enter!) })}</p>
          <p className="mt-3 text-[15px] text-muted">
            {t("inDays", { n: days })}
            {v.leave ? ` · ${t("stays", { date: date(v.leave) })}` : ""}
          </p>
          <AddToCalendar className="mt-6" title={`♀ ${t("event", { sign: signIn })}`} start={v.enter!} description={t("eventDesc")} />
        </>
      )}
    </div>
  );
}
