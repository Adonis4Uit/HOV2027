import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Retro } from "@/components/cycles/Retro";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppRetro({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-retrograde");
  if (!pageOn("/hovapp/retrograde", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  return <Retro app planet="mercury" signsIn={signsIn} />;
}
