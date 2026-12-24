import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { StainAid } from "@/components/care/StainAid";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppStains({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-stains");
  if (!pageOn("/hovapp/stains", s.features, s.placeOff)) notFound();
  const t = await getTranslations("Stains");
  return (
    <div>
      <header className="mb-10"><h1 className="font-display text-[clamp(2.7rem,10vw,4rem)] leading-[0.95]">{t("title")}</h1><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p></header>
      <StainAid app />
    </div>
  );
}
