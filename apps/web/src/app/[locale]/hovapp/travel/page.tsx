import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { TripMode } from "@/components/venus/TripMode";
import { tripCards } from "@/lib/brain/trip";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppTripMode({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-travel");
  if (!pageOn("/hovapp/travel", s.features, s.placeOff)) notFound();
  const [{ signsIn }, cards] = await Promise.all([signNames(), tripCards(locale)]);
  return <TripMode app signsIn={signsIn} cards={cards} pages={["/hovapp/cabin", "/hovapp/stains", "/hovapp/sos", "/hovapp/uniform"].filter((p) => pageOn(p, s.features, s.placeOff))} />;
}
