"use client";
import { useLocale } from "next-intl";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabaseBrowser } from "@/lib/supabase/client";

/** The member's place in the HOV APP: its own profile, credits and Premium, kept in step with the House of Venus account. */
export type AppAccount = { id: string; display_name: string | null; locale: string; sync_site: boolean; credits: number; premium_until: string | null; venus_sign: string | null; origin: string };
export type AppOrder = { id: number; kind: "premium_monthly" | "premium_yearly" | "credits"; credits: number; amount_pln: number; method: string; status: "pending" | "paid" | "cancelled"; created_at: string };
export type AppEntry = { id: number; delta: number; balance: number; reason: string; ref: string | null; created_at: string };

type Store = { uid: string | null; account: AppAccount | null; loading: boolean; tester: boolean };
let store: Store = { uid: null, account: null, loading: false, tester: false };
const subs = new Set<() => void>();
const set = (s: Partial<Store>) => {
  store = { ...store, ...s };
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
const SERVER: Store = { uid: null, account: null, loading: false, tester: false };

async function join(uid: string, locale: string) {
  if (store.uid === uid && (store.account || store.loading)) return;
  set({ uid, loading: true, account: null, tester: false });
  // Inside the installed app the origin is the app itself; in a browser it is the web.
  const standalone = typeof window !== "undefined" && window.matchMedia?.("(display-mode: standalone)").matches;
  const { data, error } = await supabaseBrowser().rpc("app_join", { p_locale: locale, p_origin: standalone ? "apk" : "web" });
  if (store.uid !== uid) return;
  set({ loading: false, account: error ? null : (data as AppAccount) });
  // Test accounts (chosen in the dashboard) pay nothing while test mode is on.
  const t = await supabaseBrowser().rpc("am_tester", { p_scope: "app" });
  if (store.uid === uid) set({ tester: t.data === true });
}

export function useAppAccount() {
  const { user } = useAuth();
  const locale = useLocale();
  const s = useSyncExternalStore(subscribe, () => store, () => SERVER);
  useEffect(() => {
    if (user) void join(user.id, locale);
    else if (store.uid) set({ uid: null, account: null, loading: false, tester: false });
  }, [user, locale]);
  const refresh = useCallback(async () => {
    if (!store.uid) return;
    const { data } = await supabaseBrowser().from("app_profiles").select("id, display_name, locale, sync_site, credits, premium_until, venus_sign, origin").eq("id", store.uid).maybeSingle();
    if (data) set({ account: data as AppAccount });
  }, []);
  /** Open something that costs credits (free with Premium, paid once). */
  const unlock = useCallback(async (kind: string, key = ""): Promise<{ ok: boolean; cost?: number; credits?: number }> => {
    if (!store.uid) return { ok: false };
    const { data, error } = await supabaseBrowser().rpc("app_unlock", { p_kind: kind, p_key: key });
    if (error || !data) return { ok: false };
    const r = data as { ok: boolean; cost?: number; credits?: number };
    if (store.account && typeof r.credits === "number") set({ account: { ...store.account, credits: r.credits } });
    return r;
  }, []);
  /** What was already opened (so it stays open on every device). */
  const unlocked = useCallback(async (kind: string): Promise<string[]> => {
    if (!store.uid) return [];
    const { data } = await supabaseBrowser().from("app_ledger").select("ref").eq("user_id", store.uid).like("ref", `unlock:${kind}:%`);
    return (data ?? []).map((r) => String(r.ref).slice(`unlock:${kind}:`.length));
  }, []);
  const account = user ? s.account : null;
  const premium = !!account?.premium_until && new Date(account.premium_until).getTime() > Date.now();
  return { account, premium, tester: !!user && s.tester, loading: !!user && s.loading, refresh, unlock, unlocked };
}
