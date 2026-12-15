import type { StaticImageData } from "next/image";
import { JOURNAL_COVERS } from "./imagery";
import { journal as FALLBACK } from "./mock";
import { createPublicClient } from "./supabase/public";

export type Article = {
  id: string;
  slug: string;
  category: string;
  cover: string | null;
  author: string;
  title: Record<string, string>;
  excerpt: Record<string, string>;
  body: Record<string, string>;
  published_at: string | null;
};

/** The text in the reader's language, then English, then whatever exists. */
export const tr = (o: Record<string, string> | null | undefined, locale: string) => o?.[locale] || o?.en || Object.values(o ?? {})[0] || "";

/** Bundled cover (with blur) for our own images, otherwise the uploaded URL. */
export function coverOf(a: Pick<Article, "slug" | "cover">): StaticImageData | string | null {
  if (!a.cover || a.cover === `/media/journal/${a.slug}.jpg`) return JOURNAL_COVERS[a.slug] ?? a.cover ?? null;
  return a.cover;
}

/** Reading time in minutes (about 220 words a minute). */
export function minutesOf(a: Pick<Article, "body" | "excerpt">, locale: string) {
  const words = tr(a.body, locale).split(/\s+/).filter(Boolean).length + tr(a.excerpt, locale).split(/\s+/).length;
  return Math.max(2, Math.round(words / 220));
}

export async function listArticles(limit = 60): Promise<Article[]> {
  try {
    const { data, error } = await createPublicClient()
      .from("articles")
      .select("id, slug, category, cover, author, title, excerpt, body, published_at")
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .limit(limit);
    if (error || !data) throw error;
    return data as Article[];
  } catch {
    return FALLBACK.map((a) => ({ id: a.slug, slug: a.slug, category: a.tag, cover: `/media/journal/${a.slug}.jpg`, author: "House of Venus", title: { en: a.title }, excerpt: {}, body: {}, published_at: null }));
  }
}

export async function articleBySlug(slug: string) {
  return (await listArticles(200)).find((a) => a.slug === slug) ?? null;
}
