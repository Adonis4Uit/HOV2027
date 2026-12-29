import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SkyMonth } from "@/components/cycles/SkyMonth";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppSkyMonth({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-sky-month");
  if (!pageOn("/hovapp/sky-month", s.features, s.placeOff)) notFound();
  return <SkyMonth app />;
}
