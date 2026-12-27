import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { MoonReturn } from "@/components/cycles/MoonReturn";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppMoonReturn({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-moon-return");
  if (!pageOn("/hovapp/moon-return", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  return <MoonReturn app signsIn={signsIn} />;
}
