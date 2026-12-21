import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { AppRelated } from "@/components/hovapp/AppExplore";
import { NatalWheel } from "@/components/hovapp/extras/NatalWheel";

/** HOV APP › Birth wheel. */
export default async function AppWheel({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Extras.wheel");
  return (
    <div className="space-y-6">
      <AppHead kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <NatalWheel />
      <AppRelated cats={["sky", "oracle"]} here="/hovapp/wheel" />
    </div>
  );
}
