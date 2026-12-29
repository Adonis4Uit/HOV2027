import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { NineRibbon } from "@/components/cycles/NineRibbon";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppNineRibbon({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-nine");
  if (!pageOn("/hovapp/nine", s.features, s.placeOff)) notFound();
  return <SiteDeck><NineRibbon app /></SiteDeck>;
}
