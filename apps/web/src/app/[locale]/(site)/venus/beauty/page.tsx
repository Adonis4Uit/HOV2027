import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { BeautyIndex } from "@/components/venus/VenusBeauty";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";

type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "VenusBeauty" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /venus/beauty (switch: Features › venusBeauty). */
export default async function BeautyPage({ params }: P) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("venus-beauty");
  if (!pageOn("/venus/beauty", s.features, s.placeOff) || !(await sectionOn("venus"))) notFound();
  return <><div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10"><BeautyIndex locale={locale} /></div><NextPages page="quiz" here="/venus/beauty" /></>;
}
