import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { FivePieces } from "@/components/venus/FivePieces";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppFivePieces({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-five-pieces");
  if (!pageOn("/hovapp/five-pieces", s.features, s.placeOff)) notFound();
  const [names, d] = await Promise.all([signNames(), sheetData(locale)]);
  return <FivePieces app lang={pickLang(locale)} {...names} {...d} />;
}
