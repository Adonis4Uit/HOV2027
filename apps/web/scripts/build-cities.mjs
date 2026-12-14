// Builds src/data/cities.json from GeoNames dumps (CC BY 4.0, https://www.geonames.org):
//   cities15000.txt and admin1CodesASCII.txt from https://download.geonames.org/export/dump/
// Usage: node scripts/build-cities.mjs <dir with the two files>
// Each row: [geonameId, name, countryCode, region, lat, lon, timeZone, population, searchKeys]
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) throw new Error("usage: node scripts/build-cities.mjs <geonames dir>");

const fold = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLowerCase();
const latin = /^[\p{Script=Latin}\s'’.\-()]+$/u;

const regions = new Map(
  readFileSync(join(dir, "admin1CodesASCII.txt"), "utf8").trim().split("\n")
    .map((l) => l.split("\t")).map(([code, name]) => [code, name]),
);

const rows = [];
for (const line of readFileSync(join(dir, "cities15000.txt"), "utf8").trim().split("\n")) {
  const f = line.split("\t");
  const [id, name, ascii, alt, lat, lon, , , cc, , a1, , , , pop, , , tz] = f;
  if (!tz) continue;
  const population = Number(pop) || 0;
  const keys = new Set([fold(name), fold(ascii)]);
  // Other names (Warszawa for Warsaw, Cracovia for Kraków) only for cities of 50,000+, to keep the file small.
  if (population >= 50000 && alt) {
    for (const a of alt.split(",")) {
      if (keys.size >= 60) break;
      if (a.length > 2 && latin.test(a)) keys.add(fold(a));
    }
  }
  keys.delete("");
  rows.push([
    Number(id), name, cc, regions.get(`${cc}.${a1}`) ?? "",
    Math.round(Number(lat) * 1e4) / 1e4, Math.round(Number(lon) * 1e4) / 1e4,
    tz, population, [...keys].join("|"),
  ]);
}
rows.sort((a, b) => b[7] - a[7]);
writeFileSync(new URL("../src/data/cities.json", import.meta.url), JSON.stringify(rows));
console.log(`cities.json: ${rows.length} cities`);
