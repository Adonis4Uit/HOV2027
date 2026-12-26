/**
 * N92 (26/12): the two sides of the Matrix and of the numbers. «classic» speaks of life, «couture» of clothes. Both are always worked out;
 * the page opens on the classic one and only who asks sees fashion. Here: what each point of the Matrix says on each side
 * (fields of the brain, lib/brain/matrix-points.ts; «style» and «shade» come from the deck).
 */
import type { MatrixPointKey } from "./numerology";

export type Side = "classic" | "couture";
export type ArcTexts = Record<number, Record<string, string>>;
type Say = [main: string, more: string[]];
const PURPOSE: Say = ["purpose", ["pd", "plus"]], WEAR: Say = ["style", ["cut", "detail"]];
/** `year`, `loveYear`, `loveMonth`, `pair*`: the chapters of the year, of love and of the couple. */
export type PointName = MatrixPointKey | "year" | "loveYear" | "loveMonth" | "pair";
export const POINT_SAYS: Record<Side, Partial<Record<PointName, Say>>> = {
  classic: {
    core: ["is", ["wa", "fe", "un", "aff"]], personality: ["plus", ["minus", "kn"]], talent: ["gift", ["ro", "pa"]], material: ["mi", ["mo", "ro", "md"]],
    karmic: ["lesson", ["kn", "un", "q"]], love: ["li", ["lo", "ld"]], money: ["money", ["mi", "mo", "md"]],
    fatherAncestry: ["family", ["gift", "minus"]], motherAncestry: ["family", ["plus", "wa"]], fatherKarma: ["lesson", ["kn", "un"]], motherKarma: ["kn", ["un", "q"]],
    sky: PURPOSE, earth: PURPOSE, personal: PURPOSE, male: PURPOSE, female: PURPOSE, social: PURPOSE, spiritual: PURPOSE,
    year: ["year", ["plus", "minus"]], loveYear: ["love", ["ld"]], loveMonth: ["mn", []], pair: ["cy", ["love"]],
  },
  couture: {
    core: ["style", ["cut", "detail", "letgo"]], personality: ["style", ["detail"]], talent: ["cut", ["style"]], material: ["cut", ["detail"]], karmic: ["letgo", ["shade"]],
    love: ["detail", ["crystal", "cut"]], money: ["cut", ["detail"]], fatherAncestry: ["cut", ["style"]], motherAncestry: ["detail", ["style"]], fatherKarma: ["letgo", []], motherKarma: ["letgo", ["detail"]],
    year: ["style", ["cut", "letgo"]], loveYear: ["style", ["detail"]], loveMonth: ["detail", []], pair: ["style", ["detail"]],
  },
};
export const saysOf = (side: Side, k: PointName): Say => POINT_SAYS[side][k] ?? WEAR;
