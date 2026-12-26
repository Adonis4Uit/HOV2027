import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { NumberBaby } from "@/components/number-deep/NumberBaby";
import { numDeepIn } from "@/lib/brain/number-deep";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "NumberBaby" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /numerology/baby (switch: Features › numberBaby). */
export default async function NumberBabyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("numerology-baby");
  if (!pageOn("/numerology/baby", s.features, s.placeOff) || !(await sectionOn("numerology"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SiteDeck><NumberBaby texts={await numDeepIn(pickLang(locale), ["baby", "first"], ["is", "gift", "light"])} /></SiteDeck>
      </div>
      <NextPages page="quiz" here="/numerology/baby" />
    </>
  );
}
