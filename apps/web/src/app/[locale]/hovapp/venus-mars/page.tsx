import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { VenusMars } from "@/components/venus/VenusMars";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";

export const revalidate = 3600;
export default async function AppVenusMars({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-venus-mars");
  if (!pageOn("/hovapp/venus-mars", s.features, s.placeOff)) notFound();
  const [names, d] = await Promise.all([signNames(), sheetData(locale)]);
  return <VenusMars app {...names} {...d} marsPage={pageOn("/hovapp/mars", s.features, s.placeOff)} />;
}
