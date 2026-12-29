import { sayL3, type L3p } from "./l3";
import { createPublicClient } from "./supabase/public";
export type Answered = { id: string; name: string; q: string; a: string; href: string | null; title: string; at: string };
type Row = { id: string; name: string | null; body: string; locale: string; answer: { q?: L3p; a?: L3p } | null; answered_at: string | null; created_at: string; article: { slug: string; title: Record<string, string>; status: string } | null };
/** H51: the questions the editors have answered, the newest first. Empty also while the table is not there. */
export async function answeredQuestions(locale: string, n = 24): Promise<Answered[]> {
  const { data } = await (createPublicClient().from("editor_questions" as never) as unknown as ReturnType<ReturnType<typeof createPublicClient>["from"]>).select("id, name, body, locale, answer, answered_at, created_at, article:articles(slug, title, status)").eq("status", "answered").order("answered_at", { ascending: false }).limit(n);
  return ((data ?? []) as unknown as Row[]).map((r) => ({ id: r.id, name: r.name ?? "", q: sayL3(r.answer?.q, locale) || r.body, a: sayL3(r.answer?.a, locale), href: r.article?.status === "published" ? `/journal/${r.article.slug}` : null, title: r.article?.status === "published" ? sayL3(r.article.title, locale) : "", at: r.answered_at ?? r.created_at }));
}
