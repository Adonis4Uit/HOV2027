import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Generations } from "@/components/cycles/Generations";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppGenerations({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-generations");
  if (!pageOn("/hovapp/generations", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  return <Generations app signsIn={signsIn} />;
}
