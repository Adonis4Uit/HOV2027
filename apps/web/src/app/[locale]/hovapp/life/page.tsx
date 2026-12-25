import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { LifeLine } from "@/components/cycles/LifeLine";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppLifeLine({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-life");
  if (!pageOn("/hovapp/life", s.features, s.placeOff)) notFound();
  return <LifeLine app />;
}
