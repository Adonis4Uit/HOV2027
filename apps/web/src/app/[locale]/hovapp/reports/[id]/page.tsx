import { getTranslations, setRequestLocale } from "next-intl/server";
import { ReportView } from "@/components/reports/ReportView";
import { Link } from "@/i18n/navigation";
import { getUiMedia } from "@/lib/site-media";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";

/** HOV APP › one report (the member reads it with her own session: RLS). */
export default async function AppReport({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Reports");
  const [ui, { signs }, s] = await Promise.all([getUiMedia(), signNames(), getSettings()]);
  return (
    <div className="space-y-5">
      <Link href="/hovapp/reports" className="inline-flex min-h-11 items-center text-[11px] tracking-[0.2em] text-[color:var(--app-ink)]/60 uppercase">‹ {t("back")}</Link>
      <ReportView id={id} initial={null} app kicker={t("kicker")} banner={ui["report.banner"]} signs={signs} look={s.gen.look} />
    </div>
  );
}
