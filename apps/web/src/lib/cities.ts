// Server-side city lookup for birth places. Data: GeoNames cities with 15,000+ people
// (CC BY 4.0, https://www.geonames.org), built by scripts/build-cities.mjs.
import raw from "@/data/cities.json";

type Row = [id: number, name: string, country: string, region: string, lat: number, lon: number, tz: string, pop: number, keys: string];

export interface City {
  id: number;
  name: string;
  country: string;
  region: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}

const ROWS = raw as unknown as Row[];
const BY_ID = new Map<number, Row>(ROWS.map((r) => [r[0], r]));
const KEYS = ROWS.map((r) => r[8].split("|"));

export const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLowerCase().trim();

const toCity = (r: Row): City => ({
  id: r[0], name: r[1], country: r[2], region: r[3], latitude: r[4], longitude: r[5], timeZone: r[6],
});

export function cityById(id: number): City | null {
  const r = BY_ID.get(id);
  return r ? toCity(r) : null;
}

/**
 * Finds cities whose name, or another name of theirs, starts with the query (then, from three
 * letters, contains it). Rows are sorted by population, so big cities come first in each tier.
 * "Krakow, pl" narrows to a country code.
 */
export function searchCities(query: string, limit = 8): City[] {
  const [namePart, countryPart] = query.split(",").map((s) => fold(s ?? ""));
  if (!namePart || namePart.length < 2) return [];
  const cc = countryPart && countryPart.length === 2 ? countryPart.toUpperCase() : null;
  const prefix: Row[] = [];
  const inner: Row[] = [];
  for (let i = 0; i < ROWS.length && prefix.length < limit; i++) {
    const r = ROWS[i]!;
    if (cc && r[2] !== cc) continue;
    const keys = KEYS[i]!;
    if (keys.some((k) => k.startsWith(namePart))) prefix.push(r);
    else if (namePart.length >= 3 && inner.length < limit && keys.some((k) => k.includes(namePart))) inner.push(r);
  }
  return [...prefix, ...inner].slice(0, limit).map(toCity);
}
