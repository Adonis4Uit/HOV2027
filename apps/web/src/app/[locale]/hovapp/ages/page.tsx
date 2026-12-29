import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { classicPatches, classicWith } from "@/lib/brain/tarot-read";
import { ThreeAges } from "@/components/tarot/ThreeAges";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppThreeAges({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-ages");
  if (!pageOn("/hovapp/ages", s.features, s.placeOff)) notFound();
  const lang = pickLang(locale), cp = await classicPatches(), now = Object.fromEntries(Array.from({ length: 22 }, (_, i) => [i + 1, classicWith(i + 1, lang, cp[String(i + 1)]).up]));
  return <SiteDeck><ThreeAges app now={now} /></SiteDeck>;
}
