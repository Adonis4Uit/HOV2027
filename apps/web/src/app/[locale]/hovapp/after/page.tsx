import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { AfterReading } from "@/components/mine/AfterReading";
import { oursIn } from "@/lib/brain/tarot-read";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppAfterReading({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-after");
  if (!s.sections.tarot || !pageOn("/hovapp/after", s.features, s.placeOff)) notFound();
  return <SiteDeck><AfterReading app ours={await oursIn(pickLang(locale))} /></SiteDeck>;
}
