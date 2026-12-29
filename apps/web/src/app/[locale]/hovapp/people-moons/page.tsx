import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { PeopleMoons } from "@/components/cycles/PeopleMoons";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppPeopleMoons({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-people-moons");
  if (!pageOn("/hovapp/people-moons", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  return <PeopleMoons app signsIn={signsIn} />;
}
