import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { MoodBoards } from "@/components/hovapp/extras/MoodBoards";

/** HOV APP › Mood boards. */
export default async function AppBoards({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Extras.boards");
  return (
    <div className="space-y-6">
      <AppHead kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <MoodBoards />
    </div>
  );
}
