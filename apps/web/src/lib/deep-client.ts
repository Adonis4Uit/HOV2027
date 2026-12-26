"use client";
/** Admin › AI › Deep readings: the calls of the house to the edge function `hov-deep` (staff only, checked on the server). */
import { supabaseBrowser } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import type { DeepKind, DeepSettings } from "./ai-prompts";

async function fn<T>(body: unknown, ms: number): Promise<T> {
  try {
    const { data } = await supabaseBrowser().auth.getSession(), tok = data.session?.access_token;
    const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-deep`, { method: "POST", signal: AbortSignal.timeout(ms), headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: JSON.stringify(body) });
    return ((await r.json().catch(() => null)) ?? { ok: false, error: `http ${r.status}` }) as T;
  } catch { return { ok: false, error: "net" } as T; }
}
export type DeepTest = { kind: DeepKind; lang: string; style: boolean; subject?: string; about?: string; q?: string; data: unknown; cfg: DeepSettings; model?: string; /** E12: try the second version. */ variant?: "a" | "b" };
type Out = { ok: boolean; error?: string; run?: string; body?: string; model?: string; ms?: number; system?: string; prompt?: string; chain?: { m: string; billing: string }[] };
export const deepTest = (x: DeepTest) => fn<Out>({ op: "test", ...x }, 150_000);
export const deepShow = (x: DeepTest) => fn<Out>({ op: "test", show: true, ...x }, 40_000);
export const deepChain = (x: DeepTest) => fn<Out>({ op: "test", chain: true, ...x }, 40_000);
export const deepClear = () => fn<{ ok: boolean; n?: number; error?: string }>({ op: "clear" }, 30_000);
