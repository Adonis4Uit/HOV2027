import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { StyleCourse } from "@/components/hovapp/extras/StyleCourse";

/** HOV APP › Mini course "Astrology of style". */
export default async function AppCourse({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Extras.course");
  return (
    <div className="space-y-6">
      <AppHead kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <StyleCourse />
    </div>
  );
}
