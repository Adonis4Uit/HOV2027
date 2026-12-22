"use client";
/** The natal chart from the site, or calculated on the phone when there is no network (same formulas). */
type Ask = { date: string; time?: string; cityId?: number };
type City = { id: number; timeZone: string; latitude: number; longitude: number };
const CITY = "hov.city.";

export async function natalChart(q: Ask): Promise<{ chart?: unknown; city?: unknown }> {
  try {
    if (navigator.onLine === false) throw new TypeError("offline");
    const r = await fetch("/api/chart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(q) });
    const d = (await r.json()) as { chart?: unknown; city?: City };
    // The birthplace's coordinates stay on this phone, so the next chart can be made without the network.
    if (d.city?.id) try { localStorage.setItem(CITY + d.city.id, JSON.stringify({ id: d.city.id, timeZone: d.city.timeZone, latitude: d.city.latitude, longitude: d.city.longitude })); } catch { /* storage blocked */ }
    return d;
  } catch (e) {
    let city: City | null = null;
    if (q.cityId) { try { city = JSON.parse(localStorage.getItem(CITY + q.cityId) ?? "null"); } catch { /* storage blocked */ } }
    // Time and place matter for the Ascendant and the Moon: without the place, no guess.
    if (q.time && !city) throw e;
    const { computeChart } = await import("@hov/astro");
    return { chart: computeChart({ date: q.date, time: q.time, timeZone: city?.timeZone ?? "UTC", latitude: city?.latitude ?? 0, longitude: city?.longitude ?? 0 }), city: city ?? undefined };
  }
}
