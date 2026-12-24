import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { EmptyHouses } from "@/components/cycles/EmptyHouses";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppEmptyHouses({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-empty");
  if (!pageOn("/hovapp/empty", s.features, s.placeOff)) notFound();
  const { signs } = await signNames();
  return <EmptyHouses app signs={signs} />;
}
