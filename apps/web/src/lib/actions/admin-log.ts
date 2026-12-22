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
