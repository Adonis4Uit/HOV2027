import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { ArcLetter } from "@/components/matrix-deep/ArcLetter";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppArcLetter({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-arc-letter");
  if (!pageOn("/hovapp/arc-letter", s.features, s.placeOff)) notFound();
  return <SiteDeck><ArcLetter app /></SiteDeck>;
}
