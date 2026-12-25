"use server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/supabase/server";

export type UndoResult = "ok" | "changed" | "done" | "gone" | "insert" | "state" | "forbidden" | "error";
/** Puts back what one change of the dashboard had replaced (database function `admin_undo_change`, admins only). */
export async function undoChange(id: number, force = false): Promise<UndoResult> {
  const { supabase, profile } = await getSession();
  if (profile?.role !== "admin") return "forbidden";
  const { data, error } = await supabase.rpc("admin_undo_change", { p_id: id, p_force: force });
  if (error) return "error";
  if (data === "ok") revalidatePath("/", "layout");
  return (["ok", "changed", "done", "gone", "insert", "state", "forbidden"].includes(data as string) ? data : "error") as UndoResult;
}

export type BackAsk = { at: string; tables?: string[]; user?: string };
export type BackReply = { ok: true; n: number; done?: number; skip?: Record<string, number> } | { ok: false; error: "forbidden" | "many" | "far" | "missing" | "error" };
/** «As it was at that moment» (D49, database function `admin_undo_since`): first only how many changes, then for real. */
export async function backTo(a: BackAsk, look = true): Promise<BackReply> {
  const { supabase, profile } = await getSession();
  if (profile?.role !== "admin") return { ok: false, error: "forbidden" };
  const at = new Date(a.at);
  if (Number.isNaN(at.getTime())) return { ok: false, error: "error" };
  const { data, error } = await supabase.rpc("admin_undo_since" as never, { p_at: at.toISOString(), p_tables: a.tables?.length ? a.tables : null, p_user: a.user || null, p_look: look } as never);
  if (error) return { ok: false, error: /many/.test(error.message) ? "many" : /far/.test(error.message) ? "far" : /admin_undo_since/.test(error.message) ? "missing" : "error" };
  if (!look) revalidatePath("/", "layout");
  const d = data as unknown as { n: number; ok?: number; skip?: Record<string, number> };
  return { ok: true, n: d.n, done: d.ok, skip: d.skip };
}
/** For how many days the history is kept (30 to 730). */
export async function keepChanges(days: number): Promise<boolean> {
  const { supabase, profile } = await getSession();
  if (profile?.role !== "admin") return false;
  const { error } = await supabase.from("site_settings").upsert({ key: "changes_keep", value: { days: Math.min(730, Math.max(30, Math.round(days) || 120)) } } as never);
  return !error;
}

export type LinkFix = { ok: true; n: number; where: Record<string, number> } | { ok: false; error: "forbidden" | "missing" | "error" };
/** D54 «Fix it»: `to` null only counts where the address is written, "" takes the link away and leaves the words. */
export async function fixLink(from: string, to: string | null): Promise<LinkFix> {
  const { supabase, profile } = await getSession();
  if (profile?.role !== "admin") return { ok: false, error: "forbidden" };
  const { data, error } = await supabase.rpc("admin_fix_link" as never, { p_from: from, p_to: to } as never);
  if (error) return { ok: false, error: /admin_fix_link/.test(error.message) ? "missing" : "error" };
  if (to !== null) revalidatePath("/", "layout");
  const where = (data ?? {}) as Record<string, number>;
  return { ok: true, n: Object.values(where).reduce((s, x) => s + x, 0), where };
}
