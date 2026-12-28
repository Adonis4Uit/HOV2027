import { InnerHead } from "@/components/ui/InnerHead";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HouseList } from "@/components/journal/HouseStories";
import { houseOfWeek } from "@/lib/why";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "HouseStories" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /journal/houses: ten fashion houses, one story a week (C38, switch «houseStories»). */
export default async function HousesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("fashion-houses");
  if (!s.sections.journal || !pageOn("/journal/houses", s.features, s.placeOff)) notFound();
  const t = await getTranslations("HouseStories");
  return (
    <>
      <InnerHead pic="tile.houses" width="mid" up={["journal"]} title={t("title")} lead={t("lead")} />
      <div className="mx-auto max-w-[1200px] hov-x pt-4 pb-10 md:pt-6">
        <HouseList locale={locale} week={houseOfWeek(s.journalWeek)} />
      </div>
      <NextPages page="journal" here="/journal/houses" />
    </>
  );
}
