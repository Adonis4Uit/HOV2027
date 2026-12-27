import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HomeAway } from "@/components/cycles/HomeAway";
import { HubTiles } from "@/components/ui/HubTiles";
import { signNames } from "@/lib/i18n-helpers";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "HomeAway" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/home-away (switch: Features › homeAway). */
export default async function HomeAwayPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("home-away");
  if (!pageOn("/astrology/home-away", s.features, s.placeOff) || !s.sections.astrology) notFound();
  const { signsIn, signs } = await signNames();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <HomeAway signsIn={signsIn} signs={signs} />
      </div>
      <HubTiles hub="sky" here="/astrology/home-away" />
    </>
  );
}
