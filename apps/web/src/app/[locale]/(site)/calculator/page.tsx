import { pageMeta } from "@/lib/page-meta";
import { Pillars } from "@/components/portrait/Pillars";
import { NextPages } from "@/components/ui/NextPages";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pageVideoOf } from "@/lib/page-videos";
import { notFound } from "next/navigation";
import { allLocalTraits } from "@/lib/venus-traits-server";
import { getSiteImages } from "@/lib/site-media";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CalculatorExperience } from "@/components/calculator/CalculatorExperience";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Calculator" });
  return pageMeta(t("metaTitle"), t("metaDescription"), locale);
}

export const revalidate = 300;

/** Cached page: shared links (?d=&t=&c=&n=) are read in the browser by CalculatorExperience. */
export default async function CalculatorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("calculator"))) notFound();
  return (
    <>
    <CalculatorExperience
      portraits={(await getSiteImages()).portraits}
      cover={(await getSiteImages()).pages.calculator}
      video={pageVideoOf((await getSettings("calculator")).pageVideos, "calculator", (await getSettings("calculator")).videoSet)}
      initial={{ date: "", time: "", cityId: null, name: "" }}
      initialCity={null}
      traits={allLocalTraits((await getSettings("calculator")).venusTraits, locale)}
      shop={(await getSettings("calculator")).shopEnabled}
    />
      {pageOn("/portrait", (await getSettings("calculator")).features, (await getSettings("calculator")).placeOff) && <Pillars cta className="mx-auto max-w-[1200px] hov-x pt-16 md:pt-24" />}
      <NextPages page="passport" here="/calculator" />
    </>
  );
}
