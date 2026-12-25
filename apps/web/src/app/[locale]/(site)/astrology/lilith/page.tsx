import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Lilith } from "@/components/cycles/Lilith";
import { HubTiles } from "@/components/ui/HubTiles";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "Lilith" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/lilith: Lilith and Chiron in the chart (idea 15, switch «lilithChiron»). */
export default async function LilithPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("lilith");
  if (!s.sections.astrology || !pageOn("/astrology/lilith", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  return (
    <>
      <div className="mx-auto max-w-[1200px] space-y-20 hov-x pt-6 md:space-y-28 md:pt-10">
        <Lilith signsIn={signsIn} />
      </div>
      <HubTiles hub="sky" here="/astrology/lilith" />
    </>
  );
}
