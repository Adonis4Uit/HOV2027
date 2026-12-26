import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { AfterReading } from "@/components/mine/AfterReading";
import { HubTiles } from "@/components/ui/HubTiles";
import { oursIn } from "@/lib/brain/tarot-read";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "AfterReading" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /tarot/after: readings kept, asked about after a month (idea 25, switch «cameTrue»). */
export default async function AfterReadingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("reading-after");
  if (!s.sections.tarot || !pageOn("/tarot/after", s.features, s.placeOff)) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10"><SiteDeck><AfterReading ours={await oursIn(pickLang(locale))} /></SiteDeck></div>
      <HubTiles hub="numbers" here="/tarot/after" />
    </>
  );
}
