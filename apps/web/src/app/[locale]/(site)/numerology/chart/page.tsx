import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { NumberChart } from "@/components/number-deep/NumberChart";
import { numDeepIn } from "@/lib/brain/number-deep";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "NumberChart" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /numerology/chart (switch: Features › numberChart). */
export default async function NumberChartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("numerology-chart");
  if (!pageOn("/numerology/chart", s.features, s.placeOff) || !(await sectionOn("numerology"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SiteDeck><NumberChart texts={await numDeepIn(pickLang(locale), ["mat", "phase", "debt", "master", "first", "vow", "talk", "chief", "sys", "cmp", "work", "cash", "again", "voice", "elem", "esky"], ["is", "make", "soul", "mask", "gift", "year", "work"], true)} /></SiteDeck>
      </div>
      <NextPages page="quiz" here="/numerology/chart" />
    </>
  );
}
