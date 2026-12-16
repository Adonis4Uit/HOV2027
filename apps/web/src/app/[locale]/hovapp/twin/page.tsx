import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { VenusTwin } from "@/components/hovapp/extras/VenusTwin";

/** HOV APP › Venus twins. */
export default async function AppTwin({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Extras.twin");
  return (
    <div className="space-y-6">
      <AppHead kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <VenusTwin />
    </div>
  );
}
