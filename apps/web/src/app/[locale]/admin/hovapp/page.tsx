import { setRequestLocale } from "next-intl/server";
import type { AdminAppMember, AdminAppOrder } from "@/components/admin/HovAppData";
import { HovAppManager, hovAppLead } from "@/components/admin/HovAppManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";
import { getAllGarments } from "@/lib/tryon";

export const dynamic = "force-dynamic";

/** The second dashboard: everything that belongs to the HOV APP and its fitting room. */
export default async function AdminHovApp({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed, supabase, role, profile, user } = await getAdmin();
  if (!allowed("hovapp")) return <NoAccess text={d.common.noAccess} />;
  const [s, g, o, m] = await Promise.all([
    getSettings(),
    getAllGarments(),
    supabase.from("app_orders").select("id, user_id, email, kind, credits, amount_pln, method, status, created_at, paid_at, is_test").order("created_at", { ascending: false }).limit(200),
    supabase.from("app_profiles").select("id, email, display_name, locale, origin, credits, premium_until, sync_site, venus_sign, created_at").order("created_at", { ascending: false }).limit(500),
  ]);
  return (
    <>
      <PageHead title={d.nav.hovapp ?? "HOV APP"} lead={hovAppLead(locale)} />
      <HovAppManager initial={{ app: s.hovApp, plans: s.appPlans, garments: g.list, saved: g.saved, providers: s.authProviders, testMode: s.testMode, myEmail: profile?.email ?? user?.email ?? "", admin: role === "admin", orders: (o.data ?? []) as AdminAppOrder[], members: (m.data ?? []) as AdminAppMember[] }} savedLabel={d.common.saved} errorLabel={d.common.error} />
    </>
  );
}
