import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { PrivacyRequests, type PrivacyRow } from "@/components/admin/PrivacyRequests";
import { UsersTable } from "@/components/admin/UsersTable";
import { getAdmin } from "@/lib/admin";

export default async function AdminUsers({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, user, d, allowed, role } = await getAdmin();
  if (!allowed("users")) return <NoAccess text={d.common.noAccess} />;
  const [full, { data: orders }] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, role, venus_sign, created_at, blocked, newsletter, locale").order("created_at", { ascending: false }).limit(1000),
    supabase.from("orders").select("user_id"),
  ]);
  const { data: privacy } = role === "admin" ? await supabase.from("privacy_requests" as never).select("*").order("created_at", { ascending: false }).limit(200) : { data: null };
  // Before the user_flags migration the `blocked` column does not exist: fall back to the old columns.
  const data = full.error
    ? (await supabase.from("profiles").select("id, email, full_name, role, venus_sign, created_at, newsletter, locale").order("created_at", { ascending: false }).limit(1000)).data
    : full.data;
  const counts = (orders ?? []).reduce<Record<string, number>>((m, o) => (o.user_id ? ((m[o.user_id] = (m[o.user_id] ?? 0) + 1), m) : m), {});
  return (
    <>
      <PageHead title={d.users.title} lead={d.users.lead} />
      {role === "admin" && <PrivacyRequests initial={(privacy as PrivacyRow[] | null) ?? []} />}
      <UsersTable
        users={(data ?? []).map((u) => ({ ...u, email: u.email ?? "", orders: counts[u.id] ?? 0 }))}
        me={user!.id}
        canEdit={role === "admin"}
        d={{ search: d.common.search, all: d.common.all, roles: d.roles, roleHelp: d.roleHelp, venus: d.users.venus, joined: d.users.joined, orders: d.users.orders, you: d.users.you, saved: d.users.roleSaved, onlyAdmin: d.users.onlyAdmin, none: d.common.none }}
      />
    </>
  );
}
