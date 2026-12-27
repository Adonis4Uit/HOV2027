import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { MissingWear } from "@/components/number-deep/MissingWear";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppMissingWear({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-missing-number");
  if (!pageOn("/hovapp/missing-number", s.features, s.placeOff)) notFound();
  return <SiteDeck><MissingWear app /></SiteDeck>;
}
