import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Sidereal } from "@/components/cycles/Sidereal";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppSidereal({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-sidereal");
  if (!pageOn("/hovapp/sidereal", s.features, s.placeOff)) notFound();
  const { signs } = await signNames();
  return <Sidereal app signs={signs} />;
}
