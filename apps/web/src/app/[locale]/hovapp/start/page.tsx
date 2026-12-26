import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { StartHere } from "@/components/start/StartHere";
import { startPages } from "@/lib/start-pages";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppStart({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-start");
  if (!pageOn("/hovapp/start", s.features, s.placeOff)) notFound();
  return <SiteDeck><StartHere pages={await startPages(true)} /></SiteDeck>;
}
