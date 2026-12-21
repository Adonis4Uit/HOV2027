import { ascendant, eclipticLongitude, ELEMENT_OF, norm360, toZodiac, type Body } from "@hov/astro";
import { DateTime } from "luxon";
import { NextResponse } from "next/server";
import { cityById } from "@/lib/cities";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const BODIES: Body[] = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
const MODE: Record<string, "cardinal" | "fixed" | "mutable"> = { aries: "cardinal", cancer: "cardinal", libra: "cardinal", capricorn: "cardinal", taurus: "fixed", leo: "fixed", scorpio: "fixed", aquarius: "fixed", gemini: "mutable", virgo: "mutable", sagittarius: "mutable", pisces: "mutable" };
const ASPECTS: [string, number, number][] = [["conjunction", 0, 8], ["sextile", 60, 5], ["square", 90, 7], ["trine", 120, 7], ["opposition", 180, 8]];

/**
 * The full birth chart for the «Full birth chart» HOV report: the seven classical planets with sign, degree, decan,
 * retrograde, whole-sign house; ascendant and midheaven (with a birth time and place); elements, modalities and the
 * major aspects. Nothing is stored. POST { date, time?, cityId? }.
 */
export async function POST(req: Request) {
  let b: { date?: unknown; time?: unknown; cityId?: unknown };
  try { b = await req.json(); } catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }
  const date = typeof b.date === "string" && DATE.test(b.date) ? b.date : null;
  if (!date) return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  const time = typeof b.time === "string" && TIME.test(b.time) ? b.time : null;
  const city = typeof b.cityId === "number" ? cityById(b.cityId) : null;
  const zone = city?.timeZone ?? "UTC";
  const local = DateTime.fromISO(`${date}T${time ?? "12:00"}`, { zone });
  if (!local.isValid) return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  const when = local.toUTC().toJSDate();
  const next = new Date(when.getTime() + 86400_000);
  const exact = !!(time && city);

  const planets = BODIES.map((body) => {
    const lon = eclipticLongitude(body, when);
    const z = toZodiac(lon);
    const retro = body !== "Sun" && body !== "Moon" && norm360(eclipticLongitude(body, next) - lon + 180) - 180 < 0;
    return { body, lon: Math.round(lon * 100) / 100, sign: z.sign, degree: Math.round(z.degree * 10) / 10, decan: z.decan, retrograde: retro };
  });
  let asc: ReturnType<typeof toZodiac> | null = null;
  let mc: ReturnType<typeof toZodiac> | null = null;
  if (exact) {
    asc = toZodiac(ascendant(when, city!.latitude, city!.longitude));
    // Midheaven from the local sidereal time and the obliquity (good to a fraction of a degree).
    const A = await import("astronomy-engine");
    const t = A.MakeTime(when);
    const ramc = norm360(A.SiderealTime(t) * 15 + city!.longitude) * (Math.PI / 180);
    const eps = A.e_tilt(t).tobl * (Math.PI / 180);
    mc = toZodiac(norm360((Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) * 180) / Math.PI));
  }
  // Whole-sign houses from the ascendant sign (only with an exact time and place).
  const SIGNS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
  const houseOf = (sign: string) => (asc ? ((SIGNS.indexOf(sign) - SIGNS.indexOf(asc.sign) + 12) % 12) + 1 : null);
  const withHouse = planets.map((p) => ({ ...p, house: houseOf(p.sign) }));
  const elements: Record<string, number> = { fire: 0, earth: 0, air: 0, water: 0 };
  const modes: Record<string, number> = { cardinal: 0, fixed: 0, mutable: 0 };
  for (const p of planets) { elements[ELEMENT_OF[p.sign]] = (elements[ELEMENT_OF[p.sign]] ?? 0) + 1; modes[MODE[p.sign]!] = (modes[MODE[p.sign]!] ?? 0) + 1; }
  const aspects: { a: string; b: string; type: string; orb: number }[] = [];
  for (let i = 0; i < planets.length; i++) for (let j = i + 1; j < planets.length; j++) {
    const d = Math.abs(norm360(planets[i]!.lon - planets[j]!.lon + 180) - 180);
    for (const [type, angle, orb] of ASPECTS) if (Math.abs(d - angle) <= orb) aspects.push({ a: planets[i]!.body, b: planets[j]!.body, type, orb: Math.round(Math.abs(d - angle) * 10) / 10 });
  }
  // The Moon can change sign during a day: without a time, say so.
  const moonDay = !time ? new Set([0, 23.99].map((h) => toZodiac(eclipticLongitude("Moon", local.startOf("day").plus({ hours: h }).toUTC().toJSDate())).sign)).size > 1 : false;
  return NextResponse.json({
    method: "Tropical zodiac, geocentric, whole-sign houses",
    birth: { date, time, place: city ? `${city.name}, ${city.country}` : null, timeKnown: !!time, placeKnown: !!city },
    planets: withHouse,
    ascendant: asc ? { sign: asc.sign, degree: Math.round(asc.degree * 10) / 10 } : null,
    midheaven: mc ? { sign: mc.sign, degree: Math.round(mc.degree * 10) / 10 } : null,
    elements, modalities: modes, aspects,
    notes: [...(!exact ? ["No exact birth time and place: no ascendant, midheaven or houses."] : []), ...(moonDay ? ["The Moon changed sign on that day: its sign is uncertain."] : [])],
  }, { headers: { "Cache-Control": "no-store" } });
}
