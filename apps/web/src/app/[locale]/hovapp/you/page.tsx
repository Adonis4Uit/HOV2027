import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { YouCards } from "@/components/tarot/YouCards";
import { brainFix } from "@/lib/brain/fix";
import { youIn } from "@/lib/brain/tarot-you";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppYouCards({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await brainFix();
  const s = await getSettings("app-you");
  if (!pageOn("/hovapp/you", s.features, s.placeOff)) notFound();
  const { signs } = await signNames();
  return <SiteDeck><YouCards texts={youIn(pickLang(locale))} signs={signs} app /></SiteDeck>;
}
