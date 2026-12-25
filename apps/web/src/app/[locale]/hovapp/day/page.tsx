import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { DayWhen } from "@/components/oracle/DayWhen";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppDayWhen({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-day");
  if (!pageOn("/hovapp/day", s.features, s.placeOff)) notFound();
  return <DayWhen app />;
}
