import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { Lookbook } from "@/components/venus/Lookbook";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";

type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "VenusLooks" });
  return pageMeta(`${t("book.metaTitle")} · House of Venus`, t("book.lead"), locale);
}

/** /venus/lookbook (switch: Features › venusLooks). */
export default async function LookbookPage({ params }: P) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("venus-lookbook");
  if (!pageOn("/venus/lookbook", s.features, s.placeOff) || !(await sectionOn("venus"))) notFound();
  return <><div className="mx-auto max-w-[1440px] hov-x pt-6 md:pt-10"><Lookbook locale={locale} /></div><NextPages page="quiz" here="/venus/lookbook" /></>;
}
