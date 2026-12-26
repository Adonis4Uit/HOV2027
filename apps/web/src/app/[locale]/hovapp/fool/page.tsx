import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { FoolRoad } from "@/components/tarot/FoolRoad";
import { brainFix } from "@/lib/brain/fix";
import { foolRoad } from "@/lib/brain/tarot-fool";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppFoolRoad({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await brainFix();
  const s = await getSettings("app-fool");
  if (!pageOn("/hovapp/fool", s.features, s.placeOff)) notFound();
  return <SiteDeck><FoolRoad road={foolRoad(pickLang(locale))} app /></SiteDeck>;
}
