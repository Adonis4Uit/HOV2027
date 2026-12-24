import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppRelated } from "@/components/hovapp/AppExplore";
import { AppSky } from "@/components/hovapp/AppSky";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { getSettings } from "@/lib/settings";

/** HOV APP › The sky: clock, planetarium, evening star, houses, constellation, seasons, retrogrades and the game. */
export default async function AppSkyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if ((await getSettings("app-sky")).features.appSky === false) notFound();
  const t = await getTranslations("AppSky");
  return (
    <div className="space-y-6">
      <AppHead kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <AppSky />
      <AppRelated cats={["sky", "style"]} here="/hovapp/sky" />
    </div>
  );
}
