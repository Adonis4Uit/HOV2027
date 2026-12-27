import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Together } from "@/components/astrology/Together";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppTogether({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-together");
  if (!pageOn("/hovapp/together", s.features, s.placeOff)) notFound();
  const [t, { signs, signsIn }] = await Promise.all([getTranslations("Together"), signNames()]);
  return (
    <div>
      <header className="mb-10"><h1 className="font-display text-[clamp(2.7rem,10vw,4rem)] leading-[0.95] text-balance">{t("title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header>
      <Together app signs={signs} signsIn={signsIn} links={{ dateNight: false, matrix: s.sections.matrix !== false }} />
    </div>
  );
}
