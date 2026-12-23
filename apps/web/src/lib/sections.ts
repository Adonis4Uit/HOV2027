/**
 * Site sections and home blocks that the owner can switch on and off (Admin › Sections).
 * A switched-off section disappears from menus and footer and its pages answer 404.
 */
export const SECTION_KEYS = [
  "venus",
  "energies",
  "matrix",
  "matrixPro",
  "angelHours",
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
  "fitting",
  "zine",
  "help",
  "comfort",
  "reports",
  "numbers",
  "calculators",
] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];
export type Sections = Record<SectionKey, boolean>;

/** The Atelier stays off until its content is ready; new tools start off too. */
export const SECTIONS_DEFAULT: Sections = {
  venus: true,
  matrix: true,
  matrixPro: true,
  angelHours: true,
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
  fitting: true,
  zine: true,
  help: true,
  comfort: true,
  reports: true,
  energies: true,
  numbers: true,
  calculators: true,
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
  zine: "/zine",
  help: "/help",
  journal: "/journal",
  wishlist: "/account/wishlist",
  scanner: "/scanner",
  gifts: "/gifts",
  about: "/about",
  social: "/social",
  community: "/salon",
  fitting: "/fitting",
  reports: "/reports",
  energies: "/matrix/energy",
  numbers: "/numbers",
  calculators: "/calculators",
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
// Venus and fashion first, then the sky and the oracle (owner's request, 23/12/2026).
export const HOME_BLOCK_KEYS = [
  "transit",
  "hero",
  "styleSheet",
  "install",
  "signs",
  "arrivals",
  "calculator",
  "marquee",
  "manifesto",
  "drop",
  "venusNow",
  "quiz",
  "atelier",
  "journal",
  "skyToday",
  "weekAhead",
  "venusSystem",
  "oracleTrio",
  "dailyOracle",
  "readings",
  "zine",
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
  styleSheet: "venus",
  venusNow: "venus",
  venusSystem: "astrology",
  weekAhead: "astrology",
  quiz: "astrology",
  oracleTrio: "matrix",
  dailyOracle: "tarot",
  readings: "readings",
  atelier: "atelier",
  calculator: "calculator",
  journal: "journal",
  zine: "zine",
  social: "social",
};

export const HOME_DEFAULT: HomeBlock[] = HOME_BLOCK_KEYS.map((key) => ({ key, visible: true }));

/** Saved order first, then any block added later, unknown keys dropped. */
export const normalizeHome = (v: unknown): HomeBlock[] => {
  const saved = Array.isArray(v) ? (v as HomeBlock[]).filter((b) => b && (HOME_BLOCK_KEYS as readonly string[]).includes(b.key)) : [];
  const seen = new Set(saved.map((b) => b.key));
  // A block added later lands right after its neighbour in the default order, not at the very end.
  return HOME_DEFAULT.filter((b) => !seen.has(b.key)).reduce(
    (list, b) => {
      const i = HOME_BLOCK_KEYS.indexOf(b.key);
      const prev = HOME_BLOCK_KEYS.slice(0, i).reverse().find((k) => list.some((x) => x.key === k));
      const at = prev ? list.findIndex((x) => x.key === prev) + 1 : 0;
      return [...list.slice(0, at), b, ...list.slice(at)];
    },
    saved.map((b) => ({ key: b.key, visible: b.visible !== false })),
  );
};

export type ZodiacStyle = "line" | "emblem";
