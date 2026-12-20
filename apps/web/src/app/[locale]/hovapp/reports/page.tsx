import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { ReportShop } from "@/components/reports/ReportShop";
import { MyAppReports } from "@/components/reports/MyAppReports";
import { genList } from "@/lib/gen";
import { getSettings } from "@/lib/settings";
import { notFound } from "next/navigation";

/** HOV APP › Reports: the same AI reports of the site, paid in Venus Point (or by transfer). */
export default async function AppReports({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Reports");
  const st = await getSettings();
  // AI total off (or the generators off): the reports do not exist in the app either.
  if (st.features.aiReports === false) notFound();
  const g = st.gen;
  return (
    <div className="space-y-6">
      <AppHead kicker={t("kicker")} title={t("title")} lead={t("lead")} />
      <MyAppReports />
      <ReportShop items={genList(g, "app")} app launch={g.launch} compact />
    </div>
  );
}
