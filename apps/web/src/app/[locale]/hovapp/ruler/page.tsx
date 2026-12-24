import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ChartRuler } from "@/components/cycles/ChartRuler";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppChartRuler({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-ruler");
  if (!pageOn("/hovapp/ruler", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  return <ChartRuler app signsIn={signsIn} />;
}
