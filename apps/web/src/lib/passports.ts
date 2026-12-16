/** Helpers for Venus Passports (yours and the people you keep), shared by the site and the HOV APP. Client-safe. */
import { SIGNS, type Sign } from "@hov/astro/zodiac";

export type PassportCard = { id: string; name: string; relation: string; date: string; time: string | null; cityId: number | null; venus: string | null; sun: string | null; moon: string | null; asc: string | null; me?: boolean };

/**
 * Query string that opens a passport in any calculator (Venus calculator, Matrix, numbers, readings).
 * Someone else's passport carries s=1 and its id (pid): the pages then calculate for that person and
 * never write the result into your own astral profile.
 */
export const passportQs = (c: Pick<PassportCard, "date" | "time" | "cityId" | "name" | "me"> & { id?: string }) =>
  `d=${c.date}${c.time && c.cityId ? `&t=${c.time.slice(0, 5)}` : ""}${c.cityId ? `&c=${c.cityId}` : ""}${c.me ? "&me=1" : `&n=${encodeURIComponent(c.name)}&s=1${c.id && /^[0-9a-f-]{36}$/i.test(c.id) ? `&pid=${c.id}` : ""}`}`;

/** Days to the next birthday (0 = today) and the age they turn. */
export function nextBirthday(date: string, now = new Date()): { days: number; turns: number } {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), m - 1, d);
  if (next < today) next = new Date(now.getFullYear() + 1, m - 1, d);
  return { days: Math.round((next.getTime() - today.getTime()) / 86_400_000), turns: next.getFullYear() - y };
}

const ASPECT = ["same", "quiet", "sextile", "square", "trine", "quiet", "opposition"] as const;
export type SignAspect = (typeof ASPECT)[number];
/** The relation of two signs on the wheel (used for "today's sky for them": the Moon of the day on their Venus). */
export function signAspect(a: Sign, b: Sign): SignAspect {
  const d = (SIGNS.indexOf(a) - SIGNS.indexOf(b) + 12) % 12;
  return ASPECT[Math.min(d, 12 - d)]!;
}
export const isSign = (v: unknown): v is Sign => (SIGNS as readonly string[]).includes(String(v));
