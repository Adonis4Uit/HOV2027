/**
 * Reading paths (idea 45 of N48, switch «readingPaths»): five stories of the Journal in a row, with a mark of where she is.
 * The paths of the house are here; Admin › Journal changes them, adds others or goes back to these (setting «reading_paths»).
 */
export type L3 = { pl: string; en: string; it: string };
export type ReadingPath = { id: string; title: Partial<L3>; lead: Partial<L3>; slugs: string[]; off?: boolean };
/** null = the paths of the house. */
export type ReadingPaths = { list: ReadingPath[] | null };
export const PATHS: ReadingPath[] = [
  { id: "elements", title: { pl: "Wenus w czterech żywiołach", en: "Venus in the four elements", it: "Venere nei quattro elementi" }, lead: { pl: "Ogień, ziemia, powietrze, woda. Na koniec droga powrotna przez własną szafę.", en: "Fire, earth, air, water. At the end, the way back through your own wardrobe.", it: "Fuoco, terra, aria, acqua. Alla fine, la strada del ritorno nel proprio armadio." }, slugs: ["leo-gold-daylight", "earth-venus-wool", "air-signs-sixties", "venus-in-scorpio-wardrobe", "venus-retrograde-rewear"] },
  { id: "one-piece", title: { pl: "Od targu do Twojej szafy", en: "From the market to your wardrobe", it: "Dal mercato al tuo armadio" }, lead: { pl: "Droga jednej rzeczy: jak się ją znajduje, co opowiada, jak sprawić, by została.", en: "The road of one piece: how it is found, what it tells, how to make it last.", it: "La strada di un capo: come si trova, che cosa racconta, come farlo durare." }, slugs: ["paris-flea-market", "milanese-leather-archive", "corsetry-archive", "silk-care-ritual", "venus-retrograde-rewear"] },
];

const rec = (x: unknown): Record<string, unknown> => (x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const words = (x: unknown, max: number): Partial<L3> => { const o = rec(x), r: Partial<L3> = {}; for (const k of ["pl", "en", "it"] as const) if (typeof o[k] === "string" && o[k].trim()) r[k] = o[k].trim().slice(0, max); return r; };
export function normalizeReadingPaths(x: unknown): ReadingPaths {
  const raw = rec(x).list; if (!Array.isArray(raw)) return { list: null };
  const list: ReadingPath[] = [];
  for (const r of raw.slice(0, 30)) { const p = rec(r), id = typeof p.id === "string" ? p.id.slice(0, 40) : "", slugs = Array.isArray(p.slugs) ? [...new Set(p.slugs.filter((s): s is string => typeof s === "string" && !!s))].slice(0, 12) : []; if (id && !list.some((q) => q.id === id)) list.push({ id, title: words(p.title, 90), lead: words(p.lead, 240), slugs, ...(p.off === true ? { off: true } : {}) }); }
  return { list };
}
