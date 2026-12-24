import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { SeasonSpread } from "@/components/mine/SeasonSpread";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppSeasonSpread({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-season");
  if (!s.sections.tarot || !pageOn("/hovapp/season", s.features, s.placeOff)) notFound();
  return <SiteDeck><SeasonSpread app /></SiteDeck>;
}
