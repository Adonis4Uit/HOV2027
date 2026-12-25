import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { OneLine } from "@/components/oracle/OneLine";
import { warsawIso } from "@/lib/sky-sentence";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "SkyLineDay" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /astrology/one-line (switch: Features › skyOneLine). */
export default async function OneLinePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("astrology-one-line");
  if (!pageOn("/astrology/one-line", s.features, s.placeOff) || !(await sectionOn("astrology"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <OneLine first={warsawIso()} own={s.skyLines.own} />
      </div>
      <NextPages page="quiz" here="/astrology/one-line" />
    </>
  );
}
