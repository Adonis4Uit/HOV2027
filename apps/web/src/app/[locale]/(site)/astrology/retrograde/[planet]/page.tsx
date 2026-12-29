import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Retro } from "@/components/cycles/Retro";
import { HubTiles } from "@/components/ui/HubTiles";
import { signNames } from "@/lib/i18n-helpers";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { isRetro, RETRO } from "@/lib/retro";
import { getSettings } from "@/lib/settings";

export const generateStaticParams = () => RETRO.map((planet) => ({ planet }));

export async function generateMetadata({ params }: { params: Promise<{ locale: string; planet: string }> }): Promise<Metadata> {
  const { locale, planet } = await params, t = await getTranslations({ locale, namespace: "RetroPage" });
  return pageMeta(`${t(isRetro(planet) ? `mt.${planet}` : "metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/retrograde/mercury|venus|mars (switch: Features › retroPages). */
export default async function RetroPlanetPage({ params }: { params: Promise<{ locale: string; planet: string }> }) {
  const { locale, planet } = await params;
  setRequestLocale(locale);
  const s = await getSettings("retrograde");
  if (!isRetro(planet) || !pageOn("/astrology/retrograde", s.features, s.placeOff) || !s.sections.astrology) notFound();
  const { signsIn } = await signNames();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <Retro planet={planet} signsIn={signsIn} />
      </div>
      <HubTiles hub="sky" here="/astrology/retrograde" />
    </>
  );
}
