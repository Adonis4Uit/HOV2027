import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SunDegree } from "@/components/cycles/SunDegree";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppOneDegree({ params }: { params: Promise<{ locale: string; n: string }> }) {
  const { locale, n } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-degree");
  const k = Number(n);
  if (!Number.isInteger(k) || k < 1 || k > 360 || !pageOn("/hovapp/degree", s.features, s.placeOff)) notFound();
  const { signs, signsIn } = await signNames();
  return <SunDegree app n={k} signs={signs} signsIn={signsIn} />;
}
