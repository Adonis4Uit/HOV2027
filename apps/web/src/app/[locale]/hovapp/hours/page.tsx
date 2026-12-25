import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { PlanetHours } from "@/components/astrology/PlanetHours";
import { hourLore } from "@/lib/brain/three-read";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppPlanetHours({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-hours");
  if (!pageOn("/hovapp/hours", s.features, s.placeOff)) notFound();
  return <PlanetHours app lore={await hourLore(locale)} />;
}
