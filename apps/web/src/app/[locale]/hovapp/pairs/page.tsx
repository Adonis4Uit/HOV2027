import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { PairBook } from "@/components/tarot/PairBook";
import { togetherIn } from "@/lib/brain/tarot-lore";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppPairPages({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-pairs");
  if (!pageOn("/hovapp/pairs", s.features, s.placeOff)) notFound();
  const { pairs } = await togetherIn(pickLang(locale));
  return <SiteDeck><PairBook app pairs={pairs} /></SiteDeck>;
}
