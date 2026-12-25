import { setRequestLocale } from "next-intl/server";
import { MasterOptions } from "@/components/admin/MasterOptions";
import { redirect } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { ACCESS } from "@/lib/admin-i18n";
import { getMaster } from "@/lib/master";

export const dynamic = "force-dynamic";

/** Master options: only the super admin account (profiles.super) reaches this page. */
export default async function MasterPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user, profile, d } = await getAdmin();
  if (!user || !(profile as { super?: boolean } | null)?.super) return redirect({ href: "/admin", locale });
  const m = await getMaster();
  const sections = Object.keys(ACCESS).filter((s) => s !== "overview" && s !== "master");
  return <MasterOptions initial={m} sections={sections.map((s) => ({ k: s, name: (d.nav as Record<string, string>)[s] ?? s, roles: (ACCESS[s] as string[]).map((r) => (d.roles as Record<string, string>)[r] ?? r) }))} />;
}
