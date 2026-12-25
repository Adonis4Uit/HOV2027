import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TransitDiary } from "@/components/cycles/TransitDiary";
import { HubTiles } from "@/components/ui/HubTiles";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "TransitDiary" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/diary (switch: Features › transitDiary). */
export default async function TransitDiaryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("transit-diary");
  if (!pageOn("/astrology/diary", s.features, s.placeOff) || !s.sections.astrology) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <TransitDiary />
      </div>
      <HubTiles hub="sky" here="/astrology/diary" />
    </>
  );
}
