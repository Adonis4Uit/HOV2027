import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { WeekRecap } from "@/components/hovapp/extras/WeekRecap";
import { getSettings } from "@/lib/settings";

/** HOV APP › Your week. */
export default async function AppWeek({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if ((await getSettings()).features.weekRecap === false) notFound();
  const t = await getTranslations("WeekRecap");
  return <div className="space-y-6"><AppHead kicker={t("kicker")} title={t("title")} lead={t("lead")} /><WeekRecap /></div>;
}
