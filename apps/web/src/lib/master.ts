import { createPublicClient } from "./supabase/public";

/** «Master options» (only the super admin sees and changes them): dashboard sections hidden from everyone else. */
export type Master = { off: string[]; priv: boolean };
export const MASTER_DEFAULT: Master = { off: [], priv: true };

export function normalizeMaster(v: unknown): Master {
  const o = (v && typeof v === "object" ? v : {}) as { off?: unknown; priv?: unknown };
  return { priv: o.priv !== false, off: Array.isArray(o.off) ? o.off.filter((x): x is string => typeof x === "string").slice(0, 80) : [] };
}

export async function getMaster(): Promise<Master> {
  try {
    const { data } = await createPublicClient().from("site_settings").select("value").eq("key", "master").maybeSingle();
    return normalizeMaster(data?.value);
  } catch {
    return MASTER_DEFAULT;
  }
}
