import { setRequestLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { CardsYearNow } from "@/components/tarot/CardsYear";
import { MyTarot } from "@/components/mine/MyTarot";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppTarotLog({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [s, { signs }, t] = await Promise.all([getSettings("app-tarot"), signNames(), getTranslations("MyTarot")]);
  if (!s.sections.tarot || !pageOn("/hovapp/tarot", s.features, s.placeOff)) notFound();
  return (
    <div>
      <header className="mb-9"><h1 className="font-display text-[clamp(2.7rem,10vw,4rem)] leading-[0.95] text-balance">{t("title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header>
      <SiteDeck><MyTarot rooms={s.tarotRooms} signs={signs} gates={s.appPlans.gates} app /><CardsYearNow app className="mt-20" /></SiteDeck>
    </div>
  );
}
