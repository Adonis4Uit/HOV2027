import "server-only";
/**
 * N89 (26/12): the numbers to the bottom (E81–E100). Maturity, the four tasks 13 14 16 19, master numbers, first letter and first vowel, work, money, a name
 * for a child, the numbers of a family, numbers in dreams, the Chaldean school, what the numbers say to each other, the themes shared by the three languages.
 * Texts in number-deep.json, corrected in Admin › Library of the readings; read in one language only (numDeepIn).
 */
import type { Lang } from "@/lib/tarot";
import { lorePatches } from "./lore";
import { flat } from "./matrix-deep";
import DEEP from "./number-deep.json";
import LORE from "./number-lore.json";

type T = Record<Lang, string>;
export const numberDeep = DEEP as unknown as Record<string, Record<string, unknown>>;
/** `say`: texts by path («mat.7.is»); `n`: the fields of each number from the chapter of numbers; `pairs` «1-7», `lack` «m3». */
export type NumTexts = { say: Record<string, string>; n: Record<number, Record<string, string>>; pairs: Record<string, string>; lack: Record<string, string> };
export async function numDeepIn(lang: Lang, groups: string[], fields: string[], pairs = false): Promise<NumTexts> {
  const lore = LORE as unknown as { n: Record<string, Record<string, T>>; pairs: Record<string, T>; lack: Record<string, T> }, patch = fields.length ? await lorePatches("numlore") : {};
  const n: NumTexts["n"] = {}, one = (x: Record<string, T>) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v[lang]]));
  if (fields.length) for (const k of Object.keys(lore.n)) n[Number(k)] = Object.fromEntries(fields.map((f) => [f, patch[Number(k)]?.[f]?.[lang]?.trim() || lore.n[k]?.[f]?.[lang] || ""]));
  return { say: Object.assign({}, ...groups.map((g) => flat(numberDeep[g], lang, g))), n, pairs: pairs ? one(lore.pairs) : {}, lack: pairs ? one(lore.lack) : {} };
}
