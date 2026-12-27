import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TwoMinutes } from "@/components/venus/TwoMinutes";
import { sheetData } from "@/lib/venus-sheet";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppTwoMinutes({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-two-minutes");
  if (!pageOn("/hovapp/two-minutes", s.features, s.placeOff)) notFound();
  const [t, { pics: p }] = await Promise.all([getTranslations("TwoMinutes"), sheetData(locale)]);
  return (
    <div>
      <header className="mb-10"><h1 className="font-display text-[clamp(2.7rem,10vw,4rem)] leading-[0.95] text-balance">{t("title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header>
      <TwoMinutes app pics={[p.libra.look, p.taurus.portrait, p.leo.look, p.capricorn.look, p.gemini.look, p.pisces.look, p.scorpio.still, p.cancer.look]} />
    </div>
  );
}
