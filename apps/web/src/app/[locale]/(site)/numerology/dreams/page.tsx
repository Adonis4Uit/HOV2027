import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { NumberDreams } from "@/components/number-deep/NumberDreams";
import { numDeepIn } from "@/lib/brain/number-deep";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "NumberDreams" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /numerology/dreams (switch: Features › numberDreams). */
export default async function NumberDreamsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("numerology-dreams");
  if (!pageOn("/numerology/dreams", s.features, s.placeOff) || !(await sectionOn("numerology"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SiteDeck><NumberDreams texts={await numDeepIn(pickLang(locale), ["dream", "form", "link"], [])} /></SiteDeck>
      </div>
      <NextPages page="quiz" here="/numerology/dreams" />
    </>
  );
}
