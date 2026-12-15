import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { SectionsManager, sectionsLead } from "@/components/admin/SectionsManager";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function AdminSections({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("sections")) return <NoAccess text={d.common.noAccess} />;
  const s = await getSettings();
  return (
    <>
      <PageHead title={d.nav.sections} lead={sectionsLead(locale)} />
      <SectionsManager
        initial={{ sections: s.sections, home: s.home, zodiacStyle: s.zodiacStyle, mobileNav: s.mobileNav, maintenance: s.maintenance, floatDock: s.floatDock, appPlans: s.appPlans }}
        shopEnabled={s.shopEnabled}
        savedLabel={d.common.saved}
        errorLabel={d.common.error}
      />
    </>
  );
}
