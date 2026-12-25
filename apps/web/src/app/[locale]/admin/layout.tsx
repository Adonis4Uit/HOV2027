import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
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
  // The dashboard opens in the language chosen in the profile (English unless another was chosen).
  const preferred = ["pl", "en", "it"].includes(profile?.locale) ? profile!.locale : "en";
  if (preferred !== locale) return redirect({ href: "/admin", locale: preferred });
  const st = await getSettings();
  const { sections, names, off, bound, isSuper, shared, mine } = await getAdminNav();
  // The AI helper exists only with the AI total, the AI in the dashboard and its own switch on.
  const aiHelp = !isScopeRole(role) && st.ai.on !== false && st.ai.adminSite !== false && st.features.aiHelper !== false && (!bound || !off.includes("ai"));
  return (
    <AdminShell desk={st.features.adminDesk !== false} notices={st.notices} sections={sections} hidden={isSuper && !bound ? off : []} blocked={bound ? off : []} cfg={mine ?? shared} d={{ nav: names, roles: d.roles, brand: d.brand, backToSite: d.backToSite }} lang={lang} user={{ name: profile?.full_name ?? user.email ?? "", role: (profile as { super?: boolean } | null)?.super ? "super" : role }}>
      {children}
      <ScrollHintsCore peek={false} />
      {aiHelp && <AdminAiHelper />}
    </AdminShell>
  );
}
