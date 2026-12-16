import type { SupabaseClient } from "@supabase/supabase-js";

/** One photo read by the AI (table `vision_calls`, readable by staff only). */
export type AiCall = { id: number; at: string; who: string; kind: string; model: string | null; ok: boolean; ms: number | null; tokens_in: number | null; tokens_out: number | null; cost_usd: number | null; error: string | null };

/** The last 30 days of AI calls for the Admin › AI dashboard (at most 4000 rows, newest first). */
export async function getAiCalls(supabase: SupabaseClient): Promise<AiCall[]> {
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const { data } = await supabase
    .from("vision_calls")
    .select("id, at, who, kind, model, ok, ms, tokens_in, tokens_out, cost_usd, error")
    .gte("at", since)
    .order("at", { ascending: false })
    .limit(4000);
  return ((data ?? []) as AiCall[]).map((r) => ({ ...r, cost_usd: r.cost_usd == null ? null : Number(r.cost_usd) }));
}
