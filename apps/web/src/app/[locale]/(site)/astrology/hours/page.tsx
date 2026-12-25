import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PlanetHours } from "@/components/astrology/PlanetHours";
import { HubTiles } from "@/components/ui/HubTiles";
import { hourLore } from "@/lib/brain/three-read";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "PlanetHour" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/hours (switch: Features › planetHours). */
export default async function PlanetHoursPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("hours");
  if (!pageOn("/astrology/hours", s.features, s.placeOff) || !s.sections.astrology) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <PlanetHours lore={await hourLore(locale)} />
      </div>
      <HubTiles hub="sky" here="/astrology/hours" />
    </>
  );
}
