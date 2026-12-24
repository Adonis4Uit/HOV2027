import { computePortrait } from "@hov/astro";
import { NextResponse } from "next/server";
import { cityById } from "@/lib/cities";

const DATE = /^(19|20)\d{2}-\d{2}-\d{2}$/, TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const hour = (v: unknown) => (typeof v === "number" && v >= 0 && v <= 24 ? Math.floor(v) : undefined);

/** The style portrait (Ascendant, Venus, Midheaven and the rest). POST { date, time?, from?, to?, cityId? }. Nothing is stored. */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }
  const date = typeof b.date === "string" && DATE.test(b.date) ? b.date : null;
  if (!date) return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  const city = typeof b.cityId === "number" ? cityById(b.cityId) : null, time = typeof b.time === "string" && TIME.test(b.time) ? b.time : undefined;
  try {
    const portrait = computePortrait({ date, time, from: hour(b.from), to: hour(b.to), place: city ? { timeZone: city.timeZone, latitude: city.latitude, longitude: city.longitude } : undefined });
    return NextResponse.json({ portrait, city: city && { id: city.id, timeZone: city.timeZone, latitude: city.latitude, longitude: city.longitude } }, { headers: { "Cache-Control": "no-store" } });
  } catch { return NextResponse.json({ error: "invalid_date" }, { status: 400 }); }
}
