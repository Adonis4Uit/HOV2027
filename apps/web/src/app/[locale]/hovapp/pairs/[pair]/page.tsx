import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { PairView, readPair } from "@/components/tarot/PairView";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 86400;

/** One pair of the book (H9, switch «pairPages»): /hovapp/pairs/6-19. */
export default async function AppOnePair({ params }: { params: Promise<{ locale: string; pair: string }> }) {
  const { locale, pair } = await params, p = readPair(pair);
  setRequestLocale(locale);
  const s = await getSettings("app-pairs");
  if (!p || !pageOn("/hovapp/pairs", s.features, s.placeOff)) notFound();
  return <SiteDeck><PairView app a={p[0]} b={p[1]} lang={pickLang(locale)} /></SiteDeck>;
}
