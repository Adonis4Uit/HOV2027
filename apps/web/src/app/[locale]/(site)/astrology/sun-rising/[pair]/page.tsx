import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pairTitles, SunRisingPair } from "@/components/sunrising/PairPage";
import { HubTiles } from "@/components/ui/HubTiles";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pairOf } from "@/lib/sun-rising";

type P = { params: Promise<{ locale: string; pair: string }> };
/** 432 pages: each is written at its first visit, not in the build. */
export const generateStaticParams = () => [];
export const revalidate = 3600;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, pair } = await params, p = pairOf(pair);
  if (!p) return {};
  const [t, ts, b, titles] = await Promise.all([getTranslations({ locale, namespace: "SunRising" }), getTranslations({ locale, namespace: "Signs" }), getTranslations({ locale, namespace: "SunRisingBook" }), pairTitles(locale)]);
  return pageMeta(`${t("pair", { sun: ts(p.sun), rising: ts(p.rising) })}: ${titles[pair]} · House of Venus`, b(`p.${p.sun}.${p.rising}.x` as "p.aries.aries.x"), locale);
}

/** One of the 144 pairs of Sun and Ascendant. */
export default async function PairOfSigns({ params }: P) {
  const { locale, pair } = await params, p = pairOf(pair);
  if (!p) notFound();
  setRequestLocale(locale);
  const s = await getSettings("astrology-sun-rising");
  if (!pageOn("/astrology/sun-rising", s.features, s.placeOff) || !s.sections.astrology) notFound();
  return <><div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10"><SunRisingPair locale={locale} sun={p.sun} rising={p.rising} venus={s.sections.venus !== false} /></div><HubTiles hub="sky" here="/astrology/sun-rising" /></>;
}
