// The four seasons of the year (north), from the longitude of the Sun: fine to a few minutes, more than a date needs.
export type Season = { n: 1 | 2 | 3 | 4; year: number; ref: string; from: Date; to: Date };
const R = Math.PI / 180;
function sun(ms: number) { const d = ms / 86_400_000 - 10957.5, g = (357.529 + 0.98560028 * d) * R; return (((280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g) - 0.0057) % 360) + 360) % 360; }
/** The moment the Sun reaches 0, 90, 180 or 270 degrees in a given year. */
function start(n: number, year: number) {
  const want = (n - 1) * 90; let t = Date.UTC(year, n * 3 - 1, 21);
  for (let i = 0; i < 6; i++) { const off = ((want - sun(t) + 540) % 360) - 180; t += (off / 0.98564736) * 86_400_000; }
  return new Date(t);
}
export function seasonOf(on: Date): Season {
  let year = on.getUTCFullYear(), n = 4;
  while (n > 0 && start(n, year) > on) n--;
  if (!n) { n = 4; year--; }
  return { n: n as Season["n"], year, ref: `${year}-${n}`, from: start(n, year), to: n === 4 ? start(1, year + 1) : start(n + 1, year) };
}
export const seasonFromRef = (ref: string) => { const m = /^(\d{4})-([1-4])$/.exec(ref); return m ? { year: Number(m[1]), n: Number(m[2]) as Season["n"] } : null; };
/** «Winter 2026/27», the others only one year. */
export const seasonYear = (s: { n: number; year: number }) => (s.n === 4 ? `${s.year}/${String((s.year + 1) % 100).padStart(2, "0")}` : String(s.year));
