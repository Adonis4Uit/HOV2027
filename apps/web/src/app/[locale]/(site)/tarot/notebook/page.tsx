import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { CardNotebook } from "@/components/tarot/CardNotebook";
import { NextPages } from "@/components/ui/NextPages";
import { oursIn } from "@/lib/brain/tarot-read";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "CardNotebook" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /tarot/notebook (switch: Features › cardNotebook). */
export default async function CardNotebookPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("tarot-notebook");
  if (!pageOn("/tarot/notebook", s.features, s.placeOff) || !(await sectionOn("tarot"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SiteDeck><CardNotebook ours={await oursIn(pickLang(locale))} /></SiteDeck>
      </div>
      <NextPages page="quiz" here="/tarot/notebook" />
    </>
  );
}
