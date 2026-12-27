import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { PlainPortrait } from "@/components/matrix-deep/PlainPortrait";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppPlainPortrait({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-plain-portrait");
  if (!pageOn("/hovapp/plain-portrait", s.features, s.placeOff)) notFound();
  return <SiteDeck><PlainPortrait app /></SiteDeck>;
}
