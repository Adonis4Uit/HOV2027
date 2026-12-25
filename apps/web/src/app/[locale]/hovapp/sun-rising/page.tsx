import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SunRisingHome } from "@/components/sunrising/PairPage";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppSunRising({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-sun-rising");
  if (!pageOn("/hovapp/sun-rising", s.features, s.placeOff)) notFound();
  return <SunRisingHome app locale={locale} />;
}
