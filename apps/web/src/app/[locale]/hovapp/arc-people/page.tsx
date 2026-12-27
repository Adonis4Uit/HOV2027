import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { ArcPeople } from "@/components/matrix-deep/ArcPeople";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppArcPeople({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-arc-people");
  if (!pageOn("/hovapp/arc-people", s.features, s.placeOff)) notFound();
  return <SiteDeck><ArcPeople app /></SiteDeck>;
}
