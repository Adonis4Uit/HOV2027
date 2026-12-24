import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { VenusSheet } from "@/components/venus/VenusSheet";
import { signNames } from "@/lib/i18n-helpers";
import { sheetData } from "@/lib/venus-sheet";

export const revalidate = 3600;

/** HOV app › the style sheet of your Venus. */
export default async function AppSheet({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if ((await getSettings("app-sheet")).features.styleSheet === false) notFound();
  const [t, { signs, signsIn }, d] = await Promise.all([getTranslations("Sheet"), signNames(), sheetData(locale)]);
  return (
    <div>
      <header className="mb-7 text-center">
        <h1 className="font-display text-[clamp(2.2rem,8vw,3.4rem)] leading-[0.95]">{t("title")}</h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed opacity-70">{t("lead")}</p>
      </header>
      <VenusSheet app traits={d.traits} pics={d.pics} signs={signs} signsIn={signsIn} />
    </div>
  );
}
