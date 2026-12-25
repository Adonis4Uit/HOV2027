import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MoonMine } from "@/components/cycles/MoonMine";
import { HubTiles } from "@/components/ui/HubTiles";
import { MoonIndex } from "@/components/cycles/MoonIndex";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "MoonIn" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/moon: the Moon of the birth, what calms her, and the twelve pages (idea 13, switch «moonSign»). */
export default async function MoonMinePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("moon");
  if (!s.sections.astrology || !pageOn("/astrology/moon", s.features, s.placeOff)) notFound();
  const { signs, signsIn } = await signNames();
  return (
    <>
      <div className="mx-auto max-w-[1200px] space-y-20 hov-x pt-6 md:space-y-28 md:pt-10">
        <MoonMine signs={signs} signsIn={signsIn} />
        <MoonIndex signsIn={signsIn} />
      </div>
      <HubTiles hub="sky" here="/astrology/moon" />
    </>
  );
}
