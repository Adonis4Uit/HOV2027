import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { FoolRoad } from "@/components/tarot/FoolRoad";
import { NextPages } from "@/components/ui/NextPages";
import { brainFix } from "@/lib/brain/fix";
import { foolRoad } from "@/lib/brain/tarot-fool";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "FoolRoad" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /tarot/fool (switch: Features › foolRoad). */
export default async function FoolRoadPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await brainFix();
  const s = await getSettings("tarot-fool");
  if (!pageOn("/tarot/fool", s.features, s.placeOff) || !(await sectionOn("tarot"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SiteDeck><FoolRoad road={foolRoad(pickLang(locale))} /></SiteDeck>
      </div>
      <NextPages page="quiz" here="/tarot/fool" />
    </>
  );
}
