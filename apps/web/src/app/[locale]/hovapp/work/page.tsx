import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { WorkVenus } from "@/components/venus/WorkVenus";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";

export const revalidate = 3600;
export default async function AppWorkVenus({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-work");
  if (!pageOn("/hovapp/work", s.features, s.placeOff)) notFound();
  const [names, d] = await Promise.all([signNames(), sheetData(locale)]);
  return <WorkVenus app {...names} {...d} />;
}
