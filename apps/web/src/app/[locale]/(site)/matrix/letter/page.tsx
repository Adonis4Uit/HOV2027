import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { ArcLetter } from "@/components/matrix-deep/ArcLetter";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "ArcLetter" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /matrix/letter (switch: Features › arcLetter). */
export default async function ArcLetterPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("matrix-letter");
  if (!pageOn("/matrix/letter", s.features, s.placeOff) || !(await sectionOn("matrix"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SiteDeck><ArcLetter /></SiteDeck>
      </div>
      <NextPages page="quiz" here="/matrix/letter" />
    </>
  );
}
