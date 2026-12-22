import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { LifeDiary } from "@/components/hovapp/extras/LifeDiary";
import { CardDiary } from "@/components/hovapp/extras/CardDiary";

/** HOV APP › Card diary. */
export default async function AppDiary({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Extras.diary");
  return (
    <div className="space-y-6">
      <AppHead kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <CardDiary />
      <LifeDiary />
    </div>
  );
}
