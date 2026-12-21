"use client";
import { useLocale } from "next-intl";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabaseBrowser } from "@/lib/supabase/client";

/** The member's place in the HOV APP: its own profile, credits and Premium, kept in step with the House of Venus account. */
export type AppAccount = { id: string; display_name: string | null; locale: string; sync_site: boolean; credits: number; premium_until: string | null; venus_sign: string | null; origin: string };
export type AppOrder = { id: number; kind: "premium_monthly" | "premium_yearly" | "credits"; credits: number; amount_pln: number; /** What the buyer pays, in currency (PLN or EUR). */ amount?: number | null; currency?: "PLN" | "EUR"; method: string; status: "pending" | "paid" | "cancelled"; created_at: string; is_test?: boolean };
export type AppEntry = { id: number; delta: number; balance: number; reason: string; ref: string | null; created_at: string };
/** A test profile made by an administrator: the app behaves as if it were this member (credits, Premium), nothing is real. */
export type Persona = { id: string; name: string; credits: number; premium_until: string | null; note: string | null; pln?: number; eur?: number };
export type UnlockResult = { ok: boolean; cost?: number; credits?: number; need?: "premium"; admin?: boolean };

const SIM_KEY = "hov.app.persona";
type Store = { /** Administrators with «unlimited Venus Points» (Admin › Lab Test). */ unlimited?: boolean; uid: string | null; account: AppAccount | null; loading: boolean; tester: boolean; sim: Persona | null; simTried: boolean };
let store: Store = { uid: null, account: null, loading: false, tester: false, sim: null, simTried: false };
const subs = new Set<() => void>();
const set = (s: Partial<Store>) => {
  store = { ...store, ...s };
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
const SERVER: Store = { uid: null, account: null, loading: false, tester: false, sim: null, simTried: false };

async function join(uid: string, locale: string) {
  if (store.uid === uid && (store.account || store.loading)) return;
  set({ uid, loading: true, account: null, tester: false });
  // Inside the installed app the origin is the app itself; in a browser it is the web.
  const standalone = typeof window !== "undefined" && window.matchMedia?.("(display-mode: standalone)").matches;
  const { data, error } = await supabaseBrowser().rpc("app_join", { p_locale: locale, p_origin: standalone ? "apk" : "web" });
  if (store.uid !== uid) return;
  set({ loading: false, account: error ? null : (data as AppAccount) });
  // Test accounts (chosen in the dashboard) pay with play money while test mode is on.
  const t = await supabaseBrowser().rpc("am_tester", { p_scope: "app" });
  if (store.uid === uid) set({ tester: t.data === true });
}

async function loadSim(id: string | null) {
  if (!id) return set({ sim: null, simTried: true });
  const { data } = await supabaseBrowser().from("app_personas").select("id, name, credits, premium_until, note, pln, eur").eq("id", id).maybeSingle();
  set({ sim: (data as Persona | null) ?? null, simTried: true });
  if (!data) try { localStorage.removeItem(SIM_KEY); } catch { /* storage blocked */ }
}

/** Start or stop simulating a test profile on this device (admins only; the choice is remembered on this phone). */
export function setSimulation(id: string | null) {
  try {
    if (id) localStorage.setItem(SIM_KEY, id);
    else localStorage.removeItem(SIM_KEY);
  } catch { /* storage blocked */ }
  void loadSim(id);
}
export function reloadSimulation() {
  if (store.sim) void loadSim(store.sim.id);
}

export function useAppAccount() {
  const { user, profile } = useAuth();
  const locale = useLocale();
  const s = useSyncExternalStore(subscribe, () => store, () => SERVER);
  const admin = profile?.role === "admin";
  useEffect(() => {
    if (user) void join(user.id, locale);
    else if (store.uid) set({ uid: null, account: null, loading: false, tester: false, sim: null });
  }, [user, locale]);
  useEffect(() => {
    if (!admin || store.simTried) return;
    let id: string | null = null;
    try { id = localStorage.getItem(SIM_KEY); } catch { /* storage blocked */ }
    void loadSim(id);
  }, [admin]);
  useEffect(() => {
    if (!admin || store.unlimited !== undefined) return;
    void supabaseBrowser().rpc("my_test_money").then(({ data }) => set({ unlimited: (data as { unlimited?: boolean } | null)?.unlimited === true }));
  }, [admin]);
  const sim = admin ? s.sim : null;

  const refresh = useCallback(async () => {
    if (store.sim) return void (await loadSim(store.sim.id));
    if (!store.uid) return;
    const { data } = await supabaseBrowser().from("app_profiles").select("id, display_name, locale, sync_site, credits, premium_until, venus_sign, origin").eq("id", store.uid).maybeSingle();
    if (data) set({ account: data as AppAccount });
  }, []);
  /** Open something that costs credits (or needs Premium), following the rule set in Admin › HOV APP › Access. */
  const unlock = useCallback(async (kind: string, key = ""): Promise<UnlockResult> => {
    if (!store.uid) return { ok: false };
    const sb = supabaseBrowser();
    const { data, error } = store.sim
      ? await sb.rpc("app_persona_unlock", { p_persona: store.sim.id, p_kind: kind, p_key: key })
      : await sb.rpc("app_unlock", { p_kind: kind, p_key: key });
    if (error || !data) return { ok: false };
    const r = data as UnlockResult;
    if (store.sim && typeof r.credits === "number") set({ sim: { ...store.sim, credits: r.credits } });
    else if (store.account && typeof r.credits === "number" && !r.admin) set({ account: { ...store.account, credits: r.credits } });
    return r;
  }, []);
  /** What was already opened (so it stays open on every device). */
  const unlocked = useCallback(async (kind: string): Promise<string[]> => {
    if (!store.uid) return [];
    const q = store.sim
      ? supabaseBrowser().from("app_persona_ledger").select("ref").eq("persona_id", store.sim.id).like("ref", `unlock:${kind}:%`)
      : supabaseBrowser().from("app_ledger").select("ref").eq("user_id", store.uid).like("ref", `unlock:${kind}:%`);
    const { data } = await q;
    return (data ?? []).map((r) => String(r.ref).slice(`unlock:${kind}:`.length));
  }, []);

  const real = user ? s.account : null;
  const account: AppAccount | null = real && sim ? { ...real, display_name: sim.name, credits: sim.credits, premium_until: sim.premium_until } : real;
  const realPremium = !!account?.premium_until && new Date(account.premium_until).getTime() > Date.now();
  /** Administrators see every paid thing open, unless they are trying the app as a test profile. */
  const vip = admin && !sim;
  return { account, unlimited: vip && s.unlimited === true, premium: realPremium || vip, realPremium, vip, admin, sim, tester: !!user && !sim && s.tester, loading: !!user && s.loading, refresh, unlock, unlocked };
}
