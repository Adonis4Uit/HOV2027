"use client";
/** N102: what the lobby of the live table knows about who is signed in: how a meeting can be moved (H4), the waiting list (H5), three readings at one price (H6). Before the database step of 29/12 nothing answers and nothing is shown. */
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "./supabase/client";

export type PackPrice = { on: boolean; n: number; months: number; pln: number; eur: number; points: number; one: { pln: number; eur: number } };
export type Pack = { id: string; number: number; n: number; used: number; pln: number; eur: number; price: number; currency: "PLN" | "EUR"; status: "pending" | "paid" | "cancelled" | "refunded"; method: string | null; is_test: boolean; created_at: string; expires_at: string | null };
export type Part = "any" | "morning" | "afternoon" | "evening";
export type Wait = { id: string; reader: string | null; days: number[]; part: Part; created_at: string };
export type LiveExtra = { move: { on: boolean; hours: number; times: number }; moved: Record<string, number>; pack: PackPrice | { on: false }; mine: Pack | null; wait: Wait | null };
export type Letter = { id: string; number: number; reading_id: string | null; user_id: string | null; address: Record<string, string>; note: string | null; lang: string; price: number; currency: "PLN" | "EUR"; status: "pending" | "paid" | "writing" | "sent" | "cancelled"; tracking: string | null; is_test: boolean; created_at: string; sent_at: string | null };

export async function call<T = unknown>(name: string, args: object = {}): Promise<{ data: T | null; error: string }> {
  try { const { data, error } = await supabaseBrowser().rpc(name as never, args as never); return { data: (data as T | null) ?? null, error: error?.message ?? "" }; } catch { return { data: null, error: "net" }; }
}
/** The first of the known reasons met in an error of the database. */
export const why = <K extends string>(e: string, known: readonly K[]): K | "bad" => known.find((x) => e.includes(x)) ?? "bad";
export function useLiveExtra(on: boolean) {
  const [x, setX] = useState<LiveExtra | null>(null), load = useCallback(async () => { const { data } = await call<LiveExtra>("live_extra"); setX(data); }, []);
  useEffect(() => { if (on) void load(); else setX(null); }, [on, load]);
  return { x, load };
}
