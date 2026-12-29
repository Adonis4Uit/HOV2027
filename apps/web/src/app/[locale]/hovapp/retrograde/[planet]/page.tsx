import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Retro } from "@/components/cycles/Retro";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { isRetro } from "@/lib/retro";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppRetroPlanet({ params }: { params: Promise<{ locale: string; planet: string }> }) {
  const { locale, planet } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-retrograde");
  if (!isRetro(planet) || !pageOn("/hovapp/retrograde", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  return <Retro app planet={planet} signsIn={signsIn} />;
}
