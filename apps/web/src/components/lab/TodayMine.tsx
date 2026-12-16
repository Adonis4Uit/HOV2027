"use client";
import { useTranslations } from "next-intl";
import { ELEMENT_OF, type Sign } from "@hov/astro/zodiac";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { tensionOf } from "@/lib/lab";
import { PALETTES } from "@/lib/style";

/** Today, for you: how the Moon of the day sits with your own Venus, and the one thing to wear because of it. */
export function TodayMine({ moon, signs }: { moon: Sign; signs: Record<string, string> }) {
  const t = useTranslations("Lab.today");
  const ts = useTranslations("Style");
  const { chart, loading } = useMyChart();
  if (loading) return null;
  if (!chart) return (
    <div className="rounded-3xl border border-dashed border-hairline p-6">
      <p className="text-sm leading-relaxed text-muted">{t("noChart")}</p>
      <Link href="/calculator" className="mt-3 inline-flex items-center gap-2 border-b border-current text-[10px] tracking-[0.22em] uppercase hover:text-gold">{t("toCalc")} <Icon name="arrow" className="h-3.5 w-3.5" /></Link>
    </div>
  );
  const venus = chart.venus.sign;
  const kind = tensionOf(moon, venus);
  return (
    <div className="relative overflow-hidden rounded-3xl border border-gold/60 p-6">
      <span aria-hidden className="absolute -top-10 -right-10 h-36 w-36 rounded-full opacity-40 blur-2xl" style={{ background: PALETTES[venus][1] }} />
      <p className="relative text-[10px] tracking-[0.26em] text-gold uppercase">{t("mineKicker", { sign: signs[venus]! })}</p>
      <p className="relative mt-3 font-display text-2xl leading-tight">{t(`mine.${kind}.title`)}</p>
      <p className="relative mt-2 text-sm leading-relaxed text-muted">{t(`mine.${kind}.text`, { moon: signs[moon]!, venus: signs[venus]! })}</p>
      <p className="relative mt-3 text-sm leading-relaxed"><span className="text-gold">→</span> {ELEMENT_OF[moon] === ELEMENT_OF[venus] ? ts(`${venus}.signature`) : t("mineWear", { a: ts(`${venus}.signature`), b: ts(`${moon}.fabrics`) })}</p>
    </div>
  );
}
