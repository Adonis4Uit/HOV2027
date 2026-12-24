import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SeasonChange } from "@/components/venus/SeasonChange";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppSeasonChange({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-change");
  if (!pageOn("/hovapp/change", s.features, s.placeOff)) notFound();
  const { signs } = await signNames();
  return <SeasonChange app signs={signs} tradeIn={s.lab.tradein} stain={pageOn("/care/stains", s.features, s.placeOff)} />;
}
