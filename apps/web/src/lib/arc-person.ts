import "server-only";
/** N103 (K10): the general speech about a person, from nine points of her Matrix. The texts are those of the Library of the readings; the first chapters are for everyone, the rest comes with the pack. */
import type { PersonOut } from "./arc-cfg";
import { brainFix } from "./brain/fix";
import DEEP from "./brain/matrix-deep.json";
import LORE from "./brain/matrix-lore.json";
import { getOracle } from "./oracle";
import type { Lang } from "./tarot";

type T = Record<Lang, string>;
const deep = DEEP as unknown as { arc: Record<string, Record<string, T> & { sl: T[]; ss: T[] }> }, lore = LORE as unknown as Record<string, Record<string, T>>;
const SAY: T[] = [
  { pl: "Ludzie opowiadają o Tobie tak: «%»", en: "This is how people describe you: “%”", it: "La gente ti racconta così: «%»" },
  { pl: "A komuś, kto Cię kocha, można poradzić: «%»", en: "And the advice for someone who loves you: “%”", it: "E il consiglio per chi ti vuole bene: «%»" },
];
/** The chapters in order, with the point each one reads. The browser sends the numbers in this order. */
export const PERSON = ["seen", "centre", "talent", "love", "money", "karma", "father", "mother", "purpose"] as const;
export async function personOut(nums: number[], lang: Lang, full: boolean, free: number): Promise<PersonOut> {
  await brainFix();
  const o = await getOracle(), d = (n: number, k: string) => deep.arc[n]![k]![lang], b = (n: number, k: string) => lore[n]![k]![lang], j = (...x: string[]) => x.join(" ");
  const text: Record<(typeof PERSON)[number], (n: number) => string[]> = {
    seen: (n) => [SAY[0]![lang].replace("%", d(n, "pb")), SAY[1]![lang].replace("%", d(n, "ps"))], centre: (n) => [b(n, "is"), d(n, "pa")], talent: (n) => [b(n, "gift"), j(d(n, "ro"), d(n, "bo"))],
    love: (n) => [j(d(n, "li"), d(n, "lo")), d(n, "ld")], money: (n) => [j(d(n, "mi"), d(n, "mo")), d(n, "md")], karma: (n) => [j(d(n, "kn"), d(n, "un")), b(n, "lesson")],
    father: (n) => [b(n, "family")], mother: (n) => [b(n, "family")], purpose: (n) => [j(b(n, "purpose"), d(n, "pd"))],
  };
  return { full, parts: PERSON.map((k, i) => { const n = nums[i]!, open = full || i < free; return { k, n, name: o.arcana[n - 1]!.name[lang], t: open ? text[k](n) : [], ...(k === "centre" && open ? { light: deep.arc[n]!.sl.map((x) => x[lang]), shadow: deep.arc[n]!.ss.map((x) => x[lang]) } : {}) }; }) };
}
/** Everything the page of one energy says beside its light and its shadow. */
export async function arcPages(n: number, lang: Lang) {
  await brainFix();
  const a = deep.arc[n]!, d = (...k: string[]) => k.map((x) => a[x]![lang]).join(" "), b = (k: string) => lore[n]![k]![lang];
  return { light: a.sl.map((x) => x[lang]), shadow: a.ss.map((x) => x[lang]), talent: [b("gift"), d("ro", "pa")], love: [d("li", "lo"), d("ld")], money: [d("mi", "mo"), d("md")], karma: [d("kn", "un"), b("lesson")], family: [b("family")], purpose: [`${b("purpose")} ${d("pd")}`], ask: [d("q")] };
}
