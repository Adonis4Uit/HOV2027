import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SunDegree } from "@/components/cycles/SunDegree";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppSunDegree({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-degree");
  if (!pageOn("/hovapp/degree", s.features, s.placeOff)) notFound();
  const { signs, signsIn } = await signNames();
  return <SunDegree app signs={signs} signsIn={signsIn} />;
}
