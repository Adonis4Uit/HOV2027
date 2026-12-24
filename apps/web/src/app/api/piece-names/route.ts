import { NextResponse } from "next/server";
import { listProducts } from "@/lib/catalog";

/** Name and city of the pieces in a language, by address: what a browser has kept (bag, last seen) can follow the language of the page. */
export async function GET(req: Request) {
  const l = new URL(req.url).searchParams.get("locale"), locale = l === "en" || l === "it" ? l : "pl";
  const names = Object.fromEntries((await listProducts(locale)).map((p) => [p.slug, [p.title, `${p.era} · ${p.origin} · ${p.size}`]]));
  return NextResponse.json(names, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } });
}
