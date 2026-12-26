import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { ThreeTongues } from "@/components/matrix-deep/ThreeTongues";
import { deepIn } from "@/lib/brain/matrix-deep";
import { numDeepIn } from "@/lib/brain/number-deep";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "ThreeTongues" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /matrix/three (switch: Features › threeTongues). */
export default async function ThreeTonguesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("matrix-three");
  if (!pageOn("/matrix/three", s.features, s.placeOff) || !(await sectionOn("matrix"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SiteDeck><ThreeTongues texts={await deepIn(pickLang(locale), "days")} num={await numDeepIn(pickLang(locale), ["theme"], ["is", "gift"])} /></SiteDeck>
      </div>
      <NextPages page="quiz" here="/matrix/three" />
    </>
  );
}
