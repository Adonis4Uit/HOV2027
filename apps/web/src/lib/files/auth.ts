/** Checks for the file store routes: the edge functions' key, signed private links, staff sessions. Node only. */
import { createClient as sb } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { getSession } from "@/lib/supabase/server";

const anon = () => sb(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const okKeys = new Map<string, number>();

/** The key sent by an edge function (x-hov-files-key), checked in SQL against Vault; good answers cached 10 min. */
export async function keyOk(key: string | null) {
  if (!key || key.length !== 64) return false;
  const t = okKeys.get(key);
  if (t && t > Date.now()) return true;
  const { data } = await anon().rpc("files_check", { p_key: key });
  if (data === true) okKeys.set(key, Date.now() + 600_000);
  return data === true;
}

export async function signOk(path: string, exp: number, sig: string) {
  if (!Number.isFinite(exp) || exp * 1000 < Date.now() || !/^[0-9a-f]{64}$/.test(sig)) return false;
  const { data } = await anon().rpc("files_sign_ok", { p_path: path, p_exp: exp, p_sig: sig });
  return data === true;
}

/** Staff who may manage files (admin, shop manager, editor); `hovappOnly` for the shop manager in the app admin. */
export async function staff() {
  const { supabase, user, profile } = await getSession();
  const role = profile?.role as string | undefined;
  if (!user || !role || !["admin", "shop_manager", "editor"].includes(role)) return null;
  return { supabase, user, role };
}
