import type { Sign } from "@hov/astro/zodiac";
import { SIGNS } from "@hov/astro/zodiac";

export type BornCity = { id: number; name: string; country: string; region: string; timeZone: string };
export type Born = { date: string; time: string; city: BornCity | null };
const shift = (zone: string, t: number) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(new Date(t)).map((x) => [x.type, Number(x.value)])) as Record<string, number>;
  return Date.UTC(p.year!, p.month! - 1, p.day, p.hour, p.minute, p.second) - Math.floor(t / 1000) * 1000;
};
/** The exact instant of a day and an hour of the clock in a place (noon when the hour is not known). */
export function instantOf(date: string, time = "", zone = ""): Date {
  const want = Date.parse(`${date}T${time || "12:00"}:00Z`);
  if (!zone) return new Date(want);
  try { let t = want - shift(zone, want); t = want - shift(zone, t); return new Date(t); } catch { return new Date(want); }
}
export const bornAt = (b: Born) => instantOf(b.date, b.time, b.city?.timeZone);
export const signAt = (lon: number): Sign => SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)]!;
export const okBirth = (d: string) => /^(19[2-9]\d|20\d\d)-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && Date.parse(d) <= Date.now();
export type MoonShape = "new" | "waxC" | "first" | "waxG" | "full" | "wanG" | "last" | "wanC";
export const moonShape = (angle: number): MoonShape => (["new", "waxC", "first", "waxG", "full", "wanG", "last", "wanC"] as const)[Math.floor(((angle + 22.5) % 360) / 45)]!;

export type Place = { latitude: number; longitude: number; timeZone: string };
/** The coordinates of a city of the list (remembered on this device, so the page works without network the next time). */
export async function placeOf(cityId: number): Promise<Place | null> {
  const key = `hov.city.${cityId}`;
  try { const v = JSON.parse(localStorage.getItem(key) ?? "null") as Place | null; if (v && Number.isFinite(v.latitude)) return v; } catch { /* storage blocked */ }
  try {
    const r = await fetch("/api/portrait", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: "2000-01-01", cityId }) });
    const c = ((await r.json()) as { city?: (Place & { id: number }) | null }).city ?? null;
    if (c) try { localStorage.setItem(key, JSON.stringify(c)); } catch { /* no room */ }
    return c;
  } catch { return null; }
}
