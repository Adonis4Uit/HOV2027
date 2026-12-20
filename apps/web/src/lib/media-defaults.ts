/**
 * Two built-in sets of house pictures.
 * «Default 1» = the modern 2026 restyle (bright editorial, today's second-hand fashion), «Default 2» = the first,
 * darker set, kept as a backup. Admin › Images chooses the set for the whole site and, slot by slot, can pin one.
 * An own upload (site_media) always wins over both.
 */
export type MediaSet = "d1" | "d2";
export type MediaDefaults = { pick: MediaSet; slots: Record<string, MediaSet> };
export const MEDIA_DEFAULTS: MediaDefaults = { pick: "d1", slots: {} };

/** Slots that have a modern picture, with its path under /gen (Storage media/gen/v1/…). */
const HERO_V1 = ["astrology", "matrix", "numerology", "tarot", "readings", "venus", "calculator", "gifts", "scanner", "journal", "social", "account"] as const;
const SIGNS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"] as const;
export const MODERN_PATHS: Record<string, string> = {
  ...Object.fromEntries(HERO_V1.map((k) => [`page.${k}`, `v1/hero/${k}.png`])),
  ...Object.fromEntries(SIGNS.map((s) => [`portrait.${s}`, `v1/portraits/${s}.png`])),
};

export function normalizeMediaDefaults(v: unknown): MediaDefaults {
  const o = (v && typeof v === "object" ? v : {}) as Partial<MediaDefaults>;
  const slots: Record<string, MediaSet> = {};
  for (const [k, x] of Object.entries(o.slots ?? {})) if ((x === "d1" || x === "d2") && k in MODERN_PATHS) slots[k] = x;
  return { pick: o.pick === "d2" ? "d2" : "d1", slots };
}

/** The set a slot uses: its own pin, else the site-wide choice. */
export const setOf = (d: MediaDefaults, key: string): MediaSet => d.slots[key] ?? d.pick;
