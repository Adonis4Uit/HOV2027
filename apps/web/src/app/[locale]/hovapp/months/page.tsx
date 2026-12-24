import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { TwelveMonths } from "@/components/mine/TwelveMonths";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppTwelveMonths({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-months");
  if (!s.sections.matrix || !pageOn("/hovapp/months", s.features, s.placeOff)) notFound();
  return <SiteDeck><TwelveMonths app page /></SiteDeck>;
}
