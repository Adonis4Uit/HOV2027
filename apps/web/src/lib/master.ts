import { createPublicClient } from "./supabase/public";

/** «Master options» (only the super admin sees and changes them): dashboard sections hidden from everyone else. */
/** mine = the super admin hides the same sections for herself too (Master options itself always stays). */
export type Master = { off: string[]; priv: boolean; mine?: boolean };
export const MASTER_DEFAULT: Master = { off: [], priv: true, mine: false };

export function normalizeMaster(v: unknown): Master {
  const o = (v && typeof v === "object" ? v : {}) as { off?: unknown; priv?: unknown; mine?: unknown };
  return { priv: o.priv !== false, mine: o.mine === true, off: Array.isArray(o.off) ? o.off.filter((x): x is string => typeof x === "string").slice(0, 80) : [] };
}

export async function getMaster(): Promise<Master> {
  try {
    const { data } = await createPublicClient().from("site_settings").select("value").eq("key", "master").maybeSingle();
    return normalizeMaster(data?.value);
  } catch {
    return MASTER_DEFAULT;
  }
}

/** Whether the master list applies to this account: always for the others, for the super admin only with «mine». */
export const masterBinds = (m: Master, isSuper: boolean) => !isSuper || m.mine === true;
