// Venus Plus (Admin › Venus Plus): the switches of the site's tools and the sources of «The story of the house» on the
// piece page. Setting site_settings.venus_plus. Every tool is ON by default.

export const PLUS_TOOLS = ["planets", "houses", "glossary", "calendar", "hour", "seasons", "sky3d", "compare", "signed", "sizeGuide", "story", "flash", "reviewPhotos", "colours", "icons"] as const;
export type PlusTool = (typeof PLUS_TOOLS)[number];
export type StorySettings = {
  /** Languages tried in order after the page's own one. */
  fallback: ("en" | "it" | "pl" | "fr")[];
  /** Words that must appear in the summary so that a page of the right kind is used (fashion house, designer…). */
  needWords: boolean;
  /** maker (lower case) → Wikipedia title to use, or "-" to never show a story. */
  map: Record<string, string>;
};
export type VenusPlus = { tools: Record<PlusTool, boolean>; story: StorySettings };
/** Off until the admin turns them on. */
const OFF_BY_DEFAULT: PlusTool[] = ["reviewPhotos"];
export const PLUS_DEFAULT: VenusPlus = {
  tools: Object.fromEntries(PLUS_TOOLS.map((k) => [k, !OFF_BY_DEFAULT.includes(k)])) as Record<PlusTool, boolean>,
  story: { fallback: ["en"], needWords: true, map: {} },
};
export function normalizePlus(v: unknown): VenusPlus {
  const o = (v && typeof v === "object" ? v : {}) as Partial<VenusPlus>;
  const tools = Object.fromEntries(PLUS_TOOLS.map((k) => { const x = (o.tools as Record<string, unknown> | undefined)?.[k]; return [k, typeof x === "boolean" ? x : !OFF_BY_DEFAULT.includes(k)]; })) as Record<PlusTool, boolean>;
  const s = (o.story ?? {}) as Partial<StorySettings>;
  const fallback = (Array.isArray(s.fallback) ? s.fallback : ["en"]).filter((x): x is StorySettings["fallback"][number] => ["en", "it", "pl", "fr"].includes(String(x))).slice(0, 4);
  const map: Record<string, string> = {};
  for (const [k, x] of Object.entries(s.map ?? {})) if (typeof x === "string" && k.trim()) map[k.trim().toLowerCase().slice(0, 80)] = x.trim().slice(0, 120);
  return { tools, story: { fallback: fallback.length ? fallback : ["en"], needWords: s.needWords !== false, map } };
}
