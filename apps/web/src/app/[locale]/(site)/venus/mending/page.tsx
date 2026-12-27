import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { MendVenus } from "@/components/venus/MendVenus";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "MendVenus" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /venus/mending (switch: Features › mendVenus). */
export default async function MendVenusPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("venus-mending");
  if (!pageOn("/venus/mending", s.features, s.placeOff) || !(await sectionOn("venus"))) notFound();
  const [names, d] = await Promise.all([signNames(), sheetData(locale)]);
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <MendVenus {...names} {...d} />
      </div>
      <NextPages page="quiz" here="/venus/mending" />
    </>
  );
}
