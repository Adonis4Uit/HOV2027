import { getTranslations } from "next-intl/server";
import { available } from "./catalog";
import { finder } from "./find";
import { pieceKeys } from "./piece-words";
import { HOUSES, minutesOf, WORDS, type HouseKey } from "./why";

/** The words in the language of the visitor (texts: Admin › Texts, group WordBook). */
export async function wordViews(locale: string) {
  const t = await getTranslations({ locale, namespace: "WordBook" });
  return WORDS.map((k) => ({ k, w: t(`${k}.w`), m: t(`${k}.m`), s: t(`${k}.s`), l: t(`${k}.l`) }));
}
export type HouseView = { k: HouseKey; t: string; s: string; y: string; p: string[]; l: string; min: number };
export async function houseViews(locale: string): Promise<HouseView[]> {
  const t = await getTranslations({ locale, namespace: "HouseBook" });
  return HOUSES.map((k) => {
    const p = [t(`${k}.p1`), t(`${k}.p2`), t(`${k}.p3`), t(`${k}.p4`)], l = t(`${k}.l`);
    return { k, t: t(`${k}.t`), s: t(`${k}.s`), y: t(`${k}.y`), p, l, min: minutesOf([...p, l].join(" ")) };
  });
}

/** Which of these words find something in the shop today: the others get no door that leads to an empty room. */
export async function inShop(locale: string, words: string[]): Promise<Set<string>> {
  try {
    const list = (await available(locale)).map((p) => pieceKeys(p));
    return new Set(words.filter((w) => { const hit = finder(w); return !!hit && list.some(hit); }));
  } catch { return new Set(); }
}
