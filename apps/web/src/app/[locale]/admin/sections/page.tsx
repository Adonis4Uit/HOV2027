import { TabIconSetPicker } from "@/components/admin/TabIconSetPicker";
import { setRequestLocale } from "next-intl/server";
import { BottomNavEditor } from "@/components/admin/BottomNavEditor";
import { PageLookEditor } from "@/components/admin/PageLookEditor";
import { AccountBlocksEditor } from "@/components/admin/AccountBlocksEditor";
import { NoAccess } from "@/components/admin/NoAccess";
import { SectionsManager } from "@/components/admin/SectionsManager";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings, savedSections } from "@/lib/settings";

export const dynamic = "force-dynamic";

// The words stay in this server file: a server page cannot call a function exported by a "use client" component
// (doing so was the "This page couldn't load" on this page).
const LEAD: Record<string, string> = {
  pl: "Włączaj i wyłączaj części strony. Wyłączona sekcja znika z menu i stopki, a jej strony zwracają 404.",
  en: "Switch parts of the site on and off. A section that is off disappears from menus and footer and its pages answer 404.",
  it: "Accendi e spegni le parti del sito. Una sezione spenta sparisce da menu e footer e le sue pagine rispondono 404.",
};

export default async function AdminSections({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("sections")) return <NoAccess text={d.common.noAccess} />;
  const s = await getSettings();
  return (
    <>
      <PageHead title={d.nav.sections} lead={LEAD[locale] ?? LEAD.en} />
      <SectionsManager
        initial={{ sections: await savedSections(), home: s.home, zodiacStyle: s.zodiacStyle, mobileNav: s.mobileNav, maintenance: s.maintenance, floatDock: s.floatDock, appPlans: s.appPlansSaved }}
        shopEnabled={s.shopEnabled}
        eurRate={s.fx.eur_pln}
        savedLabel={d.common.saved}
        errorLabel={d.common.error}
      />
      <div className="mt-6">
        <BottomNavEditor initial={s.bottomNav} mode={s.mobileNav} locale={locale} savedLabel={d.common.saved} errorLabel={d.common.error} />
        <PageLookEditor initial={s.pageLook} locale={locale} savedLabel={d.common.saved} errorLabel={d.common.error} />
        <AccountBlocksEditor initial={s.accountBlocks} locale={locale} savedLabel={d.common.saved} errorLabel={d.common.error} />
        <TabIconSetPicker initial={s.bottomIconSet} locale={locale} savedLabel={d.common.saved} />
      </div>
    </>
  );
}
