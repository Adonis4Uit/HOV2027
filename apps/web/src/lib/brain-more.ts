import { SIGNS } from "@hov/astro/zodiac";
import { cleanL3, type L3p } from "./l3";

/** A sheet added by hand (D47): what it is about, and its text. `keys`: «sign:leo», «venus:leo», «number:7», «arc:12», «card:40», «all». */
export type MoreSheet = { id: string; title: L3p; keys: string[]; text: L3p; on: boolean; /** Where it speaks: readings of life, of clothes, or both. */ where: "both" | "life" | "style" };
export const MORE_MAX = 300;
const BODY = ["sun", "moon", "asc", "mercury", "venus", "mars", "jupiter", "saturn"];
export const MORE_KEY = new RegExp(`^(all|(sign|${BODY.join("|")}):(${SIGNS.join("|")})|number:([1-9]|11|22|33)|arc:([1-9]|1\\d|2[0-2])|card:([1-9]|[1-6]\\d|7[0-8]))$`);
export function normalizeMore(v: unknown): MoreSheet[] {
  const list = (v as { list?: unknown } | null)?.list;
  return (Array.isArray(list) ? list : []).slice(0, MORE_MAX).flatMap((x) => {
    const o = (x ?? {}) as Partial<MoreSheet>, keys = (Array.isArray(o.keys) ? o.keys : []).map(String).filter((k) => MORE_KEY.test(k)).slice(0, 24), text = cleanL3(o.text, 1500);
    return keys.length && typeof o.id === "string" ? [{ id: o.id.slice(0, 40), title: cleanL3(o.title, 120), keys, text, on: o.on !== false, where: o.where === "life" || o.where === "style" ? o.where : "both" as const }] : [];
  });
}
