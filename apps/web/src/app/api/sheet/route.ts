import { NextResponse } from "next/server";
import { cleanMatrix, readMatrix } from "@/lib/brain/matrix-read";
import { cleanFacts, readNumbers } from "@/lib/brain/number-read";
import { cleanSky, readSky } from "@/lib/brain/sky-read";
import { MORE_TITLE, moreFor } from "@/lib/brain/more";
import type { Sheet } from "@/lib/sheet";
import type { Lang } from "@/lib/tarot";

/** The sheets added by hand in the library (Admin › Astro › Library of the readings) become one more chapter. */
async function withMore(s: Sheet, keys: string[], lang: Lang): Promise<Sheet> {
  const rows = (await moreFor(keys, lang, s.couture)).map((m) => ({ label: m.title || "House of Venus", text: m.text }));
  return rows.length ? { ...s, sections: [...s.sections, { k: "more", title: MORE_TITLE[lang], kind: "rows", rows }] } : s;
}

/**
 * A finished reading of the numbers, of the Matrix (N67) or of the birth chart (N71) from the house brain: no AI, no cost, nothing saved.
 * POST { about: "number" | "matrix" | "sky", room, lang, facts }. Only numbers come in, never the date of birth nor the name.
 */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = (await req.json()) as Record<string, unknown>; } catch { return NextResponse.json({ error: "json" }, { status: 400 }); }
  const lang: Lang = b.lang === "en" || b.lang === "it" ? b.lang : "pl", couture = b.room === "couture", no = NextResponse.json({ error: "numbers" }, { status: 400 }), head = { headers: { "Cache-Control": "no-store" } };
  if (b.about === "matrix") { const f = cleanMatrix(b.facts); return f ? NextResponse.json(await withMore(await readMatrix(f, couture, lang), Object.values(f.a).map((n) => `arc:${n}`), lang), head) : no; }
  if (b.about === "sky") { const f = cleanSky(b.facts); return f ? NextResponse.json(await withMore(await readSky(f, couture, lang), [...Object.entries(f.p).flatMap(([k, x]) => [`sign:${x.s}`, `${k}:${x.s}`]), ...(f.asc ? [`sign:${f.asc.s}`, `asc:${f.asc.s}`] : [])], lang), head) : no; }
  const f = cleanFacts(b.facts);
  return f ? NextResponse.json(await withMore(await readNumbers(f, couture, lang), Object.values(f.n).map((n) => `number:${n}`), lang), head) : no;
}
