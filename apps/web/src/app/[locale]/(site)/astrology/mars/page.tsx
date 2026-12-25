import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { MarsIn } from "@/components/cycles/MarsIn";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "MarsIn" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/mars (switch: Features › marsAnger). */
export default async function MarsInPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("astrology-mars");
  if (!pageOn("/astrology/mars", s.features, s.placeOff) || !(await sectionOn("astrology"))) notFound();
  const { signs, signsIn } = await signNames();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <MarsIn signs={signs} signsIn={signsIn} pair={pageOn("/venus/mars", s.features, s.placeOff)} />
      </div>
      <NextPages page="quiz" here="/astrology/mars" />
    </>
  );
}
