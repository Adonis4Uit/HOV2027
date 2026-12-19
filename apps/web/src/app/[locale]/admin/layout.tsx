import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { AdminShell } from "@/components/admin/AdminShell";
import { ScrollHintsCore } from "@/components/layout/ScrollHints";
import { redirect } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { ACCESS } from "@/lib/admin-i18n";
import { getSettings } from "@/lib/settings";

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
  const sections = (Object.keys(ACCESS) as (keyof typeof ACCESS)[]).filter((s) => role === "admin" || (ACCESS[s] as string[]).includes(role));
  return (
    <AdminShell notices={(await getSettings()).notices} sections={sections} d={{ nav: d.nav, roles: d.roles, brand: d.brand, backToSite: d.backToSite }} lang={lang} user={{ name: profile?.full_name ?? user.email ?? "", role: (profile as { super?: boolean } | null)?.super ? "super" : role }}>
      {children}
      <ScrollHintsCore peek={false} />
    </AdminShell>
  );
}
