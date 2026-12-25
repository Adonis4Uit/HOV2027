import { getTranslations } from "next-intl/server";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { Say } from "@/components/mine/Voice";
import { MoonGlyph } from "@/components/sky/MoonGlyph";
import { Link } from "@/i18n/navigation";
import { personalCycles } from "@/lib/numerology";
import { getSettings } from "@/lib/settings";
import { skyNow } from "@/lib/sky";

const ASPECT = ["same", "quiet", "sextile", "square", "trine", "quiet", "opposition"] as const;

/** Today for this member: where the Moon walks against their Venus, the phase, and their personal day. */
export async function YourDay({ venus, birthDate }: { venus: Sign; birthDate: string }) {
  const t = await getTranslations("YourDay");
  const ts = await getTranslations("SignsIn");
  const ta = await getTranslations("Astrology");
  const tm = await getTranslations("MoonCal");
  const mine = (await getSettings()).features.myCalendar !== false;
  const sky = skyNow();
  const moon = sky.planets.find((p) => p.body === "Moon")!;
  const dist = (SIGNS.indexOf(moon.sign) - SIGNS.indexOf(venus) + 12) % 12;
  const aspect = ASPECT[Math.min(dist, 12 - dist)]!;
  const day = personalCycles(birthDate).day;
  const phases = ta.raw("phases") as string[];
  const tips = tm.raw("phaseTips") as string[];
  return (
    <div className="relative overflow-hidden rounded-3xl border border-hairline bg-gradient-to-br from-plum/10 via-transparent to-gold/10 p-6 md:p-8">
      <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("kicker")}</p>
      <div className="mt-5 grid gap-6 md:grid-cols-3">
        <div className="flex items-start gap-4">
          <MoonGlyph angle={sky.moon.angle} className="h-14 w-14 shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-2xl leading-tight">{t("moonIn", { sign: ts(moon.sign) })}</p>
            <p className="mt-1 text-[12px] text-muted">{phases[sky.moon.step]} · {Math.round(sky.moon.illumination * 100)}%</p>
          </div>
        </div>
        <div className="min-w-0">
          <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("withVenus", { sign: ts(venus) })}</p>
          <p className="mt-2 font-display text-xl leading-snug">{t(`aspect.${aspect}.title`)}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted"><Say k={`day.${aspect}`}>{t(`aspect.${aspect}.text`)}</Say></p>
        </div>
        <div className="min-w-0">
          <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("personalDay")}</p>
          <p className="mt-2 flex items-baseline gap-3"><span className="font-display text-4xl text-gold">{day}</span><span className="font-display text-xl">{t(`day.${day}`)}</span></p>
          <p className="mt-1 text-sm leading-relaxed text-muted">{tips[sky.moon.step]}</p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-4 border-t border-hairline pt-4 text-[11px] tracking-[0.16em] uppercase">
        {mine ? <Link href="/account/calendar" className="text-muted hover:text-ink">{t("mine")} →</Link> : <Link href="/astrology#moon" className="text-muted hover:text-ink">{t("calendar")} →</Link>}
        <Link href="/numerology" className="text-muted hover:text-ink">{t("numbers")} →</Link>
      </div>
    </div>
  );
}
