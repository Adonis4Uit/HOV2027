import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { AppRelated } from "@/components/hovapp/AppExplore";
import { SolarReturn } from "@/components/hovapp/extras/SolarReturn";

/** HOV APP › Solar return. */
export default async function AppSolar({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Extras.solar");
  return (
    <div className="space-y-6">
      <AppHead kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <SolarReturn />
      <AppRelated cats={["sky", "style"]} here="/hovapp/solar" />
    </div>
  );
}
