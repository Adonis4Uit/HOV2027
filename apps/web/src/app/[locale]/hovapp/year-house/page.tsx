import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { YearHouse } from "@/components/cycles/YearHouse";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppYearHouse({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-year-house");
  if (!pageOn("/hovapp/year-house", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  return <YearHouse app signsIn={signsIn} />;
}
