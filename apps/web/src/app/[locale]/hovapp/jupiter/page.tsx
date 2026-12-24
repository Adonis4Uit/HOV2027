import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { JupiterYear } from "@/components/cycles/JupiterYear";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppJupiterYear({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-jupiter");
  if (!pageOn("/hovapp/jupiter", s.features, s.placeOff)) notFound();
  return <JupiterYear app />;
}
