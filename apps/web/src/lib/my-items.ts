"use client";
// What a member keeps for herself (N48: readings to check after a month, spreads of the season, numbers she sees, saved things).
// Signed in: table member_items, only hers. A visitor, or before the database step: this browser. At the first sign-in what the
// browser kept moves into the account. Every list is shared by all the parts of the page that show it.
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabaseBrowser } from "@/lib/supabase/client";

export type Item<T> = { ref: string; data: T; at: string };
type Raw = Item<Record<string, unknown>>;
type Store = { uid: string | null; list: Raw[]; where: "account" | "device" };
const stores = new Map<string, Store>(), ears = new Map<string, Set<() => void>>(), going = new Map<string, Promise<void>>();
const slot = (kind: string) => `hov.items.${kind}`, byDate = (a: Raw, b: Raw) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0);
const table = () => supabaseBrowser().from("member_items" as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>;
const readLocal = (kind: string): Raw[] => { try { const x: unknown = JSON.parse(localStorage.getItem(slot(kind)) ?? "[]"); return Array.isArray(x) ? (x as Raw[]).filter((r) => typeof r?.ref === "string" && typeof r.at === "string" && !!r.data && typeof r.data === "object") : []; } catch { return []; } };
const writeLocal = (kind: string, list: Raw[]) => { try { if (list.length) localStorage.setItem(slot(kind), JSON.stringify(list.slice(0, 500))); else localStorage.removeItem(slot(kind)); return true; } catch { return false; } };
const tell = (kind: string, s: Store) => { s.list.sort(byDate); stores.set(kind, s); ears.get(kind)?.forEach((f) => f()); };
const row = (uid: string, kind: string, r: Raw) => ({ user_id: uid, kind, ref: r.ref, data: r.data, created_at: r.at });

async function load(kind: string, uid: string | null) {
  const mine = readLocal(kind);
  if (!uid) return tell(kind, { uid, list: mine, where: "device" });
  const { data, error } = await table().select("ref, data, created_at").eq("user_id", uid).eq("kind", kind).order("created_at", { ascending: false }).limit(1000);
  if (error) return tell(kind, { uid, list: mine, where: "device" });
  const list = ((data as unknown as { ref: string; data: Raw["data"]; created_at: string }[]) ?? []).map((r) => ({ ref: r.ref, data: r.data, at: r.created_at }));
  const extra = mine.filter((r) => !list.some((x) => x.ref === r.ref));
  if (mine.length) { const { error: e } = extra.length ? await table().upsert(extra.map((r) => row(uid, kind, r)) as never, { onConflict: "user_id,kind,ref" }) : { error: null }; if (!e) writeLocal(kind, []); }
  tell(kind, { uid, list: [...list, ...extra], where: "account" });
}

export function useItems<T extends object>(kind: string) {
  const { user, loading } = useAuth(), uid = user?.id ?? null, [, turn] = useState(0);
  useEffect(() => {
    const f = () => turn((x) => x + 1), set = ears.get(kind) ?? new Set(); set.add(f); ears.set(kind, set);
    return () => { set.delete(f); };
  }, [kind]);
  useEffect(() => {
    if (loading || stores.get(kind)?.uid === uid) return;
    const id = `${kind}|${uid}`;
    if (!going.has(id)) going.set(id, load(kind, uid).catch(() => tell(kind, { uid, list: readLocal(kind), where: "device" })).finally(() => going.delete(id)));
  }, [kind, uid, loading]);
  const s = stores.get(kind), store = s && s.uid === uid ? s : null;
  /** Adds or changes one thing. False when it could not be kept: the page goes back to what it showed. */
  const put = useCallback(async (ref: string, data: T, at?: string) => {
    const cur = stores.get(kind); if (!cur) return false;
    const old = cur.list, had = old.find((r) => r.ref === ref), r: Raw = { ref, data: data as Raw["data"], at: at ?? had?.at ?? new Date().toISOString() }, list = [r, ...old.filter((x) => x.ref !== ref)];
    tell(kind, { ...cur, list });
    const ok = cur.where === "account" && cur.uid ? !(await table().upsert(row(cur.uid, kind, r) as never, { onConflict: "user_id,kind,ref" })).error : writeLocal(kind, list);
    if (!ok) tell(kind, { ...cur, list: old });
    return ok;
  }, [kind]);
  const drop = useCallback(async (ref: string) => {
    const cur = stores.get(kind); if (!cur) return;
    const old = cur.list, list = old.filter((x) => x.ref !== ref);
    tell(kind, { ...cur, list });
    const ok = cur.where === "account" && cur.uid ? !(await table().delete().eq("user_id", cur.uid).eq("kind", kind).eq("ref", ref)).error : writeLocal(kind, list);
    if (!ok) tell(kind, { ...cur, list: old });
  }, [kind]);
  return { items: store ? (store.list as Item<T>[]) : null, put, drop, where: store?.where ?? "device", signed: !!uid };
}
export const newRef = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
/** Forget what was read of a kind: the next page that shows it asks again (something came back from the basket). */
/** Everything is read again (after a group was deleted in the privacy centre). */
export const rereadAllItems = () => { stores.clear(); };
export const rereadItems = (kind: string) => { stores.delete(kind); };
