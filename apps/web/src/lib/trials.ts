/**
 * Two versions at once (C47, switch «pieceTrials»): half of the visitors see another title or another first photo of the same piece,
 * and the house counts who opens it. Setting `trials` {list}, counts in `trial_stats` (only totals per day, nobody is recognised).
 */
import { cleanL3, type L3p } from "./l3";
export type Trial = { id: string; slug: string; kind: "title" | "photo"; title: L3p; photo: string; status: "on" | "off" | "done"; from: string; to?: string; won?: "a" | "b" };
export const TRIALS_MAX = 6;
const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
export function normalizeTrials(v: unknown): Trial[] {
  const list = (v as { list?: unknown } | null)?.list;
  return (Array.isArray(list) ? list : []).slice(0, 60).map((x) => {
    const o = (x ?? {}) as Partial<Trial>;
    return { id: String(o.id ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 24), slug: String(o.slug ?? "").slice(0, 120), kind: o.kind === "photo" ? "photo" as const : "title" as const, title: cleanL3(o.title, 160), photo: typeof o.photo === "string" ? o.photo.slice(0, 500) : "", status: o.status === "on" || o.status === "done" ? o.status : "off" as const, from: day(o.from), to: day(o.to) || undefined, won: o.won === "a" || o.won === "b" ? o.won : undefined };
  }).filter((x) => x.id && x.slug && (x.kind === "photo" ? x.photo : Object.values(x.title).some(Boolean)));
}
/** The version of one browser: its lasting number 0–99, mixed with the test, so that two tests do not always go together. */
export function versionOf(id: string, bucket: number): "a" | "b" {
  let h = bucket * 7919 + 17;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (h >>> 3) % 2 ? "b" : "a";
}
export type Count = { seen: number; goal: number };
export const rate = (c: Count) => (c.seen ? Math.min(1, c.goal / c.seen) : 0);
/** How sure it is that the better one is really better (0.5 = a coin, 1 = certain). */
export function sureness(a: Count, b: Count): number {
  if (!a.seen || !b.seen) return 0.5;
  const p = (a.goal + b.goal) / (a.seen + b.seen), se = Math.sqrt(p * (1 - p) * (1 / a.seen + 1 / b.seen));
  if (!se || !Number.isFinite(se)) return 0.5;
  const z = Math.abs(rate(a) - rate(b)) / se, t = 1 / (1 + 0.2316419 * z);
  return 1 - 0.3989423 * Math.exp((-z * z) / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
}
/** Enough to decide: a hundred people for each version, ten who opened, and nine chances out of ten. */
export const decided = (a: Count, b: Count) => a.seen >= 100 && b.seen >= 100 && a.goal + b.goal >= 10 && sureness(a, b) >= 0.9;
