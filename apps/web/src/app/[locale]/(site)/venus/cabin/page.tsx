import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { CabinCase } from "@/components/venus/CabinCase";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "CabinCase" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /venus/cabin (switch: Features › venusCabin). */
export default async function CabinCasePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("venus-cabin");
  if (!pageOn("/venus/cabin", s.features, s.placeOff) || !(await sectionOn("venus"))) notFound();
  const [names, d] = await Promise.all([signNames(), sheetData(locale)]);
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <CabinCase {...names} {...d} suitcase={s.features.suitcase !== false} />
      </div>
      <NextPages page="quiz" here="/venus/cabin" />
    </>
  );
}
