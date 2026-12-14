import { computeChart } from "@hov/astro";
import { NextResponse } from "next/server";
import { cityById } from "@/lib/cities";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Natal chart for the Astro-Style Passport. Nothing is stored: the answer is computed
 * from the date, the optional time and the birth city, then forgotten.
 */
export async function POST(req: Request) {
  let body: { date?: unknown; time?: unknown; cityId?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const { date, time, cityId } = body;
  if (typeof date !== "string" || !DATE.test(date)) return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  const year = Number(date.slice(0, 4));
  if (year < 1900 || year > new Date().getFullYear()) return NextResponse.json({ error: "date_out_of_range" }, { status: 400 });
  if (time !== undefined && time !== null && time !== "" && (typeof time !== "string" || !TIME.test(time)))
    return NextResponse.json({ error: "invalid_time" }, { status: 400 });
  const hasTime = typeof time === "string" && time !== "";
  const city = typeof cityId === "number" ? cityById(cityId) : null;
  // A birth time means nothing without the birthplace's time zone; a date alone is enough for Venus.
  if ((cityId !== undefined && cityId !== null && !city) || (hasTime && !city))
    return NextResponse.json({ error: "unknown_city" }, { status: 400 });

  try {
    const chart = computeChart({
      date,
      time: hasTime ? (time as string) : undefined,
      timeZone: city?.timeZone ?? "UTC",
      latitude: city?.latitude ?? 0,
      longitude: city?.longitude ?? 0,
    });
    return NextResponse.json({ chart, city });
  } catch {
    return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  }
}
