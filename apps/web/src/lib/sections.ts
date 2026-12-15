/**
 * Site sections and home blocks that the owner can switch on and off (Admin › Sections).
 * A switched-off section disappears from menus and footer and its pages answer 404.
 */
export const SECTION_KEYS = [
  "venus",
  "matrix",
  "astrology",
  "calculator",
  "numerology",
  "tarot",
  "readings",
  "drops",
  "atelier",
  "journal",
  "wishlist",
  "newsletter",
  "scanner",
  "gifts",
  "about",
  "social",
  "community",
] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];
export type Sections = Record<SectionKey, boolean>;

/** The Atelier stays off until its content is ready; new tools start off too. */
export const SECTIONS_DEFAULT: Sections = {
  venus: true,
  matrix: true,
  astrology: true,
  calculator: true,
  numerology: true,
  tarot: true,
  readings: true,
  drops: true,
  atelier: false,
  journal: true,
  wishlist: true,
  newsletter: true,
  scanner: true,
  gifts: true,
  about: true,
  social: true,
  community: true,
};

/** Address prefix of each section (newsletter has no page of its own). */
export const SECTION_PATHS: Partial<Record<SectionKey, string>> = {
  venus: "/venus",
  matrix: "/matrix",
  astrology: "/astrology",
  calculator: "/calculator",
  numerology: "/numerology",
  tarot: "/tarot",
  readings: "/readings",
  drops: "/drops",
  atelier: "/atelier",
  journal: "/journal",
  wishlist: "/account/wishlist",
  scanner: "/scanner",
  gifts: "/gifts",
  about: "/about",
  social: "/social",
  community: "/salon",
};

export const normalizeSections = (v: unknown): Sections => {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  return Object.fromEntries(SECTION_KEYS.map((k) => [k, typeof o[k] === "boolean" ? (o[k] as boolean) : SECTIONS_DEFAULT[k]])) as Sections;
};

/** Section an internal link belongs to, if any. */
export function sectionOf(href: string): SectionKey | null {
  const path = href.split(/[?#]/)[0] ?? "";
  for (const k of SECTION_KEYS) {
    const p = SECTION_PATHS[k];
    if (p && (path === p || path.startsWith(`${p}/`))) return k;
  }
  return null;
}

/** True when a link may be shown (external links and pages outside the switches always are). */
export const linkAllowed = (href: string, sections: Sections) => {
  const k = sectionOf(href);
  return !k || sections[k];
};

// Home blocks ----------------------------------------------------------------------
export const HOME_BLOCK_KEYS = [
  "transit",
  "hero",
  "skyToday",
  "marquee",
  "manifesto",
  "arrivals",
  "drop",
  "signs",
  "oracleTrio",
  "dailyOracle",
  "readings",
  "atelier",
  "calculator",
  "journal",
  "social",
  "reviews",
] as const;
export type HomeBlockKey = (typeof HOME_BLOCK_KEYS)[number];
export type HomeBlock = { key: HomeBlockKey; visible: boolean };

/** Blocks that also need a section (or the shop) to be on. */
export const HOME_BLOCK_NEEDS: Partial<Record<HomeBlockKey, SectionKey | "shop">> = {
  arrivals: "shop",
  drop: "drops",
  signs: "venus",
  oracleTrio: "matrix",
  dailyOracle: "tarot",
  readings: "readings",
  atelier: "atelier",
  calculator: "calculator",
  journal: "journal",
  social: "social",
};

export const HOME_DEFAULT: HomeBlock[] = HOME_BLOCK_KEYS.map((key) => ({ key, visible: true }));

/** Saved order first, then any block added later, unknown keys dropped. */
export const normalizeHome = (v: unknown): HomeBlock[] => {
  const saved = Array.isArray(v) ? (v as HomeBlock[]).filter((b) => b && (HOME_BLOCK_KEYS as readonly string[]).includes(b.key)) : [];
  const seen = new Set(saved.map((b) => b.key));
  return [...saved.map((b) => ({ key: b.key, visible: b.visible !== false })), ...HOME_DEFAULT.filter((b) => !seen.has(b.key))];
};

export type ZodiacStyle = "line" | "emblem";
