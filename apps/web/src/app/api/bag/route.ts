import { NextResponse } from "next/server";
import { bagOf } from "@/lib/bag-item";
import { available, isRoped } from "@/lib/catalog";

/** The pieces of a saved bag that can still be bought, ready for the bag (the link of the «bag that waits» e-mail opens on any device). */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, locale = q.get("locale") ?? undefined;
  const ids = (q.get("ids") ?? "").split(",").filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 40);
  if (!ids.length) return NextResponse.json([]);
  const want = new Set(ids), list = (await available(locale)).filter((p) => p.id && want.has(p.id) && !p.reserved && !isRoped(p)).map(bagOf);
  return NextResponse.json(list, { headers: { "Cache-Control": "public, max-age=30" } });
}
