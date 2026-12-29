/**
 * Pictures to choose from (N99, 28/12/2026): nothing made for House of Venus is ever thrown away. Every slot can have ready alternatives
 * (`MEDIA_ALTS`), and a picture that is replaced stays in the list of the slot (`old`). Setting `media_picks`; it does not depend on «Custom».
 */
import { DESK_ALTS } from "./desk-alts";
import { SITE_URL } from "./site-url";

const GEN = `${SITE_URL}/gen`;
/** Slot → the ready alternatives, besides its first picture. */
export const MEDIA_ALTS: Record<string, string[]> = { ...Object.fromEntries(Object.entries(DESK_ALTS).map(([k, n]) => [`desk.${k}`, Array.from({ length: n }, (_, i) => `${GEN}/desk/${k}-${i + 1}.jpg`)])),
  // N103: other packshots of the arcana that were made (first tries, second versions).
  ...Object.fromEntries(([[3, ["office", "coffee", "night", "weekend", "day", "evening", "front", "back"]], [13, Array.from({ length: 10 }, (_, i) => `top${i + 1}`)], [20, ["ceremony", "home", "city", "board"]]] as [number, string[]][]).flatMap(([a, l]) => l.map((p) => [`arc.${a}.${p}`, [`${GEN}/arcana/${a}/alt/${p}.jpg`]] as const))),
};

/** Where the subject of a cover stands (object-position), so that a low band never cuts the sign. */
const FOCUS: Record<string, string> = { "desk/admin-1": "90% 18%", "desk/admin-2": "90% 42%", "desk/admin-3": "90% 38%" };
export const focusOf = (u: string, other = "80% 55%") => FOCUS[u.split("/gen/").pop()?.replace(/\.\w+$/, "") ?? ""] ?? other;

export type MediaPicks = { pick: Record<string, string>; old: Record<string, string[]> };
export const okPicture = (u: unknown): u is string => typeof u === "string" && u.length < 400 && (u.startsWith(`${GEN}/`) || /^(\/gen\/|\/media\/|https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/)/.test(u));
const okKey = (k: string) => /^[a-z0-9_.-]{1,60}$/.test(k);

export function normalizeMediaPicks(v: unknown): MediaPicks {
  const o = (v && typeof v === "object" ? v : {}) as Partial<MediaPicks>;
  return {
    pick: Object.fromEntries(Object.entries(o.pick ?? {}).filter(([k, u]) => okKey(k) && okPicture(u))),
    old: Object.fromEntries(Object.entries(o.old ?? {}).filter(([k]) => okKey(k)).map(([k, l]) => [k, (Array.isArray(l) ? l : []).filter(okPicture).slice(0, 24)] as const).filter(([, l]) => l.length)),
  };
}
/** A replaced picture goes to the top of the list of its slot, once. */
export const keepOld = (p: MediaPicks, key: string, url: string): MediaPicks => ({ ...p, old: { ...p.old, [key]: [url, ...(p.old[key] ?? []).filter((x) => x !== url)].slice(0, 24) } });
