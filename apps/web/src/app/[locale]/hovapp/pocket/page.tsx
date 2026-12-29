import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Pocket } from "@/components/mine/Pocket";
import { Opening } from "@/components/mine/kit";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
/** HOV APP › In the pocket (H44): the card of the day, the last texts and the passport, also without a network. */
export default async function AppPocket({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-pocket");
  if (!pageOn("/hovapp/pocket", s.features, s.placeOff)) notFound();
  const t = await getTranslations("Pocket");
  return <SiteDeck><div className="space-y-12"><Opening pic="tile.offline" title={t("title")} lead={t("lead")} /><Pocket /></div></SiteDeck>;
}
