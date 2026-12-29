import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { MonthStory } from "@/components/shop/MonthStory";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export default async function AppMonth({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ m?: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const s = await getSettings("app-piece-month"), { now, past } = s.pieceMonth, id = (await searchParams).m, one = (id && past.find((x) => x.id === id)) || now;
  if (!one || !s.shopEnabled || !pageOn("/hovapp/piece-month", s.features, s.placeOff)) notFound();
  return <MonthStory app m={one} past={[...(now && now.id !== one.id ? [now] : []), ...past.filter((x) => x.id !== one.id)]} />;
}
