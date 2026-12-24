import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Tonight } from "@/components/cycles/Tonight";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppTonight({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-tonight");
  if (!pageOn("/hovapp/tonight", s.features, s.placeOff)) notFound();
  return <Tonight app />;
}
