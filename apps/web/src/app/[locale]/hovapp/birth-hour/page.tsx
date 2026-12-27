import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { BirthHour } from "@/components/number-deep/BirthHour";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppBirthHour({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-birth-hour");
  if (!pageOn("/hovapp/birth-hour", s.features, s.placeOff)) notFound();
  return <SiteDeck><BirthHour app /></SiteDeck>;
}
