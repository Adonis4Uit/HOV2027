import "server-only";
/**
 * N89 (26/12): the Destiny Matrix to the bottom (E59–E79). For every arcanum: money (in, out, step), love (looked for, closed by, gesture), purpose, work
 * (role, pace, boss), what it wants and fears, the knot and how it comes undone, the month, the day, the year of a couple, one question, five signs of
 * light and five of shadow. Then the sentences that hold the story together, the four tempers and their quarrels, the twenty-two days.
 * Texts in matrix-deep.json, corrected in Admin › Library of the readings; read in one language only (deepIn).
 */
import { getEnergies } from "@/lib/energies";
import type { Lang } from "@/lib/tarot";
import { lorePatches } from "./lore";
import DEEP from "./matrix-deep.json";
import LORE from "./matrix-lore.json";

type T = Record<Lang, string>;
export const matrixDeep = DEEP as unknown as { arc: Record<string, Record<string, T | T[]>>; say: Record<string, unknown>; days: { f: string; t: T; x: T }[] };
export type DeepTexts = { arc: Record<number, Record<string, string>>; say: Record<string, string>; days: { f: string; t: string; x: string }[] };
const is3 = (x: unknown): x is T => !!x && typeof (x as T).pl === "string";
/** «story.1.a»: the nested texts, by their path, in one language. */
export function flat(x: unknown, lang: Lang, path = "", out: Record<string, string> = {}) {
  if (is3(x)) out[path] = x[lang]; else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) flat(v, lang, path ? `${path}.${k}` : k, out);
  return out;
}
const FROM_LORE = ["is", "gift", "lesson", "family", "purpose", "year", "letgo", "detail"], FROM_ENERGY = ["plus", "minus", "love", "money", "body", "aff"] as const;

export async function deepIn(lang: Lang, want: "deep" | "days"): Promise<DeepTexts> {
  const [energies, patch] = await Promise.all([getEnergies(), lorePatches("arclore")]), lore = LORE as unknown as Record<string, Record<string, T>>, arc: DeepTexts["arc"] = {}, up = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
  const days = matrixDeep.days.map((d) => ({ f: d.f, t: d.t[lang], x: d.x[lang] })), need = want === "days" ? new Set([...days.map((d) => d.f), "is"]) : null;
  for (let n = 1; n <= 22; n++) {
    const o: Record<string, string> = {}, put = (k: string, v: string) => { if (!need || need.has(k)) o[k] = v; };
    for (const [k, v] of Object.entries(matrixDeep.arc[n]!)) if (Array.isArray(v)) v.forEach((x, i) => put(`${k}${i}`, x[lang])); else put(k, v[lang]);
    for (const k of FROM_LORE) put(k, patch[n]?.[k]?.[lang]?.trim() || lore[n]?.[k]?.[lang] || "");
    for (const k of FROM_ENERGY) put(k, up(energies[n]![k][lang]));
    arc[n] = o;
  }
  return { arc, say: want === "deep" ? flat(matrixDeep.say, lang) : {}, days: want === "days" ? days : [] };
}
