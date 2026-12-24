import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { Saved } from "@/components/mine/Saved";
import { pageOn } from "@/lib/places";
import { savedArticles } from "@/lib/saved-articles";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppSaved({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-saved");
  if (!pageOn("/hovapp/saved", s.features, s.placeOff)) notFound();
  const [t, articles] = await Promise.all([getTranslations("Saved"), savedArticles(locale)]);
  return (
    <div>
      <header className="mb-9"><h1 className="font-display text-[clamp(2.7rem,10vw,4rem)] leading-[0.95]">{t("title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header>
      <SiteDeck><Saved articles={articles} app /></SiteDeck>
    </div>
  );
}
