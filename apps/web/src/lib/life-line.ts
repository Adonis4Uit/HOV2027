/** «The line of your life» (C21): the passages everyone lives at about the same age, with the real dates. Words: messages «LifeLine.e». */
import type { AnyBody } from "@hov/astro/cycles";

export type LifeWho = "Jupiter" | "Saturn" | "Uranus" | "Neptune" | "Pluto" | "Chiron" | "Node";
/** Key, who moves, how far from the place at birth, between which ages to look. */
const PLAN = [
  ["j12", "Jupiter", 0, 10.5, 13.2], ["s14", "Saturn", 180, 12.5, 17], ["n18", "Node", 0, 18.61, 0], ["u21", "Uranus", 90, 17.5, 25], ["j24", "Jupiter", 0, 22.4, 25.1], ["s29", "Saturn", 0, 27.5, 31.7], ["j36", "Jupiter", 0, 34.2, 37],
  ["n37", "Node", 0, 37.23, 0], ["p38", "Pluto", 90, 34, 72], ["ne41", "Neptune", 90, 37, 46], ["u42", "Uranus", 180, 36.5, 46], ["s44", "Saturn", 180, 42, 47], ["j48", "Jupiter", 0, 46, 48.9], ["c50", "Chiron", 0, 48, 53], ["n56", "Node", 0, 55.84, 0],
  ["s59", "Saturn", 0, 56.8, 61], ["j60", "Jupiter", 0, 57.8, 60.8], ["u63", "Uranus", 270, 57, 68], ["j72", "Jupiter", 0, 69.7, 72.7], ["s73", "Saturn", 180, 71.3, 76.3], ["j83", "Jupiter", 0, 81.5, 84.5], ["u84", "Uranus", 0, 81, 87],
] as const satisfies readonly (readonly [string, LifeWho, 0 | 90 | 180 | 270, number, number])[];
export type LifeKey = (typeof PLAN)[number][0];
export type LifeEvent = { key: LifeKey; who: LifeWho; way: 0 | 90 | 180; from: Date; to: Date; /** How many exact passages. */ n: number; /** Age at the first one. */ age: number; /** Beyond the table of Chiron: only the year is sure. */ about?: boolean };
const DAY = 864e5, YEAR = 365.2425 * DAY;
/** All the passages of a life, in order of date. */
export async function lifeEvents(birth: Date): Promise<LifeEvent[]> {
  const { passages, longitudeOf, chiron, gap } = await import("@hov/astro/cycles"), at = (y: number) => new Date(birth.getTime() + y * YEAR), out: LifeEvent[] = [], ch0 = chiron(birth);
  for (const [key, who, angle, a, b] of PLAN) {
    const way = (angle === 270 ? 90 : angle) as 0 | 90 | 180, put = (hits: Date[], about?: boolean) => { if (hits.length) out.push({ key, who, way, from: hits[0]!, to: hits.at(-1)!, n: hits.length, age: Math.floor((hits[0]!.getTime() - birth.getTime()) / YEAR), about }); };
    if (who === "Node") { put([at(a)]); continue; }
    if (who === "Chiron") {
      const hits: Date[] = []; let was = ch0 === null ? null : chiron(at(a));
      for (let t = at(a).getTime(); ch0 !== null && was !== null && t < at(b).getTime(); t += 5 * DAY) { const v = chiron(new Date(t + 5 * DAY)); if (v === null) { was = null; break; } const x = gap(was, ch0), y = gap(v, ch0); if (x * y <= 0 && Math.abs(x - y) < 90) hits.push(new Date(t + (Math.abs(x) / (Math.abs(x - y) || 1)) * 5 * DAY)); was = v; }
      if (was === null && !hits.length) put([at(50.5)], true); else put(hits); continue;
    }
    const hits = passages(who as AnyBody, (longitudeOf(who as AnyBody, birth) + angle) % 360, at(a), at(b), who === "Jupiter" || who === "Saturn" ? 9 : 14);
    // Pluto is slow and uneven: only the first crossing with its returns, not the ones years later.
    put(hits.filter((h) => h.getTime() - hits[0]!.getTime() < 4 * YEAR));
  }
  return out.sort((x, y) => x.from.getTime() - y.from.getTime());
}
