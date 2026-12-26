import { NextResponse } from "next/server";
import { MORE_TITLE, moreFor } from "@/lib/brain/more";
import { readTarot, tarotFaces } from "@/lib/brain/tarot-read";
import { TOPICS, type Topic } from "@/lib/spreads";
import { WAYS, type Way } from "@/lib/tarot-rooms";

/**
 * A finished reading from the house brain (no AI, no cost, nothing saved): the browser sends the cards that came out, the server answers with their texts and the
 * crossings. POST { room, spread, topic, deck, lang, q?, cards: [{n, rev}] }. The question is only read to understand the subject: it is not kept.
 */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = (await req.json()) as Record<string, unknown>; } catch { return NextResponse.json({ error: "json" }, { status: 400 }); }
  const cards = Array.isArray(b.cards) ? b.cards.slice(0, 13).map((c) => ({ n: Number((c as { n?: unknown })?.n), rev: (c as { rev?: unknown })?.rev === true })) : [];
  const lang = b.lang === "en" || b.lang === "it" ? b.lang : "pl", room = b.room === "couture" ? "couture" : "classic";
  const r = await readTarot({
    room, spread: String(b.spread ?? ""), topic: TOPICS.includes(b.topic as Topic) ? (b.topic as Topic) : "general",
    deck: String(b.deck ?? ""), lang, q: String(b.q ?? "").slice(0, 240), cards,
    way: WAYS.includes(b.way as Way) ? (b.way as Way) : undefined, me: Number(b.me) || undefined,
    extra: (Array.isArray(b.extra) ? b.extra.slice(0, 10) : []).map((x) => { const e = (x ?? {}) as Record<string, unknown>; return { n: Number(e.n), rev: e.rev === true, kind: e.kind === "jump" || e.kind === "under" ? e.kind : ("clear" as const), of: Number.isInteger(e.of) ? Number(e.of) : undefined }; }),
    names: Array.isArray(b.names) ? [String(b.names[0] ?? ""), String(b.names[1] ?? "")] : undefined, asks: Array.isArray(b.asks) ? b.asks.slice(0, 6).map(String) : undefined,
  });
  const more = r ? await moreFor(cards.map((c) => `card:${c.n}`), lang, room === "couture") : [];
  return r ? NextResponse.json(more.length ? { ...r, more: { title: MORE_TITLE[lang], rows: more } } : r, { headers: { "Cache-Control": "no-store" } }) : NextResponse.json({ error: "spread" }, { status: 400 });
}

/** The faces of a deck (names and pictures only): ?room=&deck=&lang=, one card with &n=. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, lang = q.get("lang"), n = Number(q.get("n"));
  return NextResponse.json(await tarotFaces(q.get("room") === "couture" ? "couture" : "classic", String(q.get("deck") ?? ""), lang === "en" || lang === "it" ? lang : "pl", Number.isInteger(n) && n > 0 && n < 79 ? n : undefined), { headers: { "Cache-Control": "public, max-age=600" } });
}
