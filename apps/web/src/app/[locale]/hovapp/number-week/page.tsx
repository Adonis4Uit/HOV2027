import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { NumberWeek } from "@/components/number-deep/NumberWeek";
import { numDeepIn } from "@/lib/brain/number-deep";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppNumberWeek({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-number-week");
  if (!pageOn("/hovapp/number-week", s.features, s.placeOff)) notFound();
  return <SiteDeck><NumberWeek texts={await numDeepIn(pickLang(locale), ["day"], [])} app /></SiteDeck>;
}
