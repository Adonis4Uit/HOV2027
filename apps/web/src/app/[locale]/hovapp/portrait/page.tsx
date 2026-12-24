import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { FindHour, Pillars } from "@/components/portrait/Pillars";
import { Portrait } from "@/components/portrait/Portrait";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";

export const revalidate = 3600;
export default async function AppPortrait({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-portrait");
  if (!pageOn("/hovapp/portrait", s.features, s.placeOff)) notFound();
  const [{ signs, signsIn }, d] = await Promise.all([signNames(), sheetData(locale)]);
  return <div className="space-y-16"><Portrait app data={{ signs, signsIn, traits: d.traits, pics: d.pics }} /><Pillars app /><FindHour app /></div>;
}
