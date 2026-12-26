import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AiAnswer } from "./ai-marks";
/** What the AI wrote in the last days: from the database in one go; before the migration of F15, only what the team may read already. */
export async function aiAnswers(sb: SupabaseClient, days: number): Promise<{ rows: AiAnswer[]; whole: boolean }> {
  const { data, error } = await sb.rpc("ai_answers" as never, { p_days: days } as never);
  if (!error) return { rows: ((data ?? []) as AiAnswer[]).filter((r) => r.body?.trim()), whole: true };
  const since = new Date(Date.now() - days * 864e5).toISOString();
  const [{ data: o }, { data: q }] = await Promise.all([sb.from("gen_orders").select("id, number, ready_at, lang, title, product, body, body_ai, model").not("ready_at", "is", null).gte("ready_at", since).limit(300), sb.from("gen_questions").select("id, updated_at, question, answer, gen_orders(lang, model)").not("answer", "is", null).gte("updated_at", since).limit(300)]);
  return { whole: false, rows: [
    ...(o ?? []).map((r): AiAnswer => ({ k: "report", id: r.id as string, nr: r.number as number, at: r.ready_at as string, lang: r.lang as string, title: (r.title ?? r.product) as string, body: String(r.body_ai ?? r.body ?? ""), model: r.model as string | null })),
    ...(q ?? []).map((r): AiAnswer => { const g = r.gen_orders as unknown as { lang?: string; model?: string } | null; return { k: "answer", id: r.id as string, at: r.updated_at as string, lang: g?.lang ?? "pl", title: r.question as string, body: String(r.answer ?? ""), model: g?.model ?? null }; }),
  ].filter((r) => r.body.trim()) };
}
