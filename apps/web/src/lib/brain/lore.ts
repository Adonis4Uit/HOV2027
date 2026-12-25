import "server-only";
import type { LorePatch } from "@/lib/sheet";
import { createPublicClient } from "@/lib/supabase/public";

/** What the dashboard rewrote in a chapter of the brain (`numlore.<n>`, `arclore.<n>`), over the house texts. */
export async function lorePatches(kind: "numlore" | "arclore"): Promise<Record<number, LorePatch>> {
  const out: Record<number, LorePatch> = {};
  try {
    const { data } = await createPublicClient().from("site_content").select("key, value").like("key", `${kind}.%`);
    for (const r of data ?? []) out[Number(String(r.key).split(".")[1])] = (r.value ?? {}) as LorePatch;
  } catch { /* house texts */ }
  return out;
}

/** The same for a chapter kept by groups of texts instead of numbers (`skylore.house-sun`). */
export async function lorePatchesBy(kind: "skylore" | "stylelore"): Promise<Record<string, LorePatch>> {
  const out: Record<string, LorePatch> = {};
  try {
    const { data } = await createPublicClient().from("site_content").select("key, value").like("key", `${kind}.%`);
    for (const r of data ?? []) out[String(r.key).slice(kind.length + 1)] = (r.value ?? {}) as LorePatch;
  } catch { /* house texts */ }
  return out;
}
