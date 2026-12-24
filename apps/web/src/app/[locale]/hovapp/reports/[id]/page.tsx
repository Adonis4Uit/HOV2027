import { genEta } from "@/lib/gen";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ReportView } from "@/components/reports/ReportView";
import { Link } from "@/i18n/navigation";
import { getSiteImages, getUiMedia } from "@/lib/site-media";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";

/** HOV APP › one report (the member reads it with her own session: RLS). */
export default async function AppReport({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Reports");
  const [ui, { signs }, s, imgs] = await Promise.all([getUiMedia(), signNames(), getSettings("app-report"), getSiteImages()]);
  // The order is read in the browser (member's session): the small pictures are worked out there from these sources.
  const emblems = Object.fromEntries(Object.entries(imgs.emblems).map(([k, v]) => [k, typeof v === "string" ? v : v.src]));
  // Admin › Extra / HOV APP › Features: the new report with the small pictures, or the old one with the text only.
  const small = s.features.appReportPics !== false;
  return (
    <div className="space-y-5">
      <Link href="/hovapp/reports" className="inline-flex min-h-11 items-center text-[11px] tracking-[0.2em] text-[color:var(--app-ink)]/60 uppercase">‹ {t("back")}</Link>
      <ReportView askCost={s.appPlans.gates["ask.report"]?.cost ?? 1} curtain={s.features.reportCurtain !== false} eta={genEta(s.gen)} id={id} initial={null} app kicker={t("kicker")} banner={ui["report.banner"]} signs={signs} look={small ? s.gen.look : { ...s.gen.look, inText: false }} arts={Object.fromEntries(Object.entries(s.gen.products).map(([k, p]) => [k, p.image || p.icon || ""]).filter(([, v]) => v))} picSrc={small && s.gen.look.inText ? { ui, emblems } : undefined} />
    </div>
  );
}
