/** Checks for the file store routes: the edge functions' key, signed private links, staff sessions. Node only. */
import { createClient as sb } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { getSession } from "@/lib/supabase/server";
import { roleOf } from "@/lib/team";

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

/** Staff who may manage files (admin, shop manager, editor); «Shop only» may just upload the photos of a piece (`upload`); `hovappOnly` for the shop manager in the app admin. */
export async function staff(upload = false) {
  const { supabase, user, profile } = await getSession();
  const role = roleOf(profile);
  if (!user || !role || !role.split("+").some((r) => ["admin", "shop_manager", "editor"].includes(r) || (upload && r === "shop_only"))) return null;
  return { supabase, user, role };
}

/** The private vault folder needs the vault password too (checked by hov-ai: owner of the vault + password). */
const vaultCache = new Map<string, number>();
type Sb = Awaited<ReturnType<typeof getSession>>["supabase"];
async function hovAi<R>(supabase: Sb, body: Record<string, unknown>): Promise<R | null> {
  const { data } = await supabase.auth.getSession();
  const tok = data.session?.access_token;
  if (!tok) return null;
  const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-ai`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${tok}` }, body: JSON.stringify(body), cache: "no-store" }).catch(() => null);
  return r ? ((await r.json().catch(() => null)) as R | null) : null;
}
export async function vaultOk(supabase: Sb, userId: string, pw: unknown): Promise<boolean> {
  const p = typeof pw === "string" ? pw : "";
  if (p.length < 6) return false;
  const { createHash } = await import("node:crypto");
  const k = `${userId}:${createHash("sha256").update(p).digest("hex")}`;
  const t = vaultCache.get(k);
  if (t && t > Date.now()) return true;
  const r = await hovAi<{ ok?: boolean }>(supabase, { op: "vaultCheck", password: p });
  if (r?.ok) vaultCache.set(k, Date.now() + 600_000);
  return !!r?.ok;
}
export async function vaultSign(supabase: Sb, pw: string, paths: string[]): Promise<string[]> {
  const r = await hovAi<{ ok?: boolean; urls?: string[] }>(supabase, { op: "vaultSign", password: pw, paths });
  return r?.ok && Array.isArray(r.urls) ? r.urls : [];
}
