import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { SchoolIndex } from "@/components/venus/School";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";

type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "VenusSchool" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /venus/school (switch: Features › venusSchool). */
export default async function SchoolPage({ params }: P) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("venus-school");
  if (!pageOn("/venus/school", s.features, s.placeOff) || !(await sectionOn("venus"))) notFound();
  return <><div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10"><SchoolIndex /></div><NextPages page="quiz" here="/venus/school" /></>;
}
