import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FashionNames, SiteDeck } from "@/components/matrix/OracleProvider";
import { MatrixWear } from "@/components/matrix-deep/MatrixWear";
import { wearPieces } from "@/lib/wear-pieces";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "MatrixWear" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /matrix/wear (switch: Features › matrixWear). */
export default async function MatrixWearPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("matrix-wear");
  if (!pageOn("/matrix/wear", s.features, s.placeOff) || !(await sectionOn("matrix"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SiteDeck><FashionNames><MatrixWear pieces={await wearPieces(locale)} /></FashionNames></SiteDeck>
      </div>
      <NextPages page="quiz" here="/matrix/wear" />
    </>
  );
}
