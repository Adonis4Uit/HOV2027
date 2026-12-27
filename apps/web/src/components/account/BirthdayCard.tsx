import { CardName } from "@/components/matrix/CardName";
import { getFormatter, getTranslations } from "next-intl/server";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { yearArcanum } from "@/lib/numerology";
import { solarReturn } from "@/lib/sky";
import { getOracleHelpers } from "@/lib/oracle";
import { pickLang } from "@/lib/tarot";

/** Days to the next birthday, the exact solar return and the arcanum of the year that opens. */
export async function BirthdayCard({ birthDate, sun, locale }: { birthDate: string; sun: { sign: Sign; degree: number } | null; locale: string }) {
  const t = await getTranslations("Birthday");
  const fmt = await getFormatter();
  const { arcanum } = await getOracleHelpers();
  const now = new Date();
  const [y, m, d] = birthDate.split("-").map(Number) as [number, number, number];
  let next = new Date(now.getFullYear(), m - 1, d);
  if (next.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) next = new Date(now.getFullYear() + 1, m - 1, d);
  const days = Math.round((next.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86_400_000);
  const age = next.getFullYear() - y;
  const sr = sun ? solarReturn(SIGNS.indexOf(sun.sign) * 30 + sun.degree, new Date(next.getTime() - 3 * 86_400_000)) : null;
  const a = arcanum(yearArcanum(birthDate, next.getFullYear()));
  const lang = pickLang(locale);
  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#0C0B0D] p-7 text-[#EDE6DA] md:p-10">
      <span aria-hidden className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(201,164,106,.3),transparent_65%)]" />
      <div className="relative grid gap-8 md:grid-cols-3">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">{t("kicker")}</p>
          <p className="mt-3 font-display text-6xl leading-none">{days === 0 ? "✦" : days}</p>
          <p className="mt-2 text-sm text-[#EDE6DA]/70">{days === 0 ? t("today") : t("days", { n: days, age })}</p>
        </div>
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">{t("solar")}</p>
          <p className="mt-3 font-display text-2xl leading-tight">{sr ? fmt.dateTime(sr, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}</p>
          <p className="mt-2 text-sm leading-relaxed text-[#EDE6DA]/70">{t("solarLead")}</p>
        </div>
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">{t("year", { year: next.getFullYear() })}</p>
          <p className="mt-3 font-display text-2xl leading-tight">{a.numeral} · <CardName t={a.full[lang]} /></p>
          <p className="mt-2 text-sm leading-relaxed text-[#EDE6DA]/70">{a.style[lang]}</p>
        </div>
      </div>
    </div>
  );
}
