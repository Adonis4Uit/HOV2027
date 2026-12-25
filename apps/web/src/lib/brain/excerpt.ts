import "server-only";
// The brain for the AI (N71): out of the whole knowledge base, only the sheets about the placements, the numbers and the arcana of this
// person. The reports (hov-gen) and the in-depth readings (hov-deep) ask for it at /api/brain and put it after their rules.
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import type { Lang } from "@/lib/tarot";
import { lorePatches, lorePatchesBy } from "./lore";
import { matrixLore } from "./matrix-read";
import { moreFor } from "./more";
import { numberLore } from "./number-read";
import { skyLore } from "./sky-read";
import { styleLore } from "./style-read";

const PLANETS = ["sun", "moon", "asc", "mercury", "venus", "mars", "jupiter", "saturn"] as const;
type Planet = (typeof PLANETS)[number];
export type Placed = { signs: { p: Planet; s: Sign; h?: number }[]; numbers: { role: string; n: number }[]; arcana: { role: string; n: number }[]; cards: number[]; retro: Planet[] };
const planet = (x: unknown): Planet | null => { const k = String(x ?? "").toLowerCase().replace(/[^a-z]/g, "").replace(/sign$/, ""), a = k === "ascendant" || k === "rising" ? "asc" : k; return (PLANETS as readonly string[]).includes(a) ? (a as Planet) : null; };
const sign = (x: unknown): Sign | null => { const s = typeof x === "string" ? x.toLowerCase() : ""; return (SIGNS as readonly string[]).includes(s) ? (s as Sign) : null; };
const NUM = ["lifePath", "expression", "soulUrge", "personality", "birthday", "personalYear", "maturity"], POINT: Record<string, string> = { E: "centre", A: "personality", B: "talent", D: "karma", love: "love", money: "money", personal: "purpose", centre: "centre", personality: "personality", talent: "talent", karma: "karma", purpose: "purpose", year: "year", yearArcanum: "year" };
const int = (x: unknown, max: number) => (typeof x === "number" && Number.isInteger(x) && x >= 1 && x <= max ? x : 0);

/** Finds what it knows inside the facts of a report or of a reading, whatever their shape. Anything else is ignored. */
export function placedIn(facts: unknown): Placed {
  const o: Placed = { signs: [], numbers: [], arcana: [], cards: [], retro: [] };
  const put = (p: Planet, s: Sign, h?: number) => { if (o.signs.length < 16 && !o.signs.some((x) => x.p === p && x.s === s)) o.signs.push({ p, s, ...(h ? { h } : {}) }); };
  const add = (list: { role: string; n: number }[], role: string, n: number) => { if (n && !list.some((x) => x.role === role)) list.push({ role, n }); };
  const walk = (v: unknown, key: string, deep: number) => {
    if (!v || typeof v !== "object" || deep > 6) return;
    if (Array.isArray(v)) { for (const x of v.slice(0, 40)) walk(x, key, deep + 1); return; }
    const r = v as Record<string, unknown>, p = planet(r.body ?? r.planet) ?? planet(key), s = sign(r.sign ?? r.s);
    if (p && s) { put(p, s, int(r.house ?? r.h, 12)); if (r.retrograde === true || r.r === true) o.retro.push(p); }
    const nums = NUM.some((k) => k !== "personality" && k !== "birthday" && int(r[k], 33)), arcs = key === "points" || key === "a" || key === "yearArcanum";
    if (nums) for (const k of NUM) add(o.numbers, k, int(r[k], 33));
    if (arcs) for (const [k, role] of Object.entries(POINT)) add(o.arcana, role, int(r[k], 22));
    if (key === "cards" && int(r.n, 78) && o.cards.length < 12) o.cards.push(int(r.n, 78));
    if (key.startsWith("person") && int(r.centre, 22)) add(o.arcana, key, int(r.centre, 22));
    for (const [k, x] of Object.entries(r)) { const q = planet(k), z = sign(x); if (q && z) put(q, z); else if (k === "yearArcanum") add(o.arcana, "year", int(x, 22)); else walk(x, k, deep + 1); }
  };
  walk(facts, "", 0);
  return o;
}

const cap = (x: string) => x[0]!.toUpperCase() + x.slice(1);
/** Notes in the language of the text, ready for the prompt. `style`: the reading is about clothes. Empty when nothing is known. */
export async function brainExcerpt(facts: unknown, lang: Lang, style = false, max = 4200): Promise<string> {
  const f = placedIn(facts), [num, arc, sky, sty] = await Promise.all([lorePatches("numlore"), lorePatches("arclore"), lorePatchesBy("skylore"), lorePatchesBy("stylelore")]);
  const N = (n: number, k: string) => num[n]?.[k]?.[lang]?.trim() || (numberLore as unknown as Record<string, Record<string, Record<Lang, string>>>)[String(n)]?.[k]?.[lang] || "";
  const A = (n: number, k: string) => arc[n]?.[k]?.[lang]?.trim() || matrixLore[String(n)]?.[k]?.[lang] || "";
  const S = (g: string, k: string) => sky[g]?.[k]?.[lang]?.trim() || skyLore[g]?.[k]?.[lang] || "";
  const V = (g: string, k: string) => sty[g]?.[k]?.[lang]?.trim() || styleLore[g]?.[k]?.[lang] || "";
  // The same text for two places (the same arcanum twice) is written once, with both names.
  const lines = new Map<string, string[]>(), say = (label: string, ...t: string[]) => { const x = t.filter(Boolean).join(" "); if (x) lines.set(x, [...(lines.get(x) ?? []), label]); };
  const side = style ? "style" : "life";
  // What was added by hand comes first: it is there because somebody wanted it to be said.
  const keys = [...f.signs.flatMap((x) => [`sign:${x.s}`, `${x.p}:${x.s}`]), ...f.numbers.map((x) => `number:${x.n}`), ...f.arcana.map((x) => `arc:${x.n}`), ...f.cards.map((n) => `card:${n}`)];
  for (const m of await moreFor(keys, lang, style)) say(m.title || "House of Venus", m.text);
  for (const { role, n } of f.numbers) { const k = role === "expression" ? "make" : role === "soulUrge" ? "soul" : role === "personality" ? "mask" : role === "personalYear" ? "year" : "is"; if (style) say(`${role} ${n}`, N(n, "cut"), N(n, "colour"), N(n, "detail")); else say(`${role} ${n}`, N(n, k), role === "lifePath" ? `${N(n, "gift")} ${N(n, "shadow")}` : ""); }
  for (const { role, n } of f.arcana) { const k = role === "karma" ? "lesson" : role === "talent" ? "gift" : role === "purpose" ? "purpose" : role === "year" ? "year" : "is"; if (style) say(`Matrix, ${role}, arcanum ${n}`, A(n, "cut"), A(n, "detail")); else say(`Matrix, ${role}, arcanum ${n}`, A(n, k)); }
  for (const x of f.signs) {
    const who = `${cap(x.p)} in ${cap(x.s)}`;
    if (x.h && x.p !== "asc") say(`${cap(x.p)} in house ${x.h}`, S(`house-${x.p}`, String(x.h)));
    if (x.p === "jupiter" || x.p === "saturn") say(who, S(`sign-${x.p}`, `${x.s}.${side}`));
    if (style && (x.p === "sun" || x.p === "mercury")) say(who, S(`sign-${x.p}`, `${x.s}.style`));
    if (x.p === "moon") say(who, S("three-moon", `${x.s}.${style ? "style" : "hidden"}`), style ? "" : S("three-moon", `${x.s}.night`));
    if (x.p === "venus" && style) { say(`${who}, jewels`, V(`jewels-${x.s}`, "metal")); say(`${who}, scent`, V(`scent-${x.s}`, "notes")); say(`${who}, what suits less`, V(`forbidden-${x.s}`, "colour"), V(`forbidden-${x.s}`, "instead")); }
  }
  for (const p of new Set(f.retro)) say(`${cap(p)} retrograde at birth`, S("retro", `${p}.${side}`));
  const out: string[] = []; let n = 0;
  for (const [x, who] of lines) { const l = `- ${who.join(", ")}: ${x}`; if (n + l.length > max) continue; out.push(l); n += l.length + 1; }
  return out.length ? `Notes from the library of House of Venus about exactly these placements. Keep what they say, tell it in your own words, never copy a whole sentence and never mention the notes:\n${out.join("\n")}` : "";
}
