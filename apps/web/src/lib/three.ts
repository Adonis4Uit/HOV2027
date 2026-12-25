import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { apart } from "./sun-rising";

/** D19: Sun, Moon and Ascendant together, 1728 readings. Which lines of the brain (sky-lore.json, groups `three-*`) belong to one sky. */
export type ThreeKeys = { mix: string; odd: "sun" | "moon" | "asc" | null; mode: string; sun: string; asc: string; wear: string };
const MODES = ["cardinal", "fixed", "mutable"] as const, ELEMENTS = ["fire", "earth", "air", "water"] as const;
export function threeKeys(sun: Sign, moon: Sign, asc: Sign): ThreeKeys {
  const e = [sun, moon, asc].map((x) => ELEMENT_OF[x]) as [string, string, string], m = [sun, moon, asc].map((x) => MODES[SIGNS.indexOf(x) % 3]!), kinds = [...new Set(e)];
  const many = kinds.find((x) => e.filter((y) => y === x).length === 2), one = many ? kinds.find((x) => x !== many)! : null;
  return {
    mix: kinds.length === 1 ? `all.${kinds[0]}` : many ? `${many}.${one}` : `none.${ELEMENTS.find((x) => !kinds.includes(x))}`,
    odd: one ? (["sun", "moon", "asc"] as const)[e.indexOf(one)]! : null,
    mode: MODES.find((x) => m.filter((y) => y === x).length >= 2) ?? "mixed",
    sun: `sun.${apart(sun, moon)}`, asc: `asc.${apart(asc, moon)}`, wear: `${ELEMENT_OF[moon]}.${ELEMENT_OF[asc]}`,
  };
}
/** One of them, ready to be shown. */
export type ThreeRead = { mix: string; night: string; hidden: string; sun: string; asc: string; odd: string; mode: string; style: string; wear: string };
