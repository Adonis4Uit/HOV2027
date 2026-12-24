import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { TransitDiary } from "@/components/cycles/TransitDiary";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppTransitDiary({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-transits");
  if (!pageOn("/hovapp/transits", s.features, s.placeOff)) notFound();
  return <TransitDiary app />;
}
