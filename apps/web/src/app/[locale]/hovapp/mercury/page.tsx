import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { MercuryIn } from "@/components/cycles/MercuryIn";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppMercuryIn({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-mercury");
  if (!pageOn("/hovapp/mercury", s.features, s.placeOff)) notFound();
  const { signs, signsIn } = await signNames();
  return <MercuryIn app signs={signs} signsIn={signsIn} />;
}
