/** One change for many at once (idea F8): the plain part, the same in the browser and on the server. */
export type L3p = "pl" | "en" | "it";
export type Swap = { find: string; to: string; /** Only whole words. */ whole?: boolean; /** Capital letters must be the same. */ same?: boolean };
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Writes `to` in place of `find`; a word that began with a capital letter keeps it. Words inside {braces} and <tags> are never touched. */
export function swapWords(text: string, o: Swap): string {
  const f = o.find.trim(); if (f.length < 2) return text;
  const re = new RegExp(`(\\{[^{}]*\\}|<[^>]*>)|${o.whole ? "(?<![\\p{L}\\p{N}])" : ""}${esc(f)}${o.whole ? "(?![\\p{L}\\p{N}])" : ""}`, o.same ? "gu" : "giu");
  return text.replace(re, (m, keep: string | undefined) => { if (keep) return keep; const t = o.to; return !o.same && t && f[0] === f[0]!.toLowerCase() && m[0] !== m[0]!.toLowerCase() ? t[0]!.toUpperCase() + t.slice(1) : t; }).replace(/ {2,}/g, " ");
}
/** The new price, rounded as the shop writes prices. */
export const roundTo = (n: number, step: number) => Math.max(0, step > 0 ? Math.round(n / step) * step : Math.round(n * 100) / 100);
export type ManyItem = { id: string; name: string; lang: L3p; before: string; after: string };
export const CARD_FIELDS = ["up", "rev", "loveUp", "loveRev", "workUp", "workRev", "moneyUp", "moneyRev", "self", "tip"] as const;
export type CardField = (typeof CARD_FIELDS)[number];
/** The texts that a minor card does not have. */
export const cardHas = (n: number, f: CardField) => n <= 22 || !["loveRev", "workRev", "moneyRev", "self"].includes(f);
export type CardAsk = { cards: number[]; field: CardField; langs: L3p[]; how: "swap" | "end" | "back"; swap?: Swap; end?: Partial<Record<L3p, string>> };
