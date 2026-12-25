import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { SeasonChange } from "@/components/venus/SeasonChange";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "SeasonChange" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /venus/season (switch: Features › seasonChange). */
export default async function SeasonChangePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("venus-season");
  if (!pageOn("/venus/season", s.features, s.placeOff) || !(await sectionOn("venus"))) notFound();
  const { signs } = await signNames();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SeasonChange signs={signs} tradeIn={s.lab.tradein} stain={pageOn("/care/stains", s.features, s.placeOff)} />
      </div>
      <NextPages page="quiz" here="/venus/season" />
    </>
  );
}
