import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { LooksIndex } from "@/components/venus/VenusLooks";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppLooks({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-looks");
  if (!pageOn("/hovapp/venus/looks", s.features, s.placeOff)) notFound();
  return <LooksIndex locale={locale} app />;
}
