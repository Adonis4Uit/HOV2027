import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { pairSays, PairView, readPair } from "@/components/tarot/PairView";
import { NextPages } from "@/components/ui/NextPages";
import { getOracleHelpers } from "@/lib/oracle";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 86400;

export async function generateMetadata({ params }: { params: Promise<{ locale: string; pair: string }> }): Promise<Metadata> {
  const { locale, pair } = await params, p = readPair(pair);
  if (!p) return {};
  const o = await getOracleHelpers(), l = pickLang(locale);
  return pageMeta(`${o.arcanum(p[0]).full[l]} · ${o.arcanum(p[1]).full[l]} · House of Venus`, pairSays(p[0], p[1], l), locale);
}

/** One pair of the book (H9, switch «pairPages»): /tarot/pairs/6-19. */
export default async function OnePair({ params }: { params: Promise<{ locale: string; pair: string }> }) {
  const { locale, pair } = await params, p = readPair(pair);
  setRequestLocale(locale);
  const s = await getSettings("tarot-pairs");
  if (!p || !pageOn("/tarot/pairs", s.features, s.placeOff) || !(await sectionOn("tarot"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10"><SiteDeck><PairView a={p[0]} b={p[1]} lang={pickLang(locale)} /></SiteDeck></div>
      <NextPages page="quiz" here="/tarot/pairs" />
    </>
  );
}
