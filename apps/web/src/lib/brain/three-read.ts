import "server-only";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import type { HourPlanet } from "@/lib/planetary-hours";
import type { Lang } from "@/lib/tarot";
import { threeKeys, type ThreeRead } from "@/lib/three";
import { lorePatchesBy } from "./lore";
import { skyLore } from "./sky-read";

/** The second part of the birth chart in the brain (D19 and D23): three voices together, and what each planetary hour is good for. */
const lang = (x: string): Lang => (x === "pl" || x === "it" ? x : "en");
const reader = async (locale: string) => { const l = lang(locale), patch = await lorePatchesBy("skylore"); return (g: string, k: string) => patch[g]?.[k]?.[l]?.trim() || skyLore[g]?.[k]?.[l] || ""; };

export function threeOf(say: (g: string, k: string) => string, sun: Sign, moon: Sign, asc: Sign): ThreeRead {
  const k = threeKeys(sun, moon, asc);
  return { mix: say("three-mix", k.mix), night: say("three-moon", `${moon}.night`), hidden: say("three-moon", `${moon}.hidden`), style: say("three-moon", `${moon}.style`), sun: say("three-link", k.sun), asc: say("three-link", k.asc), odd: k.odd ? say("three-odd", k.odd) : "", mode: say("three-mode", k.mode), wear: say("three-wear", k.wear) };
}
/** The twelve Moons of one pair of Sun and Ascendant. */
export async function threeMoons(sun: Sign, asc: Sign, locale: string): Promise<Record<Sign, ThreeRead>> {
  const say = await reader(locale);
  return Object.fromEntries(SIGNS.map((m) => [m, threeOf(say, sun, m, asc)])) as Record<Sign, ThreeRead>;
}
export type HourLore = Record<HourPlanet, { good: string; style: string; leave: string }>;
export async function hourLore(locale: string): Promise<HourLore> {
  const say = await reader(locale);
  return Object.fromEntries((["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const).map((p) => [p, { good: say("hour", `${p}.good`), style: say("hour", `${p}.style`), leave: say("hour", `${p}.leave`) }])) as HourLore;
}
