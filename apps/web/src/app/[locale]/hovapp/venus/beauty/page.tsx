import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { BeautyIndex } from "@/components/venus/VenusBeauty";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppBeauty({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-beauty");
  if (!pageOn("/hovapp/venus/beauty", s.features, s.placeOff)) notFound();
  return <BeautyIndex locale={locale} app />;
}
