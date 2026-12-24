import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Lookbook } from "@/components/venus/Lookbook";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppLookbook({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-lookbook");
  if (!pageOn("/hovapp/venus/lookbook", s.features, s.placeOff)) notFound();
  return <Lookbook locale={locale} app />;
}
