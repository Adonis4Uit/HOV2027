import { longitudeOf } from "@hov/astro/cycles";
import { type NextRequest, NextResponse } from "next/server";
import { signAt } from "@/lib/born";
import { type WeatherNow, skyOf } from "@/lib/secrets";
import { getSettings } from "@/lib/settings";

/**
 * D13: the weather of the next hours above a city, for /venus/secrets/weather. Data: MET Norway (api.met.no, CC BY 4.0, written on the page).
 * The place comes from the visitor's choice of a city, is rounded to two decimals and is not kept anywhere. The answer is shared for half an hour.
 */
type Entry = { time: string; data: { instant: { details: { air_temperature?: number; wind_speed?: number } }; next_1_hours?: { summary: { symbol_code: string } }; next_6_hours?: { summary: { symbol_code: string } } } };
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, lat = Number(q.get("lat")), lon = Number(q.get("lon"));
  if (!q.get("lat") || !q.get("lon") || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) return NextResponse.json({ error: "place" }, { status: 400 });
  if ((await getSettings()).features.venusWeather === false) return NextResponse.json({ error: "off" }, { status: 404 });
  try {
    const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`, { headers: { "user-agent": "HouseOfVenus/1.0 https://houseofvenus.pl" }, next: { revalidate: 1800 }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error(String(r.status));
    const list = ((await r.json()) as { properties: { timeseries: Entry[] } }).properties.timeseries, now = Date.now();
    const next = list.filter((e) => { const h = (Date.parse(e.time) - now) / 36e5; return h > -1 && h <= 8; }), first = next[0];
    if (!first) throw new Error("empty");
    const n = (e: Entry, k: "air_temperature" | "wind_speed") => e.data.instant.details[k] ?? 0;
    const t = n(first, "air_temperature"), wind = Math.max(...next.map((e) => n(e, "wind_speed")));
    const codes = next.slice(0, 6).flatMap((e) => [e.data.next_1_hours?.summary.symbol_code ?? ""]).concat(first.data.next_6_hours?.summary.symbol_code ?? "");
    const out: WeatherNow = { sky: skyOf({ t: Math.max(...next.map((e) => n(e, "air_temperature"))), wind, codes }), t: Math.round(t), wind: Math.round(wind * 3.6), moon: signAt(longitudeOf("Moon", new Date())) };
    return NextResponse.json(out, { headers: { "cache-control": "public, max-age=900, s-maxage=1800" } });
  } catch (e) {
    console.error("weather", String(e).slice(0, 120));
    return NextResponse.json({ error: "weather" }, { status: 502 });
  }
}
