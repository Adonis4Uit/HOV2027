import { ControlStrip } from "@/components/admin/control/ControlStrip";
import { DraftPill } from "@/components/admin/DraftPill";
import { draftOn, draftRows } from "@/lib/drafts";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { SiteUiProvider } from "@/components/ui/SiteUi";
import { tintsOf } from "@/lib/venus-traits-server";
import { AdminPhrases } from "@/components/admin/AdminPhrases";
import { AdminShell } from "@/components/admin/AdminShell";
import { ScrollHintsCore } from "@/components/layout/ScrollHints";
import { AdminAiHelper } from "@/components/admin/AdminAiHelper";
import { redirect } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { getAdminNav } from "@/lib/admin-nav-server";
import { getSettings } from "@/lib/settings";
import { isScopeRole } from "@/lib/team";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Studio · House of Venus", robots: { index: false, follow: false } };

export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user, profile, role, d, lang } = await getAdmin();
  if (!user) return redirect({ href: "/login?next=/admin", locale });
  if (role === "customer") return redirect({ href: "/account", locale });
  // The administration is only for administrators (N90): everybody else of the team has a panel of her own.
  if (role !== "admin") return redirect({ href: "/desk", locale });
  const st = await getSettings();
  const { sections, names, off, bound, isSuper, shared, mine, favs, combos, phrases } = await getAdminNav();
  // The AI helper exists only with the AI total, the AI in the dashboard and its own switch on.
  const aiHelp = !isScopeRole(role) && st.ai.on !== false && st.ai.adminSite !== false && st.features.aiHelper !== false && (!bound || !off.includes("ai"));
  return (
    <SiteUiProvider value={{ pay: st.pay, tints: tintsOf(st.venusTraits), zodiacStyle: st.zodiacStyle, sections: st.sections, mobileNav: st.mobileNav, features: st.features, delicate: st.delicate }}>
    <AdminShell desk={st.features.adminDesk !== false} notices={st.notices} sections={sections} hidden={isSuper && !bound ? off : []} blocked={bound ? off : []} cfg={mine ?? shared} d={{ nav: names, roles: d.roles, brand: d.brand, backToSite: d.backToSite }} lang={lang} favs={favs} combos={combos} help={st.features.pageHelp !== false} shortcuts={st.features.adminCombos !== false} user={{ id: user.id, name: profile?.full_name ?? user.email ?? "", role: (profile as { super?: boolean } | null)?.super ? "super" : role }}>
      {role === "admin" && (await draftOn()) && <DraftPill strip n={(await draftRows()).length} />}
      <ControlStrip e={st.emergency} caps={st.aiCaps} />
      {children}
      <ScrollHintsCore peek={false} />
      {st.features.adminPhrases !== false && <AdminPhrases uid={user.id} first={phrases} lang={lang as "pl" | "en" | "it"} />}
      {aiHelp && <AdminAiHelper />}
    </AdminShell>
    </SiteUiProvider>
  );
}
