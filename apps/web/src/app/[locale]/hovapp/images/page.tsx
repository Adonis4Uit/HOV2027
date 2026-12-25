import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ImageSpread } from "@/components/oracle/ImageSpread";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppImageSpread({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-images");
  if (!pageOn("/hovapp/images", s.features, s.placeOff)) notFound();
  return <ImageSpread app />;
}
