import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { YearHouse } from "@/components/cycles/YearHouse";
import { HubTiles } from "@/components/ui/HubTiles";
import { signNames } from "@/lib/i18n-helpers";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "YearHouse" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/year-house (switch: Features › yearHouse). */
export default async function YearHousePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("year-house");
  if (!pageOn("/astrology/year-house", s.features, s.placeOff) || !s.sections.astrology) notFound();
  const { signsIn } = await signNames();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <YearHouse signsIn={signsIn} />
      </div>
      <HubTiles hub="sky" here="/astrology/year-house" />
    </>
  );
}
