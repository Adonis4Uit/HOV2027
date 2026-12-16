import { ELEMENT_OF, type Sign } from "@hov/astro/zodiac";

/** What the Moon says about shopping on a day: the phase sets the mood, the Moon's element what to look for. */
export type ShopKind = "plan" | "try" | "buy" | "refine" | "treat" | "swap" | "clear" | "rest";
const BY_PHASE: [ShopKind, number][] = [["plan", 3], ["try", 4], ["buy", 4], ["refine", 4], ["treat", 5], ["swap", 2], ["clear", 1], ["rest", 1]];
export function shopDay(phase: number, sign: Sign): { kind: ShopKind; score: number; element: "fire" | "earth" | "air" | "water" } {
  const [kind, base] = BY_PHASE[Math.max(0, Math.min(7, phase))]!;
  const element = ELEMENT_OF[sign] as "fire" | "earth" | "air" | "water";
  // Earth and fire Moons push to buy; water and air soften it.
  const mod = base >= 3 ? (element === "earth" || element === "fire" ? 1 : 0) : 0;
  return { kind, score: Math.max(1, Math.min(5, base + mod)), element };
}
