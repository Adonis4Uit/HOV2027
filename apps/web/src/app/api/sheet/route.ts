import { NextResponse } from "next/server";
import { cleanMatrix, readMatrix } from "@/lib/brain/matrix-read";
import { cleanFacts, readNumbers } from "@/lib/brain/number-read";
import { cleanSky, readSky } from "@/lib/brain/sky-read";

/**
 * A finished reading of the numbers, of the Matrix (N67) or of the birth chart (N71) from the house brain: no AI, no cost, nothing saved.
 * POST { about: "number" | "matrix" | "sky", room, lang, facts }. Only numbers come in, never the date of birth nor the name.
 */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = (await req.json()) as Record<string, unknown>; } catch { return NextResponse.json({ error: "json" }, { status: 400 }); }
  const lang = b.lang === "en" || b.lang === "it" ? b.lang : "pl", couture = b.room === "couture", no = NextResponse.json({ error: "numbers" }, { status: 400 }), head = { headers: { "Cache-Control": "no-store" } };
  if (b.about === "matrix") { const f = cleanMatrix(b.facts); return f ? NextResponse.json(await readMatrix(f, couture, lang), head) : no; }
  if (b.about === "sky") { const f = cleanSky(b.facts); return f ? NextResponse.json(await readSky(f, couture, lang), head) : no; }
  const f = cleanFacts(b.facts);
  return f ? NextResponse.json(await readNumbers(f, couture, lang), head) : no;
}
