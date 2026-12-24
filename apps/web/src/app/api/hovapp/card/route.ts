import { NextResponse } from "next/server";
import { withDeck } from "@/lib/decks";
import { getOracle } from "@/lib/oracle";
import { arcanumIn, type Lang } from "@/lib/tarot";

/**
 * GET /api/hovapp/card?n=7&l=pl|en|it&d=<deck> — one of the 22 major arcana as the app shows it (texts edited in the dashboard, deck
 * chosen by the member), for the notification of the morning: the edge function hov-push asks it.
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, n = Number(q.get("n")), l: Lang = q.get("l") === "en" || q.get("l") === "it" ? (q.get("l") as Lang) : "pl";
  if (!Number.isInteger(n) || n < 1 || n > 22) return NextResponse.json({ error: "card" }, { status: 400 });
  const o = await getOracle(), deck = o.decks.find((d) => d.slug === q.get("d")) ?? o.decks[0];
  const a = arcanumIn(withDeck(o.arcana, deck), n);
  return NextResponse.json({ n, title: a.title[l], style: a.style[l], words: a.keywords[l], image: `/api/hovapp/card/image?n=${n}${deck ? `&d=${encodeURIComponent(deck.slug)}` : ""}` }, { headers: { "Cache-Control": "public, max-age=600, stale-while-revalidate=86400" } });
}
