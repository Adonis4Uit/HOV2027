import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Lilith } from "@/components/cycles/Lilith";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppLilith({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-lilith");
  if (!pageOn("/hovapp/lilith", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  return <Lilith app signsIn={signsIn} />;
}
