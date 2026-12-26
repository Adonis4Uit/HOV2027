import "server-only";
import type { Lang } from "../tarot";
import type { OwnSign } from "../card-spots";
import { SYMBOLS } from "./tarot-lore";
import { SIGNS } from "./tarot-signs";

type T = Record<Lang, string>;
/** Every sign with its name and text: the great symbols of the library, the small ones, and those added in the dashboard. */
export function signTexts(own?: OwnSign[]): Map<string, { name: T; text: T }> {
  const m = new Map<string, { name: T; text: T }>([...SYMBOLS, ...SIGNS].map((s) => [s.id, { name: s.name, text: s.text }]));
  const full = (x: Partial<T>): T => { const any = x.en || x.pl || x.it || ""; return { pl: x.pl || any, en: x.en || any, it: x.it || any }; };
  for (const s of own ?? []) if (s?.id) m.set(s.id, { name: full(s.name ?? {}), text: full(s.text ?? {}) });
  return m;
}
