import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Evening } from "@/components/cycles/Evening";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppEvening({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-evening");
  if (!pageOn("/hovapp/evening", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  return <Evening app signsIn={signsIn} />;
}
