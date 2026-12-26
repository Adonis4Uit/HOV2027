import { NextResponse } from "next/server";
import { askHelp } from "@/lib/brain/ask-help";
import { brainFix } from "@/lib/brain/fix";
import { getSettings } from "@/lib/settings";
import { openSpreads } from "@/lib/tarot-rooms";

/** F18: POST { text, room, lang, full } → three questions with their spread. The text is read on the spot and not kept. */
export async function POST(req: Request) {
  let b: Record<string, unknown>; try { b = (await req.json()) as Record<string, unknown>; } catch { return NextResponse.json({ error: "json" }, { status: 400 }); }
  const room = b.room === "couture" ? "couture" : "classic", [{ tarotRooms }] = await Promise.all([getSettings(), brainFix()]); if (!tarotRooms[room].on || !tarotRooms[room].helpQ) return NextResponse.json({ error: "off" }, { status: 404 });
  const open = openSpreads(tarotRooms, room).filter((s) => !s.minors || b.full === true).map((s) => s.id);
  return NextResponse.json(askHelp(String(b.text ?? ""), room, b.lang === "en" || b.lang === "it" ? b.lang : "pl", open), { headers: { "Cache-Control": "no-store" } });
}
