import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { SeasonSpread } from "@/components/mine/SeasonSpread";
import { HubTiles } from "@/components/ui/HubTiles";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "SeasonSpread" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /tarot/season: four cards for every season (idea 27, switch «seasonSpread»). */
export default async function SeasonSpreadPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("season-spread");
  if (!s.sections.tarot || !pageOn("/tarot/season", s.features, s.placeOff)) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10"><SiteDeck><SeasonSpread /></SiteDeck></div>
      <HubTiles hub="numbers" here="/tarot/season" />
    </>
  );
}
