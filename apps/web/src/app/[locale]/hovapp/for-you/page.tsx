import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { GiftPage } from "@/components/book/GiftPage";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppForYou({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-for-you");
  if (!pageOn("/hovapp/for-you", s.features, s.placeOff)) notFound();
  return <SiteDeck><GiftPage rooms={s.readingRooms} app /></SiteDeck>;
}
