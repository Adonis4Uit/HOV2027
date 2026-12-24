import { NextResponse } from "next/server";
import { bagOf } from "@/lib/bag-item";
import { available, isRoped } from "@/lib/catalog";

/** The pieces of a saved bag that can still be bought, ready for the bag (the link of the «bag that waits» e-mail opens on any device). */
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 40);
  if (!ids.length) return NextResponse.json([]);
  const want = new Set(ids), list = (await available()).filter((p) => p.id && want.has(p.id) && !p.reserved && !isRoped(p)).map(bagOf);
  return NextResponse.json(list, { headers: { "Cache-Control": "public, max-age=30" } });
}
