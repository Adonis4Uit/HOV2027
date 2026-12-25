import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { TripMode } from "@/components/venus/TripMode";
import { tripCards } from "@/lib/brain/trip";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "TripMode" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /venus/travel (switch: Features › tripMode). */
export default async function TripModePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("venus-travel");
  if (!pageOn("/venus/travel", s.features, s.placeOff) || !(await sectionOn("venus"))) notFound();
  const [{ signsIn }, cards] = await Promise.all([signNames(), tripCards(locale)]);
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <TripMode signsIn={signsIn} cards={cards} />
      </div>
      <NextPages page="quiz" here="/venus/travel" />
    </>
  );
}
