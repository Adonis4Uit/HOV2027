import { SET_PATHS } from "./media-set-paths";
/**
 * Three built-in sets of house pictures (Admin › Images):
 * «1» = the modern 2026 restyle (bright editorial, today's second-hand fashion),
 * «2» = the first, darker classic set (the original pictures),
 * «3» = the classic style made modern (black and burgundy velvet, golden light, contemporary fashion).
 * «Mix» picks one of the three for each slot (always the same for a slot). A slot can be pinned to one set.
 * «Custom» on: own uploads (site_media) win; off: every slot shows the built-in set, uploads are kept for later.
 */
export type MediaSet = "d1" | "d2" | "d3";
export type MediaPick = MediaSet | "mix" | "d4";
/** d4 = «Default 4»: a set the owner saves herself (a snapshot of the pictures shown when she saved it, key → URL). */
export type MediaDefaults = { pick: MediaPick; custom: boolean; slots: Record<string, MediaSet>; d4?: Record<string, string>; d4At?: string };
export const MEDIA_DEFAULTS: MediaDefaults = { pick: "d1", custom: true, slots: {} };
export const MEDIA_SETS: MediaSet[] = ["d1", "d2", "d3"];
export { SET_PATHS };
/** Made after the import to Storage: they live on the site server only (22/12, the centred number medallions). */
export const SERVER_ONLY = /^v[13]\/(number|moon|element|planet)\/[a-z0-9]+-c\.png$/;

/** Slots that have a modern («1») picture, with its path under /gen (kept for older callers). */
export const MODERN_PATHS: Record<string, string> = SET_PATHS.d1;

const isSet = (x: unknown): x is MediaSet => x === "d1" || x === "d2" || x === "d3";
export function normalizeMediaDefaults(v: unknown): MediaDefaults {
  const o = (v && typeof v === "object" ? v : {}) as Partial<MediaDefaults>;
  const slots: Record<string, MediaSet> = {};
  for (const [k, x] of Object.entries(o.slots ?? {})) if (isSet(x)) slots[k] = x;
  const d4: Record<string, string> = {};
  for (const [k, u] of Object.entries(o.d4 ?? {})) if (typeof u === "string" && /^https:\/\//.test(u)) d4[k] = u;
  const pick = isSet(o.pick) || o.pick === "mix" || (o.pick === "d4" && Object.keys(d4).length) ? o.pick : "d1";
  return { pick, custom: o.custom !== false, slots, ...(Object.keys(d4).length ? { d4, d4At: typeof o.d4At === "string" ? o.d4At : undefined } : {}) };
}

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/** The set a slot uses: its own pin, else the site-wide choice (in «Mix», a stable pick among the sets that have it). */
export function setOf(d: MediaDefaults, key: string): MediaSet {
  if (d.slots[key]) return d.slots[key]!;
  if (d.pick === "d4") return "d1";
  if (d.pick !== "mix") return d.pick;
  const have = MEDIA_SETS.filter((s) => s === "d2" || SET_PATHS[s][key]);
  return have[hash(key) % have.length] ?? "d2";
}
/** Path under /gen of a slot's picture in a set, or null when the set uses the original picture. */
export const pathOf = (set: MediaSet, key: string): string | null => SET_PATHS[set][key] ?? null;
/** Sets that have their own picture for a slot («2» = always, the original). */
export const setsOf = (key: string): MediaSet[] => MEDIA_SETS.filter((s) => s === "d2" || !!SET_PATHS[s][key]);
