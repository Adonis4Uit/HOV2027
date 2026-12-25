import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BirthFlower } from "@/components/cycles/BirthFlower";
import { HubTiles } from "@/components/ui/HubTiles";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "BirthFlower" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/flower: the flower of the birth month (idea 22, switch «birthFlower»). */
export default async function BirthFlowerPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("flower");
  if (!s.sections.astrology || !pageOn("/astrology/flower", s.features, s.placeOff)) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] space-y-20 hov-x pt-6 md:space-y-28 md:pt-10">
        <BirthFlower />
      </div>
      <HubTiles hub="sky" here="/astrology/flower" />
    </>
  );
}
