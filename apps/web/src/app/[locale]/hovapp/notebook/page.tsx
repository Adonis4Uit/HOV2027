import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { CardNotebook } from "@/components/tarot/CardNotebook";
import { oursIn } from "@/lib/brain/tarot-read";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
export default async function AppCardNotebook({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-notebook");
  if (!pageOn("/hovapp/notebook", s.features, s.placeOff)) notFound();
  return <SiteDeck><CardNotebook ours={await oursIn(pickLang(locale))} app /></SiteDeck>;
}
