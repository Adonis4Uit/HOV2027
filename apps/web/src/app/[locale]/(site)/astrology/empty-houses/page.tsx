import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmptyHouses } from "@/components/cycles/EmptyHouses";
import { HubTiles } from "@/components/ui/HubTiles";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "EmptyHouses" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/empty-houses (switch: Features › emptyHouses). */
export default async function EmptyHousesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("empty-houses");
  if (!pageOn("/astrology/empty-houses", s.features, s.placeOff) || !s.sections.astrology) notFound();
  const { signs } = await signNames();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <EmptyHouses signs={signs} />
      </div>
      <HubTiles hub="sky" here="/astrology/empty-houses" />
    </>
  );
}
