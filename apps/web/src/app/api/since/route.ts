import { NextResponse } from "next/server";
import { listArticles, tr } from "@/lib/articles";
import { available } from "@/lib/catalog";

const cut = (t: string | null | undefined) => Math.floor(Date.parse(t ?? "") / 1000) || 0;

/** The last pieces and articles with the moment they came out. The browser compares them with its own last visit: that date is never sent here. */
export async function GET(req: Request) {
  const l = new URL(req.url).searchParams.get("locale"), locale = l === "en" || l === "it" ? l : "pl";
  const [pieces, articles] = await Promise.all([available(locale), listArticles(12)]);
  const p = pieces.map((x) => [x.slug, x.title, x.images?.[0] ?? "", cut(x.addedAt)] as const).filter((x) => x[3]).sort((a, b) => b[3] - a[3]).slice(0, 40);
  const a = articles.map((x) => [x.slug, tr(x.title, locale), "", cut(x.published_at)] as const).filter((x) => x[3]);
  return NextResponse.json({ p, a }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } });
}
