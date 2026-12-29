import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { getFormatter } from "next-intl/server";
import { WeekSpread } from "@/components/tarot/WeekSpread";
import { SPREAD_TALK, weekSpreads } from "@/lib/week-spread";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "WeekSpread" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /tarot/week (switch: Features › weekSpread). */
export default async function WeekSpreadPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("tarot-week");
  if (!pageOn("/tarot/week", s.features, s.placeOff) || !(await sectionOn("tarot"))) notFound();
  const weeks = await weekSpreads(pickLang(locale), await getFormatter());
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SiteDeck><WeekSpread list={weeks} talk={SPREAD_TALK && s.sections.community && s.features.weekQuestion !== false} /></SiteDeck>
      </div>
      <NextPages page="quiz" here="/tarot/week" />
    </>
  );
}
