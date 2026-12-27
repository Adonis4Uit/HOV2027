import { setRequestLocale } from "next-intl/server";
import { JoinedAccounts } from "@/components/admin/JoinedAccounts";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { PrivacyRequests, type PrivacyRow } from "@/components/admin/PrivacyRequests";
import { UsersTable } from "@/components/admin/UsersTable";
import { getAdmin } from "@/lib/admin";
import { desksOf, roleOf } from "@/lib/team";
import type { DeskId } from "@/lib/desks";
import { getSettings } from "@/lib/settings";
import { TestLab } from "@/components/admin/TestLab";
import { TestMode } from "@/components/admin/TestMode";
import { UsersHub } from "@/components/admin/UsersHub";

export default async function AdminUsers({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, user, d, allowed, role, profile } = await getAdmin();
  if (!allowed("users")) return <NoAccess text={d.common.noAccess} />;
  const [full, { data: orders }] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, role, venus_sign, created_at, blocked, newsletter, locale, super, team_scope, desks" as never).order("created_at", { ascending: false }).limit(1000),
    supabase.from("orders").select("user_id"),
  ]);
  const { data: privacy } = role === "admin" ? await supabase.from("privacy_requests" as never).select("*").order("created_at", { ascending: false }).limit(200) : { data: null };
  // Before the user_flags migration the `blocked` column does not exist: fall back to the old columns.
  type Row = { id: string; email: string | null; full_name: string | null; role: string; venus_sign: string | null; created_at: string; blocked?: boolean | null; newsletter?: boolean | null; locale?: string | null; super?: boolean; team_scope?: string | null; desks?: string[] | null };
  const data = (full.error
    ? (await supabase.from("profiles").select("id, email, full_name, role, venus_sign, created_at, newsletter, locale, desks" as never).order("created_at", { ascending: false }).limit(1000)).data
    : full.data) as unknown as Row[] | null;
  const counts = (orders ?? []).reduce<Record<string, number>>((m, o) => (o.user_id ? ((m[o.user_id] = (m[o.user_id] ?? 0) + 1), m) : m), {});
  const s = role === "admin" ? await getSettings() : null;
  const rows = (data ?? []).map((u) => ({ ...u, role: u.role === "admin" ? "admin" : "customer", desks: u.role === "admin" ? ((u.desks ?? []) as DeskId[]) : desksOf({ ...u, blocked: false }), email: u.email ?? "", orders: counts[u.id] ?? 0 }));
  const list = (
    <>
      {role === "admin" && <PrivacyRequests initial={(privacy as PrivacyRow[] | null) ?? []} />}
      {role === "admin" && s && <JoinedAccounts cfg={s.accountJoin} />}
      <UsersTable
        users={rows}
        me={user!.id}
        canEdit={role === "admin"}
        d={{ search: d.common.search, all: d.common.all, roles: d.roles, roleHelp: d.roleHelp, venus: d.users.venus, joined: d.users.joined, orders: d.users.orders, you: d.users.you, saved: d.users.roleSaved, onlyAdmin: d.users.onlyAdmin, none: d.common.none }}
      />
    </>
  );
  if (role !== "admin" || !s) return (<><PageHead title={d.users.title} lead={d.users.lead} />{list}</>);
  const test = (
    <>
      <TestMode scope="site" initial={s.testMode} locale={locale} myEmail={profile?.email ?? user?.email ?? ""} admin savedLabel={d.common.saved} errorLabel={d.common.error} />
      <TestLab only="site" plans={{ monthly: s.appPlansSaved.monthly, yearly: s.appPlansSaved.yearly, packs: s.appPlansSaved.packs }} testMode={s.testMode} />
    </>
  );
  return (
    <>
      <PageHead title={d.users.title} lead={d.users.lead} />
      <UsersHub
        users={rows.map((u) => ({ id: u.id, email: u.email, full_name: u.full_name, role: u.role, desks: u.desks, locale: (u as { locale?: string | null }).locale ?? null, super: (u as { super?: boolean | null }).super ?? false, blocked: (u as { blocked?: boolean | null }).blocked ?? null, created_at: u.created_at }))}
        me={user!.id}
        meSuper={!!(profile as { super?: boolean } | null)?.super}
        list={list}
        test={test}
      />
    </>
  );
}
