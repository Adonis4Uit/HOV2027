import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PetChart } from "@/components/cycles/PetChart";
import { HubTiles } from "@/components/ui/HubTiles";
import { signNames } from "@/lib/i18n-helpers";
import { allLocalTraits } from "@/lib/venus-traits-server";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "PetChart" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/pet: the chart of a cat or a dog (idea 32, switch «petChart»). */
export default async function PetChartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("pet");
  if (!s.sections.astrology || !pageOn("/astrology/pet", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  const tr = allLocalTraits(s.venusTraits, locale), colours = Object.fromEntries(SIGNS.map((x) => [x, tr[x].colours.filter((c) => !c.img && !c.fx).slice(0, 3).map((c) => ({ hex: c.hex, name: c.name }))])) as Record<Sign, { hex: string; name: string }[]>;
  return (
    <>
      <div className="mx-auto max-w-[1200px] space-y-20 hov-x pt-6 md:space-y-28 md:pt-10">
        <PetChart signsIn={signsIn} colours={colours} />
      </div>
      <HubTiles hub="sky" here="/astrology/pet" />
    </>
  );
}
