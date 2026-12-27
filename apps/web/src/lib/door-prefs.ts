"use client";
/** N94: how each person of the team sees the doors of her panels (folded, hidden here or there: admin_prefs.doors) and what is happening at the live tables, asked every half minute. */
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabaseBrowser } from "./supabase/client";
import { desksOf, isTeam } from "./team";

export const DOOR_PLACES = ["menu", "account", "admin"] as const;
export type DoorPlace = (typeof DOOR_PLACES)[number];
/** For each place the keys of the doors that are not shown there. */
export type DoorPrefs = Record<DoorPlace, string[]>;
const NONE: DoorPrefs = { menu: [], account: [], admin: [] };
export const normalizeDoors = (v: unknown): DoorPrefs => { const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>; return Object.fromEntries(DOOR_PLACES.map((p) => [p, Array.isArray(o[p]) ? [...new Set((o[p] as unknown[]).filter((x): x is string => typeof x === "string" && /^[a-z]{2,12}$/.test(x)))] : []])) as DoorPrefs; };

function store<T>(first: T) { let v = first; const l = new Set<() => void>(); return { get: () => v, set: (x: T) => { v = x; l.forEach((f) => f()); }, sub: (f: () => void) => { l.add(f); return () => { l.delete(f); }; } }; }
const prefs = store<DoorPrefs>(NONE); let asked = "";
export function useDoorPrefs() {
  const { profile } = useAuth(), id = isTeam(profile) ? profile!.id : "", v = useSyncExternalStore(prefs.sub, prefs.get, () => NONE);
  useEffect(() => { if (!id || asked === id) return; asked = id; void supabaseBrowser().from("admin_prefs").select("doors" as never).eq("user_id", id).maybeSingle().then(({ data }) => prefs.set(normalizeDoors((data as { doors?: unknown } | null)?.doors))); }, [id]);
  const save = useCallback(async (next: DoorPrefs) => { const old = prefs.get(); prefs.set(next); const { error } = await supabaseBrowser().from("admin_prefs").upsert({ user_id: id, doors: next, updated_at: new Date().toISOString() } as never); if (error) prefs.set(old); return !error; }, [id]);
  return { prefs: v, save };
}

export type LiveCalls = { asks: number; wait: { code: string; who: string; since: string }[]; open: { code: string; who: string; mine: boolean }[] };
const QUIET: LiveCalls = { asks: 0, wait: [], open: [] }, calls = store<LiveCalls>(QUIET); let users = 0, timer = 0;
const ask = () => { if (document.visibilityState !== "visible") return; void supabaseBrowser().rpc("live_calls" as never).then(({ data }) => { const d = data as Partial<LiveCalls> | null, n: LiveCalls = { asks: d?.asks ?? 0, wait: d?.wait ?? [], open: d?.open ?? [] }; if (JSON.stringify(n) !== JSON.stringify(calls.get())) calls.set(n); }); };
/** What waits at the live tables, only for whoever can read there. One question for the whole page, however many places show it. */
export function useLiveCalls(): LiveCalls {
  const { profile } = useAuth(), can = isTeam(profile) && desksOf(profile).includes("reader"), v = useSyncExternalStore(calls.sub, calls.get, () => QUIET);
  useEffect(() => { if (!can) return; if (users++ === 0) { ask(); timer = window.setInterval(ask, 25_000); document.addEventListener("visibilitychange", ask); } return () => { if (--users === 0) { clearInterval(timer); document.removeEventListener("visibilitychange", ask); calls.set(QUIET); } }; }, [can]);
  return can ? v : QUIET;
}
