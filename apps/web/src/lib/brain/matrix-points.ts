import "server-only";
/** N92: what every arcanum says on a point of the Matrix, for life and for clothes, in one language. Same texts as the readings (matrix-lore, matrix-deep, energies): corrected in Admin, Library of the readings and Energies. */
import { getEnergies } from "@/lib/energies";
import type { ArcTexts } from "@/lib/matrix-side";
import type { Lang } from "@/lib/tarot";
import { lorePatches } from "./lore";
import { matrixDeep } from "./matrix-deep";
import LORE from "./matrix-lore.json";
import MORE from "./matrix-more.json";

type T = Record<Lang, string>;
/** N90 (F32, F37): what a month favours and what can wait; how a project earns, what wears it out, one move. */
export const matrixMore = MORE as unknown as Record<string, Record<string, T>>;
const BOOK = ["is", "gift", "lesson", "family", "purpose", "year", "cut", "detail", "letgo"], DEEP = ["mi", "mo", "md", "li", "lo", "ld", "pd", "ro", "pa", "wa", "fe", "kn", "un", "mn", "cy", "q", "pb", "ph", "ps"], ENERGY = ["plus", "minus", "love", "money", "aff", "crystal"] as const;
const up = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
/** The fields written «Role: …», «Pace: …» already have their name in front: here the page gives it. */
const bare = (s: string) => { const at = s.indexOf(": "); return at > 0 && at < 14 ? s.slice(at + 2) : s; };
export async function pointTexts(lang: Lang): Promise<ArcTexts> {
  const [energies, patch] = await Promise.all([getEnergies(), lorePatches("arclore")]), lore = LORE as unknown as Record<string, Record<string, T>>, out: ArcTexts = {};
  for (let n = 1; n <= 22; n++) {
    const d = matrixDeep.arc[n]! as Record<string, T>;
    out[n] = Object.fromEntries([
      ...BOOK.map((k) => [k, patch[n]?.[k]?.[lang]?.trim() || lore[n]?.[k]?.[lang] || ""]),
      ...DEEP.map((k) => [k, up(k === "ro" || k === "pa" ? bare(d[k]?.[lang] ?? "") : (d[k]?.[lang] ?? ""))]),
      ...ENERGY.map((k) => [k, up(energies[n]![k][lang])]),
      ...Object.entries(matrixMore[n]!).map(([k, v]) => [k, v[lang]]),
    ]) as Record<string, string>;
  }
  return out;
}
