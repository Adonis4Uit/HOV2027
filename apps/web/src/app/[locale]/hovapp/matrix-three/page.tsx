import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { ThreeTongues } from "@/components/matrix-deep/ThreeTongues";
import { deepIn } from "@/lib/brain/matrix-deep";
import { numDeepIn } from "@/lib/brain/number-deep";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppThreeTongues({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-matrix-three");
  if (!pageOn("/hovapp/matrix-three", s.features, s.placeOff)) notFound();
  return <SiteDeck><ThreeTongues texts={await deepIn(pickLang(locale), "days")} num={await numDeepIn(pickLang(locale), ["theme"], ["is", "gift"])} app /></SiteDeck>;
}
