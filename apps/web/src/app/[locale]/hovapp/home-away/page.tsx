import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { HomeAway } from "@/components/cycles/HomeAway";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppHomeAway({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-home-away");
  if (!pageOn("/hovapp/home-away", s.features, s.placeOff)) notFound();
  const { signsIn, signs } = await signNames();
  return <HomeAway app signsIn={signsIn} signs={signs} />;
}
