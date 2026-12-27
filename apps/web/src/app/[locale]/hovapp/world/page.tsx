import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { WorldMap } from "@/components/cycles/WorldMap";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppWorldMap({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-world");
  if (!pageOn("/hovapp/world", s.features, s.placeOff)) notFound();
  return <WorldMap app />;
}
