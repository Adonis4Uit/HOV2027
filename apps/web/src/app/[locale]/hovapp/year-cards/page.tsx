import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { YearCards } from "@/components/oracle/YearCards";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppYearCards({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-year-cards");
  if (!pageOn("/hovapp/year-cards", s.features, s.placeOff)) notFound();
  return <SiteDeck><YearCards app /></SiteDeck>;
}
