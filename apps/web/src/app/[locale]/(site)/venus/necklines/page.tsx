import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { FaceLines } from "@/components/venus/FaceLines";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "FaceLines" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /venus/necklines (switch: Features › faceLines). */
export default async function FaceLinesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("venus-necklines");
  if (!pageOn("/venus/necklines", s.features, s.placeOff) || !(await sectionOn("venus"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <FaceLines lang={pickLang(locale)} />
      </div>
      <NextPages page="quiz" here="/venus/necklines" />
    </>
  );
}
