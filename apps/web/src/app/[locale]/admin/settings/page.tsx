import { PayRuleCard } from "@/components/admin/PayRuleCard";
import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { SettingsForms } from "@/components/admin/SettingsForms";
import { TestLab } from "@/components/admin/TestLab";
import { TestMode } from "@/components/admin/TestMode";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export default async function AdminSettings({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed, role, profile, user } = await getAdmin();
  if (!allowed("settings")) return <NoAccess text={d.common.noAccess} />;
  const s = await getSettings();
  return (
    <>
      <PageHead title={d.settings.title} lead={d.settings.lead} />
      <SettingsForms s={s} d={d} />
      <div className="mt-6"><PayRuleCard rule={s.pay} /></div>
      <div className="mt-6">
        <TestMode scope="site" initial={s.testMode} locale={locale} myEmail={profile?.email ?? user?.email ?? ""} admin={role === "admin"} savedLabel={d.common.saved} errorLabel={d.common.error} />
      </div>
      {role === "admin" && (
        <div className="mt-6">
          <TestLab only="site" plans={{ monthly: s.appPlansSaved.monthly, yearly: s.appPlansSaved.yearly, packs: s.appPlansSaved.packs }} testMode={s.testMode} />
        </div>
      )}
    </>
  );
}
