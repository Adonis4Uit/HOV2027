import type { SavedArticle } from "@/components/mine/Saved";
import { coverOf, listArticles, tr } from "./articles";

/** Title and cover of every published article: a saved one is only its address. */
export async function savedArticles(locale: string): Promise<SavedArticle[]> {
  return (await listArticles(300)).map((a) => { const c = coverOf(a); return { slug: a.slug, title: tr(a.title, locale), img: typeof c === "string" ? c : (c?.src ?? null) }; });
}
