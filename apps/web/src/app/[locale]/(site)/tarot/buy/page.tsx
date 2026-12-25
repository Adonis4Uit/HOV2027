import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { BuyOrNot } from "@/components/oracle/BuyOrNot";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "BuyOrNot" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /tarot/buy (switch: Features › buyOrNot). */
export default async function BuyOrNotPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("tarot-buy");
  if (!pageOn("/tarot/buy", s.features, s.placeOff) || !(await sectionOn("tarot"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SiteDeck><BuyOrNot /></SiteDeck>
      </div>
      <NextPages page="quiz" here="/tarot/buy" />
    </>
  );
}
