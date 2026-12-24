import { eclipticLongitude, toZodiac } from "@hov/astro";
import { SIGNS, type Sign } from "@hov/astro/zodiac";

export const runtime = "nodejs";
const UA = { "User-Agent": "HouseOfVenus/1.0 (https://houseofvenus.pl; hov@houseofvenus.pl)" };
const API = "https://www.wikidata.org/w/api.php?format=json&";
const memo = new Map<string, { at: number; list: unknown[] }>();
const calls = new Map<string, { at: number; n: number }>();
const signAt = (b: "Sun" | "Venus", d: string, h: string) => toZodiac(eclipticLongitude(b, new Date(`${d}T${h}:00Z`))).sign as Sign;

type Claim = { rank?: string; mainsnak: { datavalue?: { value: { id?: string; time?: string; precision?: number } } } };
type Entity = { labels?: Record<string, { value: string }>; descriptions?: Record<string, { value: string }>; claims?: Record<string, Claim[]>; sitelinks?: Record<string, unknown> };

/**
 * GET /api/famous?q=name&l=it: well-known adults by name on Wikidata, with the signs of their Sun and Venus.
 * Only people with articles in at least ten languages and one certain day of birth: never private people.
 */
export async function GET(req: Request) {
  const u = new URL(req.url), q = (u.searchParams.get("q") ?? "").trim().slice(0, 60), l = ["pl", "en", "it"].includes(u.searchParams.get("l") ?? "") ? u.searchParams.get("l")! : "en";
  const send = (list: unknown[], status = 200) => Response.json({ list }, { status, headers: { "Cache-Control": status === 200 ? "public, max-age=86400" : "no-store" } });
  if (q.length < 3) return send([]);
  const key = `${l}:${q.toLowerCase()}`, hit = memo.get(key);
  if (hit && Date.now() - hit.at < 86_400_000) return send(hit.list);
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || "?", c = calls.get(ip);
  if (c && Date.now() - c.at < 60_000) { if (c.n >= 12) return send([], 429); c.n++; } else calls.set(ip, { at: Date.now(), n: 1 });
  if (calls.size > 5000) calls.clear();
  try {
    const get = async (x: string) => { const r = await fetch(API + x, { headers: UA, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
    const found = (await get(new URLSearchParams({ action: "wbsearchentities", search: q, language: l, uselang: l, type: "item", limit: "10" }).toString())) as { search?: { id: string }[] };
    const ids = (found.search ?? []).map((x) => x.id);
    if (!ids.length) { memo.set(key, { at: Date.now(), list: [] }); return send([]); }
    const d = (await get(new URLSearchParams({ action: "wbgetentities", ids: ids.join("|"), props: "labels|descriptions|claims|sitelinks", languages: `${l}|en|mul` }).toString())) as { entities: Record<string, Entity> };
    const adult = new Date(); adult.setUTCFullYear(adult.getUTCFullYear() - 18);
    const list = ids.flatMap((id) => {
      const e = d.entities[id];
      if (!e?.claims?.P31?.some((x) => x.mainsnak.datavalue?.value.id === "Q5") || Object.keys(e.sitelinks ?? {}).length < 10) return [];
      const all = (e.claims.P569 ?? []).filter((x) => x.rank !== "deprecated"), best = all.filter((x) => x.rank === "preferred"), use = best.length ? best : all;
      const days = new Set(use.filter((x) => x.mainsnak.datavalue?.value.precision === 11).map((x) => x.mainsnak.datavalue!.value.time!.slice(1, 11)));
      const date = [...days][0];
      if (days.size !== 1 || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < "1700" || new Date(date) > adult) return [];
      const venus = signAt("Venus", date, "12:00"), a = signAt("Venus", date, "00:00"), b = signAt("Venus", date, "23:59"), or = a !== venus ? a : b !== venus ? b : undefined;
      const say = (m?: Record<string, { value: string }>) => m?.[l]?.value ?? m?.en?.value ?? m?.mul?.value ?? "";
      return [{ name: say(e.labels), note: say(e.descriptions), date, sun: signAt("Sun", date, "12:00"), venus, ...(or && SIGNS.includes(or) ? { or } : {}) }];
    }).filter((x) => x.name).slice(0, 6);
    if (memo.size > 2000) memo.clear();
    memo.set(key, { at: Date.now(), list });
    return send(list);
  } catch {
    return send([], 503);
  }
}
