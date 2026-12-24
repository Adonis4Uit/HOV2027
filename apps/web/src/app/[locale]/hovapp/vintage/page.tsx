import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { VintageGuide } from "@/components/journal/VintageGuide";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { vintageProps } from "@/lib/vintage-page";

export const revalidate = 3600;
export default async function AppVintage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-vintage");
  if (!s.sections.journal || !pageOn("/hovapp/vintage", s.features, s.placeOff)) notFound();
  return <VintageGuide app {...await vintageProps(s.vintagePlaces, locale)} />;
}
