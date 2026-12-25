import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Uniform } from "@/components/venus/Uniform";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";

export const revalidate = 3600;
export default async function AppUniform({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-uniform");
  if (!pageOn("/hovapp/uniform", s.features, s.placeOff)) notFound();
  const [names, d] = await Promise.all([signNames(), sheetData(locale)]);
  return <Uniform app {...names} {...d} />;
}
