import { TeamAccess } from "@/components/admin/TeamAccess";
import { ViewAsCard } from "@/components/admin/ViewAsCard";
import { setRequestLocale } from "next-intl/server";
import { DesksManager, type TeamRow } from "@/components/admin/DesksManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { getAdmin } from "@/lib/admin";
import { normalizeDesks, type DeskId } from "@/lib/desks";
import { STAFF_COLS, type StaffCard } from "@/lib/staff";

export const dynamic = "force-dynamic";
/** Admin, Panels of the team (N90): who has which panel and what each panel contains. */
export default async function AdminDesks({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const { supabase, user, profile, d, allowed } = await getAdmin();
  if (!allowed("desks")) return <NoAccess text={d.common.noAccess} />;
  const [{ data: cfg }, { data: cards }] = await Promise.all([supabase.from("site_settings").select("value").eq("key", "desks").maybeSingle(), supabase.from("staff_cards" as never).select(STAFF_COLS)]), list = (cards ?? []) as unknown as StaffCard[], ids = list.map((c) => c.user_id);
  const { data } = await supabase.from("profiles").select("id, full_name, email, role, team_scope, desks, super" as never).or(`role.neq.customer,team_scope.not.is.null,desks.neq.{}${ids.length ? `,id.in.(${ids.join(",")})` : ""}`).order("created_at");
  const people: TeamRow[] = ((data ?? []) as unknown as { id: string; full_name: string | null; email: string | null; role: string; team_scope: string | null; desks: DeskId[] | null; super: boolean | null }[]).map((p) => ({ id: p.id, name: p.full_name ?? "", email: p.email ?? "", role: p.role, team_scope: p.team_scope, desks: p.desks ?? [], sup: !!p.super, card: list.find((c) => c.user_id === p.id) ?? null }));
  return <DesksManager people={people} cfg={normalizeDesks((cfg as { value?: unknown } | null)?.value)} top={<ViewAsCard people={people} me={user?.id ?? ""} isSuper={!!(profile as { super?: boolean } | null)?.super} />} end={<TeamAccess />} />;
}
