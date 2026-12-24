import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { BirthFlower } from "@/components/cycles/BirthFlower";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppBirthFlower({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-flower");
  if (!pageOn("/hovapp/flower", s.features, s.placeOff)) notFound();
  return <BirthFlower app />;
}
