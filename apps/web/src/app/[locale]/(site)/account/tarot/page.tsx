import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { CardsYearNow } from "@/components/tarot/CardsYear";
import { MyTarot } from "@/components/mine/MyTarot";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

/** N91: every reading of the cards made on the site (switch «tarotLog»). */
export default async function TarotLogPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [s, { signs }] = await Promise.all([getSettings("acc-tarot"), signNames()]);
  if (!s.sections.tarot || !pageOn("/account/tarot", s.features, s.placeOff)) notFound();
  return <SiteDeck><MyTarot rooms={s.tarotRooms} signs={signs} gates={s.appPlans.gates} /><CardsYearNow className="mt-20 md:mt-28" /></SiteDeck>;
}
