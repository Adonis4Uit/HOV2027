import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { NumberBaby } from "@/components/number-deep/NumberBaby";
import { numDeepIn } from "@/lib/brain/number-deep";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppNumberBaby({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-number-baby");
  if (!pageOn("/hovapp/number-baby", s.features, s.placeOff)) notFound();
  return <SiteDeck><NumberBaby texts={await numDeepIn(pickLang(locale), ["baby", "first"], ["is", "gift", "light"])} app /></SiteDeck>;
}
