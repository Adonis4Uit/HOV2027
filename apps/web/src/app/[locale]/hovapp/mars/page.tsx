import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { MarsIn } from "@/components/cycles/MarsIn";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppMarsIn({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-mars");
  if (!pageOn("/hovapp/mars", s.features, s.placeOff)) notFound();
  const { signs, signsIn } = await signNames();
  return <MarsIn app signs={signs} signsIn={signsIn} pair={pageOn("/hovapp/venus-mars", s.features, s.placeOff)} />;
}
