import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CabinCase } from "@/components/venus/CabinCase";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";

export const revalidate = 3600;
export default async function AppCabinCase({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-cabin");
  if (!pageOn("/hovapp/cabin", s.features, s.placeOff)) notFound();
  const [names, d] = await Promise.all([signNames(), sheetData(locale)]);
  return <CabinCase app {...names} {...d} suitcase={s.features.suitcase !== false} />;
}
