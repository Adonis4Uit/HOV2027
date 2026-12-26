import "server-only";
// N88 (26/12), E1–E5, E17, E18, E27: the studio of the readings. Every text of the library in one flat list, and what can be asked of it:
// where a sentence comes from, what is missing, what repeats itself, which words the owner does not want.
import { getSettings } from "./settings";
import { brainFix } from "./brain/fix";
import { cleanFacts, readNumbers } from "./brain/number-read";
import { cleanMatrix, readMatrix } from "./brain/matrix-read";
import { readTarot, tarotPre } from "./brain/tarot-read";
import { libNow, type LibGroup, type LibPatch, type LibSheet, libSheets } from "./library";
import { matrixFacts } from "./matrix-facts";
import { numberFacts } from "./number-facts";
import { TOPICS } from "./spreads";
import type { Lang } from "./tarot";
import { openSpreads } from "./tarot-rooms";
import { type BrainRules, findBanned, normalizeRules } from "./brain-rules";
import type { createPublicClient } from "./supabase/public";

type T = Record<Lang, string>;
type Db = Pick<ReturnType<typeof createPublicClient>, "from">;
const LANGS: Lang[] = ["pl", "en", "it"];
export type LabCell = { id: string; k: string; group: LibGroup; sheet: string; label: string; now: T; base: T };
export async function labPatches(db: Db): Promise<Record<string, LibPatch>> {
  const out: Record<string, LibPatch> = {};
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("site_content").select("key, value").order("key").range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const r of data ?? []) out[String(r.key)] = (r.value ?? {}) as LibPatch;
    if ((data ?? []).length < 1000) return out;
  }
}
export function labCells(all: LibSheet[], patches: Record<string, LibPatch>): LabCell[] {
  return all.flatMap((s) => s.fields.map((f) => ({ id: s.id, k: f.k, group: s.group, sheet: s.name, label: f.label, base: f.base, now: Object.fromEntries(LANGS.map((g) => [g, libNow(f, patches[s.id], g)])) as T })));
}
export const labSheets = libSheets;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), flat = (s: string) => s.replace(/\s+/g, " ").trim();
/** E2: the texts a piece of a reading was put together from, the longest first. A text with a gap ({a}) is recognised by what stands around it. */
export function trace(text: string, g: Lang, cells: LabCell[]): { id: string; k: string; sheet: string; label: string; group: LibGroup; found: string }[] {
  const t = flat(text), out: { c: LabCell; found: string }[] = [];
  if (t.length < 3) return [];
  for (const c of cells) {
    const x = flat(c.now[g]);
    if (x.length < 3) continue;
    if (x.includes("{")) { const parts = x.split(/\{\w+\}/).filter((p) => p.trim().length > 3); if (!parts.length || parts.join("").length < 12) continue; const m = t.match(new RegExp(parts.map(esc).join(".{0,400}?"))); if (m) out.push({ c, found: m[0] }); }
    else if (x.length >= 12 ? t.includes(x) || (t.length >= 25 && x.includes(t)) : t === x) out.push({ c, found: t.includes(x) ? x : t });
  }
  // A short text inside a longer one already found says nothing more.
  const seen = new Set<string>(), best = out.sort((a, b) => b.found.length - a.found.length).filter((o, i, all) => !all.slice(0, i).some((p) => p.found !== o.found && p.found.includes(o.found)));
  return best.filter((o) => { const key = `${o.c.id}|${o.c.k}`; if (seen.has(key)) return false; seen.add(key); return true; }).slice(0, 8).map(({ c, found }) => ({ id: c.id, k: c.k, sheet: c.sheet, label: c.label, group: c.group, found }));
}

export type Gap = { kind: "empty" | "short" | "same" | "lang"; id: string; k: string; sheet: string; label: string; group: LibGroup; lang: Lang; text: string; /** Where the same words are. */ also?: string };
/** Names, key words and labels are short on purpose: they are never called «too short». */
const NAMELIKE = /title|kw|name|palette|metal|day|crystal|colour|fabric$/i;
/** E3: texts missing in a language, much shorter than their sisters, equal in two sheets, or left in another language. */
export function gaps(cells: LabCell[]): Gap[] {
  const out: Gap[] = [], twin = new Map<string, LabCell>(), len = new Map<string, number[]>(), kind = (c: LabCell) => `${c.group}|${c.k.replace(/\d+/g, "#")}`;
  for (const c of cells) { const a = len.get(kind(c)) ?? []; a.push(c.now.en.length); len.set(kind(c), a); }
  const mid = new Map([...len].map(([k, a]) => [k, [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]!]));
  const row = (c: LabCell, k: Gap["kind"], lang: Lang, also?: string): Gap => ({ kind: k, id: c.id, k: c.k, sheet: c.sheet, label: c.label, group: c.group, lang, text: c.now[lang].slice(0, 220), also });
  for (const c of cells) {
    const half = (mid.get(kind(c)) ?? 0) * 0.45;
    for (const g of LANGS) {
      const x = flat(c.now[g]);
      if (!x) { out.push(row(c, "empty", g)); continue; }
      if (x.length < 24) continue;
      const key = `${g}|${x.toLowerCase()}`, t = twin.get(key);
      if (t && (t.id !== c.id || t.k !== c.k)) out.push(row(c, "same", g, `${t.sheet} · ${t.label}`)); else twin.set(key, c);
    }
    const en = flat(c.now.en);
    if (en.length > 24 && en === flat(c.now.it)) out.push(row(c, "lang", "it")); if (en.length > 24 && en === flat(c.now.pl)) out.push(row(c, "lang", "pl"));
    if (!NAMELIKE.test(c.k) && half > 26 && en && en.length < half) out.push(row(c, "short", "en"));
  }
  const order = { empty: 0, lang: 1, same: 2, short: 3 } as const;
  return out.sort((a, b) => order[a.kind] - order[b.kind] || a.text.length - b.text.length);
}

/** E27: the owner's list of words she does not want, in the texts of the library. */
export function banned(cells: LabCell[], rules: BrainRules) {
  const out: { id: string; k: string; sheet: string; label: string; group: LibGroup; lang: Lang; word: string; text: string }[] = [];
  for (const c of cells) for (const g of LANGS) for (const w of findBanned(c.now[g], g, rules)) out.push({ id: c.id, k: c.k, sheet: c.sheet, label: c.label, group: c.group, lang: g, word: w.word, text: c.now[g].slice(Math.max(0, w.at - 60), w.at + 90) });
  return out;
}
export async function brainRules(db: Db): Promise<BrainRules> { const { data } = await db.from("site_settings").select("value").eq("key", "brain_rules").maybeSingle(); return normalizeRules(data?.value); }

/** Every text of a finished reading, with the place where it stands. */
function said(x: unknown, out: string[] = [], skip = /^(img|page|k|id|deck|room|topic|way|mark|sign|element|palette|swatch|about|body|kw|name|pos|hint|words|sub|label|title|a|b)$/): string[] {
  if (typeof x === "string") out.push(x); else if (Array.isArray(x)) x.forEach((v) => said(v, out, skip)); else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) if (!skip.test(k)) said(v, out, skip);
  return out;
}
const phrases = (s: string) => s.split(/(?<=[.!?…])\s+/).map(flat).filter((p) => p.length >= 28);
export type Repeat = { source: string; tries: number; hit: number; top: { text: string; times: number }[] };
const draw = (n: number, rev: number) => { const a = Array.from({ length: 78 }, (_, i) => i + 1); for (let i = 0; i < n; i++) { const j = i + Math.floor(Math.random() * (78 - i)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a.slice(0, n).map((x) => ({ n: x, rev: Math.random() * 100 < rev })); };
/** E4: many readings laid out at random (nothing is saved): in how many does the same customer read the same sentence twice? */
export async function repeats(g: Lang, names: Record<"number" | "matrix", string>, each = 24): Promise<Repeat[]> {
  const pre = await tarotPre(), { tarotRooms } = await getSettings(), out: Repeat[] = [];
  const count = (source: string, all: string[][]) => {
    const top = new Map<string, number>(); let hit = 0;
    for (const one of all) { const seen = new Map<string, number>(); for (const p of one.flatMap(phrases)) seen.set(p, (seen.get(p) ?? 0) + 1); const twice = [...seen].filter(([, k]) => k > 1); if (twice.length) hit++; for (const [p] of twice) top.set(p, (top.get(p) ?? 0) + 1); }
    out.push({ source, tries: all.length, hit, top: [...top].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([text, times]) => ({ text, times })) });
  };
  for (const room of ["classic", "couture"] as const) if (tarotRooms[room].on) for (const s of openSpreads(tarotRooms, room)) {
    const all: string[][] = [];
    for (let i = 0; i < each; i++) {
      const r = await readTarot({ room, spread: s.id, topic: TOPICS[i % TOPICS.length]!, lang: g, cards: draw(s.pos.length, tarotRooms[room].reversed), asks: [], pre });
      // The steps and the card of synthesis take up on purpose what the cards said: they are not counted.
      if (r) all.push(said({ ...r, steps: [], synthesis: null, answer: null, look: null, spread: null, cards: r.cards.map((c) => ({ ...c, style: "", shadow: "", fabric: "" })) }));
    }
    if (all.length) count(`${room}|${s.name[g]}`, all);
  }
  const day = () => new Date(Date.UTC(1950 + Math.floor(Math.random() * 60), Math.floor(Math.random() * 12), 1 + Math.floor(Math.random() * 28))).toISOString().slice(0, 10), NAME = ["Anna Nowak", "Maria Bianchi", "Zofia Kowalska", "Giulia Rossi", "Emma Clark"];
  for (const couture of [false, true]) {
    const nums: string[][] = [], arcs: string[][] = [];
    for (let i = 0; i < each * 2; i++) {
      const f = cleanFacts(JSON.parse(JSON.stringify(numberFacts(day(), NAME[i % 5]!)))), m = cleanMatrix(JSON.parse(JSON.stringify(matrixFacts(day()))));
      if (f) nums.push(said({ ...(await readNumbers(f, couture, g)), steps: [], most: "" })); if (m) arcs.push(said({ ...(await readMatrix(m, couture, g)), steps: [], most: "" }));
    }
    count(`${couture ? "couture" : "classic"}|${names.number}`, nums); count(`${couture ? "couture" : "classic"}|${names.matrix}`, arcs);
  }
  return out.sort((a, b) => b.hit / b.tries - a.hit / a.tries);
}
export { brainFix };
