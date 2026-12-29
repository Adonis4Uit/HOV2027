import { NextResponse } from "next/server";
import { personOut } from "@/lib/arc-person";
import { arcOut, hasPack, programs, yearTexts } from "@/lib/arc-style";
import { getSettings } from "@/lib/settings";
import type { Lang } from "@/lib/tarot";

/**
 * N103. GET ?w=style&n=3 → the style of an arcanum; ?w=year&k=7,12,19 → the numbers of a year; ?w=programs&open=9-12-3 → the programs. Without the pack only what
 * is free (setting «style»). No date and no name come here: the browser works out the numbers.
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, l = q.get("lang"), lang: Lang = l === "en" || l === "it" ? l : "pl", [s, full] = await Promise.all([getSettings("matrix"), hasPack()]), cfg = s.style, f = s.features as Record<string, boolean>;
  const send = (x: unknown) => NextResponse.json(x, { headers: { "Cache-Control": "private, max-age=60", Vary: "Cookie" } }), none = () => NextResponse.json({ error: "off" }, { status: 404 });
  if (q.get("w") === "year") {
    if (f.yearCode === false) return none();
    const ask = [...new Set((q.get("k") ?? "").split(",").map(Number).filter((n) => n >= 1 && n <= 22))].slice(0, full ? 22 : cfg.free.years * 3 + 4), all = await yearTexts(lang);
    return send({ full, t: Object.fromEntries(ask.map((n) => [n, all[n]])) });
  }
  if (q.get("w") === "programs") {
    if (f.matrixPrograms === false) return none();
    return send({ full, list: await programs(lang, full, (q.get("open") ?? "").split(",").filter((x) => /^\d{1,2}-\d{1,2}-\d{1,2}$/.test(x)).slice(0, cfg.free.programs)) });
  }
  if (q.get("w") === "person") {
    const k = (q.get("k") ?? "").split(",").map(Number);
    if (f.matrixPack === false || k.length !== 9 || k.some((n) => !(Number.isInteger(n) && n >= 1 && n <= 22))) return none();
    return send(await personOut(k, lang, full, 2));
  }
  const n = Number(q.get("n"));
  if (f.arcStyle === false || !(n >= 1 && n <= 22)) return none();
  return send(await arcOut(n, lang, cfg, full));
}
