import type { Lang } from "./tarot";

/** E18: a few texts at a time, proposed by the AI for the gaps of the brain; the owner says yes or no (site_settings `brain_five`, options and the proposals waiting). */
export type FiveItem = { key: string; sheet: string; label: string; group: string; why: string; now: Record<Lang, string>; text: Record<Lang, string> };
export type Five = { on: boolean; /** Days between one round and the next, 1–31. */ every: number; many: number; last: string; items: FiveItem[]; /** Refused: not proposed again. */ no: string[] };
export const EVERY = [1, 5, 7, 10, 15, 20, 30];
const L: Lang[] = ["pl", "en", "it"], s = (v: unknown, n: number) => String(v ?? "").slice(0, n), three = (v: unknown) => Object.fromEntries(L.map((g) => [g, s((v as Record<string, unknown> | undefined)?.[g], 1500)])) as Record<Lang, string>;
export function normalizeFive(v: unknown): Five {
  const o = (v ?? {}) as Partial<Five>, n = (x: unknown, a: number, b: number, d: number) => { const y = Math.round(Number(x)); return Number.isFinite(y) && y >= a ? Math.min(b, y) : d; };
  return { on: o.on === true, every: n(o.every, 1, 31, 7), many: n(o.many, 1, 10, 5), last: s(o.last, 30), items: (Array.isArray(o.items) ? o.items : []).slice(0, 10).filter((x) => typeof x?.key === "string").map((x) => ({ key: s(x.key, 90), sheet: s(x.sheet, 120), label: s(x.label, 120), group: s(x.group, 20), why: s(x.why, 12), now: three(x.now), text: three(x.text) })), no: (Array.isArray(o.no) ? o.no : []).map((x) => s(x, 90)).slice(-500) };
}
/** The next round is due (nothing is proposed while the last one is still waiting for an answer). */
export const fiveDue = (f: Five, now = Date.now()) => f.on && !f.items.length && (!f.last || now - Date.parse(f.last) >= f.every * 86_400_000 - 3_600_000);
