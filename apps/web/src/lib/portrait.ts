import type { Portrait } from "@hov/astro";
import type { Sign } from "@hov/astro/zodiac";
import type { LocalTraits } from "./venus-traits";

export type { Portrait };
/** The parts of the day somebody may remember, in hours. */
export const PARTS = { night: [0, 6], morning: [6, 12], afternoon: [12, 18], evening: [18, 24] } as const;
export type Part = keyof typeof PARTS;
export type PortraitData = { signs: Record<string, string>; signsIn: Record<string, string>; traits: Record<Sign, LocalTraits>; pics: Record<Sign, { look: string; portrait: string; still: string }> };

/** From the site, or calculated on the phone when there is no network (the place's coordinates are remembered from the last chart). */
export async function portraitOf(q: { date: string; time?: string; from?: number; to?: number; cityId?: number }): Promise<Portrait> {
  const KEY = "hov.city.";
  try {
    if (navigator.onLine === false) throw new TypeError("offline");
    const r = await fetch("/api/portrait", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(q) });
    const d = (await r.json()) as { portrait?: Portrait; city?: { id: number } | null };
    if (!d.portrait) throw new Error("no portrait");
    if (d.city) try { localStorage.setItem(KEY + d.city.id, JSON.stringify(d.city)); } catch { /* storage blocked */ }
    return d.portrait;
  } catch (e) {
    let place: { timeZone: string; latitude: number; longitude: number } | undefined;
    if (q.cityId) try { place = JSON.parse(localStorage.getItem(KEY + q.cityId) ?? "null") ?? undefined; } catch { /* storage blocked */ }
    if (q.cityId && !place) throw e;
    const { computePortrait } = await import("@hov/astro");
    return computePortrait({ date: q.date, time: q.time, from: q.from, to: q.to, place });
  }
}
