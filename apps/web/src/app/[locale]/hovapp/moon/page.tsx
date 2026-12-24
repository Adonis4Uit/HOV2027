import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { MoonMine } from "@/components/cycles/MoonMine";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppMoonMine({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-moon");
  if (!pageOn("/hovapp/moon", s.features, s.placeOff)) notFound();
  const { signs, signsIn } = await signNames();
  return <MoonMine app signs={signs} signsIn={signsIn} />;
}
