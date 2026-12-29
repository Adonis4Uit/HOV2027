import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { getFormatter } from "next-intl/server";
import { WeekSpread } from "@/components/tarot/WeekSpread";
import { SPREAD_TALK, weekSpreads } from "@/lib/week-spread";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppWeekSpread({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-week-spread");
  if (!pageOn("/hovapp/week-spread", s.features, s.placeOff)) notFound();
  const weeks = await weekSpreads(pickLang(locale), await getFormatter());
  return <SiteDeck><WeekSpread app list={weeks} talk={SPREAD_TALK && s.sections.community && s.features.weekQuestion !== false} /></SiteDeck>;
}
