import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { NumberChart } from "@/components/number-deep/NumberChart";
import { numDeepIn } from "@/lib/brain/number-deep";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppNumberChart({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-number-chart");
  if (!pageOn("/hovapp/number-chart", s.features, s.placeOff)) notFound();
  return <SiteDeck><NumberChart texts={await numDeepIn(pickLang(locale), ["mat", "phase", "debt", "master", "first", "vow", "talk", "chief", "sys", "cmp", "work", "cash", "again", "voice", "elem", "esky"], ["is", "make", "soul", "mask", "gift", "year", "work"], true)} app /></SiteDeck>;
}
