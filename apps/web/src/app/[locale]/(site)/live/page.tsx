import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LiveAsk } from "@/components/lab/HouseAsk";
import { HubTiles } from "@/components/ui/HubTiles";
import { InnerHead } from "@/components/ui/InnerHead";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "Live" });
  return pageMeta(`${t("title")} · House of Venus`, t("lead"), locale);
}

/** A live reading to book (idea 33): two proposed times, the house answers with price and link. */
export default async function LivePage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  const s = await getSettings();
  if (!s.sections.readings || s.features.liveReading === false) notFound();
  const t = await getTranslations("Live");
  return (
    <div>
      <InnerHead pic="tile.question" up={["readings"]} title={t("title")} lead={t("lead")} />
      <div className="mx-auto max-w-[1440px] hov-x py-12 md:py-16"><LiveAsk /></div>
      <HubTiles hub="sky" here="/live" />
    </div>
  );
}
