import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SunRisingHome } from "@/components/sunrising/PairPage";
import { HubTiles } from "@/components/ui/HubTiles";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "SunRising" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/sun-rising: the Sun with the Ascendant, 144 pairs (switch: Features › sunRising). */
export default async function SunRisingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("astrology-sun-rising");
  if (!pageOn("/astrology/sun-rising", s.features, s.placeOff) || !s.sections.astrology) notFound();
  return <><div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10"><SunRisingHome locale={locale} /></div><HubTiles hub="sky" here="/astrology/sun-rising" /></>;
}
