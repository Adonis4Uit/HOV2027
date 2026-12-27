import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { CardPhotos } from "@/components/tarot/CardPhotos";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppCardPhotos({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-memories");
  if (!pageOn("/hovapp/memories", s.features, s.placeOff)) notFound();
  return <SiteDeck><CardPhotos app /></SiteDeck>;
}
