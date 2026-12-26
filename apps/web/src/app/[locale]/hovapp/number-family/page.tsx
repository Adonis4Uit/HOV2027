import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { NumberFamily } from "@/components/number-deep/NumberFamily";
import { numDeepIn } from "@/lib/brain/number-deep";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppNumberFamily({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-number-family");
  if (!pageOn("/hovapp/number-family", s.features, s.placeOff)) notFound();
  return <SiteDeck><NumberFamily texts={await numDeepIn(pickLang(locale), ["fam"], ["is"], true)} app /></SiteDeck>;
}
