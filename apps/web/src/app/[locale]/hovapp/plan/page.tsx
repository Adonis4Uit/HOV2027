import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { Plan30 } from "@/components/hovapp/extras/Plan30";

/** HOV APP › Thirty days of Venus. */
export default async function AppPlan30({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Plan30");
  return (
    <div className="space-y-6">
      <AppHead kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <Plan30 />
    </div>
  );
}
