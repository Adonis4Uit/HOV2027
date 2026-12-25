import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { BuyOrNot } from "@/components/oracle/BuyOrNot";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppBuyOrNot({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-buy");
  if (!pageOn("/hovapp/buy", s.features, s.placeOff)) notFound();
  return <SiteDeck><BuyOrNot app /></SiteDeck>;
}
