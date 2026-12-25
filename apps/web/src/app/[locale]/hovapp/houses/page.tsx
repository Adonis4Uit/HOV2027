import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HouseList } from "@/components/journal/HouseStories";
import { houseOfWeek } from "@/lib/why";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppHouses({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-houses");
  if (!s.sections.journal || !pageOn("/hovapp/houses", s.features, s.placeOff)) notFound();
  const t = await getTranslations("HouseStories");
  return (
    <div>
      <header className="mb-10"><h1 className="font-display text-[clamp(2.7rem,10vw,4rem)] leading-[0.95]">{t("title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header>
      <HouseList locale={locale} week={houseOfWeek(s.journalWeek)} app />
    </div>
  );
}
