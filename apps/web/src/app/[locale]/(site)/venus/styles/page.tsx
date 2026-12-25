import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { StyleBook } from "@/components/venus/StyleBook";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "StyleBook" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /venus/styles (switch: Features › styleBook). */
export default async function StyleBookPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("venus-styles");
  if (!pageOn("/venus/styles", s.features, s.placeOff) || !(await sectionOn("venus"))) notFound();
  const names = await signNames();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <StyleBook {...names} looks={s.features.venusLooks !== false} />
      </div>
      <NextPages page="quiz" here="/venus/styles" />
    </>
  );
}
