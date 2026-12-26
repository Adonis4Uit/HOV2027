import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { NumberDreams } from "@/components/number-deep/NumberDreams";
import { numDeepIn } from "@/lib/brain/number-deep";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppNumberDreams({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-number-dreams");
  if (!pageOn("/hovapp/number-dreams", s.features, s.placeOff)) notFound();
  return <SiteDeck><NumberDreams texts={await numDeepIn(pickLang(locale), ["dream", "form", "link"], [])} app /></SiteDeck>;
}
