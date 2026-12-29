import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { YearCodePage } from "@/components/arcstyle/YearCode";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "YearCode" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /matrix/year-code (switch: Features › yearCode). */
export default async function YearCodePageSite({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("matrix-year-code");
  if (!pageOn("/matrix/year-code", s.features, s.placeOff) || !(await sectionOn("matrix"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10"><SiteDeck><YearCodePage payment={s.payment} free={s.style.free.years} /></SiteDeck></div>
      <NextPages page="quiz" here="/matrix/year-code" />
    </>
  );
}
