import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { HomeNumber } from "@/components/numbers/HomeNumber";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppHomeNumber({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-homeNumber");
  if (!pageOn("/hovapp/home-number", s.features, s.placeOff)) notFound();
  return <HomeNumber app />;
}
