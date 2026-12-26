import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { YouCards } from "@/components/tarot/YouCards";
import { NextPages } from "@/components/ui/NextPages";
import { brainFix } from "@/lib/brain/fix";
import { youIn } from "@/lib/brain/tarot-you";
import { signNames } from "@/lib/i18n-helpers";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "YouCards" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /tarot/you (switch: Features › youCards). */
export default async function YouCardsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await brainFix();
  const s = await getSettings("tarot-you");
  if (!pageOn("/tarot/you", s.features, s.placeOff) || !(await sectionOn("tarot"))) notFound();
  const { signs } = await signNames();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10">
        <SiteDeck><YouCards texts={youIn(pickLang(locale))} signs={signs} /></SiteDeck>
      </div>
      <NextPages page="quiz" here="/tarot/you" />
    </>
  );
}
