import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Returns } from "@/components/cycles/Returns";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppReturns({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-returns");
  if (!pageOn("/hovapp/returns", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  return <Returns app signsIn={signsIn} />;
}
