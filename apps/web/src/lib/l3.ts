/** A text in the three languages of the house, some of them perhaps still missing. */
export type L3p = { pl?: string; en?: string; it?: string };
export const LANGS3 = ["pl", "en", "it"] as const;
export type Lang3 = (typeof LANGS3)[number];
/** The language of the visitor, or the first there is. */
export const sayL3 = (v: L3p | null | undefined, locale: string): string => (v?.[locale as Lang3] || v?.pl || v?.en || v?.it || "").trim();
export function cleanL3(v: unknown, max: number): L3p {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>, r: L3p = {};
  for (const l of LANGS3) { const x = typeof o[l] === "string" ? (o[l] as string).trim().slice(0, max) : ""; if (x) r[l] = x; }
  return r;
}
