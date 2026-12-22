import { NextResponse } from "next/server";
import { minorBase, minorPatches } from "@/lib/minor-server";
import { minorImage, minorName, minorSlug, RANKS, SUITS } from "@/lib/minor";
import type { Lang } from "@/lib/tarot";

/** The 56 minor arcana for the spreads (loaded only by who asks for all 78 cards): [name, picture, words, style, shadow], cups to swords. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("l"), l: Lang = q === "en" || q === "it" ? q : "pl";
  const p = await minorPatches();
  const cards = SUITS.flatMap((s) => RANKS.map((r) => {
    const x = p[minorSlug(s, r)], b = minorBase(s, r, l);
    return [x?.name?.[l]?.trim() || minorName(s, r)[l], x?.image || minorImage(s, r, true), x?.keywords?.[l]?.length ? x.keywords[l] : b.keywords, x?.style?.[l]?.trim() || b.style, x?.shadow?.[l]?.trim() || b.shadow, x?.image ? 1 : 0];
  }));
  return NextResponse.json(cards, { headers: { "Cache-Control": "public, max-age=600, stale-while-revalidate=86400" } });
}
