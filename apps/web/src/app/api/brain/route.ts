import { brainExcerpt } from "@/lib/brain/excerpt";
import { getSettings } from "@/lib/settings";
import type { Lang } from "@/lib/tarot";

/**
 * The notes of the brain about some placements, for the AI functions (reports, in-depth readings). POST { facts, lang, style?, max? } → text.
 * Only signs, numbers and arcana are read out of `facts`; nothing is stored. Switch: Options › «The library in the AI texts» (brainNotes).
 */
export async function POST(req: Request) {
  const empty = () => new Response("", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const raw = await req.text();
  if (raw.length > 40_000) return new Response("too long", { status: 413 });
  let b: { facts?: unknown; lang?: unknown; style?: unknown; max?: unknown };
  try { b = JSON.parse(raw); } catch { return new Response("json", { status: 400 }); }
  if ((await getSettings()).features.brainNotes === false) return empty();
  const lang = (["pl", "en", "it"].includes(String(b.lang)) ? b.lang : "en") as Lang, max = Math.min(8000, Math.max(500, Number(b.max) || 4200));
  return new Response(await brainExcerpt(b.facts, lang, b.style === true, max), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
