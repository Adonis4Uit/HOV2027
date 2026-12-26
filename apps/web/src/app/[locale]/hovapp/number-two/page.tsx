import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { NumberTwo } from "@/components/number-deep/NumberTwo";
import { numDeepIn } from "@/lib/brain/number-deep";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppNumberTwo({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-number-two");
  if (!pageOn("/hovapp/number-two", s.features, s.placeOff)) notFound();
  return <SiteDeck><NumberTwo texts={await numDeepIn(pickLang(locale), ["two", "tune"], [], true)} app /></SiteDeck>;
}
