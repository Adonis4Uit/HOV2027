import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { DeckMatch } from "@/components/tarot/DeckMatch";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "DeckMatch" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /tarot/match (switch: Features › deckMatch). */
export default async function DeckMatchPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("tarot-match");
  if (!pageOn("/tarot/match", s.features, s.placeOff) || !(await sectionOn("tarot"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SiteDeck><DeckMatch /></SiteDeck>
      </div>
      <NextPages page="quiz" here="/tarot/match" />
    </>
  );
}
