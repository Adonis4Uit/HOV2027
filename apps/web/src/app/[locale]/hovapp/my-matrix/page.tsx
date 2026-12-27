import { setRequestLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { DayPoint } from "@/components/matrix-deep/DayPoint";
import { MyMatrix } from "@/components/mine/MyMatrix";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppMyMatrix({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [s, t] = await Promise.all([getSettings("app-my-matrix"), getTranslations("Side.mine")]), { matrix, numerology } = s.sections;
  if (!(matrix || numerology) || !pageOn("/hovapp/my-matrix", s.features, s.placeOff)) notFound();
  return (
    <div>
      <header className="mb-9"><h1 className="font-display text-[clamp(2.7rem,10vw,4rem)] leading-[0.95] text-balance">{t("title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header>
      <SiteDeck><DayPoint app className="mb-10" /><MyMatrix rooms={s.readingRooms} matrix={matrix} numbers={numerology} gates={s.appPlans.gates} app /></SiteDeck>
    </div>
  );
}
