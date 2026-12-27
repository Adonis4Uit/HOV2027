import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MonthNew } from "@/components/mine/MonthNew";
import { freshThings } from "@/lib/month-new";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppMonthNew({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-new");
  if (!pageOn("/hovapp/new", s.features, s.placeOff)) notFound();
  const tiles = (await getTranslations("Hub")).raw("t") as Record<string, { n?: string; d?: string }>;
  return <MonthNew all={freshThings(s, pickLang(locale), tiles, true)} app />;
}
