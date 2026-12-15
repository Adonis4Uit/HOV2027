import { sectionOn } from "@/lib/settings";
import { notFound } from "next/navigation";
import { getSiteImages } from "@/lib/site-media";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CalculatorExperience } from "@/components/calculator/CalculatorExperience";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Calculator" });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export const revalidate = 300;

/** Cached page: shared links (?d=&t=&c=&n=) are read in the browser by CalculatorExperience. */
export default async function CalculatorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("calculator"))) notFound();
  return (
    <CalculatorExperience
      portraits={(await getSiteImages()).portraits}
      cover={(await getSiteImages()).pages.calculator}
      initial={{ date: "", time: "", cityId: null, name: "" }}
      initialCity={null}
    />
  );
}
