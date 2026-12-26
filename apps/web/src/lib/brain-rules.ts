/** No imports: the edge functions load this file too. */
type Lang = "pl" | "en" | "it";

/** E27: words the owner never wants to read, language by language (site_settings `brain_rules`). A star at the end takes every ending: «gratis», «magi*». */
export type BrainRules = { on: boolean; /** Also asked of the AI and looked for in its answers. */ ai: boolean; words: Record<Lang, string[]> };
const list = (v: unknown) => [...new Set((Array.isArray(v) ? v : []).map((x) => String(x).trim().slice(0, 60)).filter((x) => x.length > 1))].slice(0, 200);
export function normalizeRules(v: unknown): BrainRules {
  const o = (v ?? {}) as { on?: boolean; ai?: boolean; words?: Partial<Record<Lang, unknown>> };
  return { on: o.on !== false, ai: o.ai !== false, words: { pl: list(o.words?.pl), en: list(o.words?.en), it: list(o.words?.it) } };
}
const re = (w: string) => new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/\*$/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")}${w.endsWith("*") ? "[\\p{L}]*" : ""}(?![\\p{L}\\p{N}])`, "giu");
export function findBanned(text: string, g: Lang, r: BrainRules): { word: string; at: number }[] {
  if (!r.on || !text) return [];
  return r.words[g].flatMap((w) => { try { const m = re(w).exec(text); return m ? [{ word: m[0], at: m.index }] : []; } catch { return []; } });
}
/** One line for the instructions of the AI. */
export const rulesLine = (r: BrainRules, g: Lang) => (r.on && r.ai && r.words[g].length ? `\nNEVER use these words or expressions (say it another way): ${r.words[g].join(", ")}.` : "");
