import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SunRisingPair } from "@/components/sunrising/PairPage";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pairOf } from "@/lib/sun-rising";

export const generateStaticParams = () => [];
export const revalidate = 3600;
export default async function AppPair({ params }: { params: Promise<{ locale: string; pair: string }> }) {
  const { locale, pair } = await params, p = pairOf(pair);
  if (!p) notFound();
  setRequestLocale(locale);
  const s = await getSettings("app-sun-rising");
  if (!pageOn("/hovapp/sun-rising", s.features, s.placeOff)) notFound();
  return <SunRisingPair app locale={locale} sun={p.sun} rising={p.rising} />;
}
