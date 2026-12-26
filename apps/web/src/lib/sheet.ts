/**
 * A reading «sheet» (N67): numerology and Destiny Matrix, each in two rooms, classic (life) and Couture (clothes, colours, Venus).
 * The browser works out the numbers, the server composes the texts (lib/brain) and answers with this shape, ready to be shown.
 */
import type { Sign } from "@hov/astro/zodiac";
import type { BornCity } from "./born";
import type { Lang } from "./tarot";

export type SheetAbout = "number" | "matrix" | "sky";
export type SheetPart = { k: string; label: string; text: string };
export type SheetMain = { k: string; label: string; hint: string; n: number; title: string; kw: string; text: string; parts: SheetPart[]; swatch?: string[]; /** Card of the arcanum (Matrix). */ img?: string; /** Birth chart: a planet, «asc» or «mc», and its sign; `n` is then the degree. */ body?: string; sign?: Sign };
export type SheetRow = { label: string; n?: number; text: string; note?: string; now?: boolean; swatch?: string[] };
export type SheetSection = { k: string; title: string; lead?: string; kind: "pairs" | "rows" | "line" | "months"; rows: SheetRow[] };
export type Sheet = { about: SheetAbout; couture: boolean; subject: string; open: string; master: string | null; main: SheetMain[]; sections: SheetSection[]; most: string; steps: string[]; venus?: { n: number; text: string } };

/** Options of each room (site_settings `reading_rooms`, Admin › Numerology and Matrix › Rooms). */
export type SheetCfg = { on: boolean; /** The button of this side and what it says where the numbers are touched (N92). */ points: boolean; pairs: boolean; name: boolean; line: boolean; months: boolean; steps: boolean; bridge: boolean; deep: boolean; deeper: boolean; talk: boolean };
export type SheetRooms = Record<SheetAbout, { classic: SheetCfg; couture: SheetCfg }>;
const BASE: SheetCfg = { on: true, points: true, pairs: true, name: true, line: true, months: true, steps: true, bridge: true, deep: true, deeper: true, talk: true };
export const SHEET_KEYS = Object.keys(BASE) as (keyof SheetCfg)[];
export const SHEET_DEFAULT: SheetRooms = { number: { classic: BASE, couture: BASE }, matrix: { classic: BASE, couture: BASE }, sky: { classic: BASE, couture: BASE } };
export function normalizeSheets(v: unknown): SheetRooms {
  const o = (v ?? {}) as Partial<Record<SheetAbout, Partial<Record<"classic" | "couture", Partial<SheetCfg>>>>>;
  const room = (x?: Partial<SheetCfg>) => Object.fromEntries(SHEET_KEYS.map((k) => [k, typeof x?.[k] === "boolean" ? x[k] : BASE[k]])) as SheetCfg;
  return { number: { classic: room(o.number?.classic), couture: room(o.number?.couture) }, matrix: { classic: room(o.matrix?.classic), couture: room(o.matrix?.couture) }, sky: { classic: room(o.sky?.classic), couture: room(o.sky?.couture) } };
}

/** Fields of the brain that Admin can rewrite, number by number or arcanum by arcanum (site_content `numlore.<n>` and `arclore.<n>`). */
export type LorePatch = Record<string, Partial<Record<Lang, string>> | undefined>;

/** The person of the reading, only in this tab: the other room opens ready, and signing in brings back here. Gone when the tab closes. */
export type SheetWho = { date: string; name: string; /** Birth chart only. */ time?: string; city?: BornCity | null };
const KEY = "hov.sheet";
export function sheetWho(): SheetWho | null {
  try {
    const w = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as SheetWho | null;
    return w && /^\d{4}-\d{2}-\d{2}$/.test(w.date) ? { date: w.date, name: String(w.name ?? "").slice(0, 120), time: /^\d{2}:\d{2}$/.test(w.time ?? "") ? w.time : "", city: w.city && Number.isInteger(w.city.id) && w.city.timeZone ? w.city : null } : null;
  } catch { return null; }
}
/** Name, hour and city already known for the same date are kept: a reading that does not ask for them must not lose them. */
export function keepWho(w: SheetWho) { try { const o = sheetWho(), same = o?.date === w.date ? o : null; sessionStorage.setItem(KEY, JSON.stringify({ date: w.date, name: w.name || same?.name || "", time: w.time ?? same?.time ?? "", city: w.city === undefined ? (same?.city ?? null) : w.city })); } catch { /* storage closed */ } }
