import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { HourFinder } from "@/components/cycles/HourFinder";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppHourFinder({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-hour-finder");
  if (!pageOn("/hovapp/hour-finder", s.features, s.placeOff)) notFound();
  const { signs } = await signNames();
  return <HourFinder app signs={signs} />;
}
