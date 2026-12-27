import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WorldMap } from "@/components/cycles/WorldMap";
import { HubTiles } from "@/components/ui/HubTiles";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "WorldMap" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/world (switch: Features › worldMap). */
export default async function WorldMapPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("world");
  if (!pageOn("/astrology/world", s.features, s.placeOff) || !s.sections.astrology) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <WorldMap />
      </div>
      <HubTiles hub="sky" here="/astrology/world" />
    </>
  );
}
