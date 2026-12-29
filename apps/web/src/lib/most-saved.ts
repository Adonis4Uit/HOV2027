import { listArticles, type Article } from "./articles";
import { available, type Product } from "./catalog";
import { createPublicClient } from "./supabase/public";

export type MostSaved = { articles: Article[]; pieces: Product[] };
/** H49 (switch «mostSaved»): what the others kept most this week. Only how often a thing is saved is counted, never by whom (SQL most_saved). Null: the database step of N102 is not there yet. */
export async function mostSaved(locale: string, n = 8): Promise<MostSaved | null> {
  const { data, error } = await createPublicClient().rpc("most_saved" as never, { p_days: 7, p_n: n } as never, { get: true });
  if (error || !data) return null;
  const d = data as unknown as { pieces?: string[]; articles?: string[] }, [arts, pieces] = await Promise.all([d.articles?.length ? listArticles(200) : [], d.pieces?.length ? available(locale) : []]);
  const order = <T extends { slug: string }>(l: T[], by: string[] = []) => by.map((s) => l.find((x) => x.slug === s)).filter((x): x is T => !!x);
  return { articles: order(arts, d.articles), pieces: order(pieces, d.pieces) };
}
