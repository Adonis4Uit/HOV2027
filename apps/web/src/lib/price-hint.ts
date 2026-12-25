/**
 * The suggested price of a piece (idea B50, switch «priceHint»): what similar pieces were really paid and how long they waited in the window.
 * Pure sums, no network: the card in the piece editor (components/admin/PriceHint) reads the shop and calls this.
 */
import { fabricOf } from "./fabrics";

export type HintPiece = { id?: string; title: string; category: string; maker?: string | null; year?: number | null; era?: string | null; fabric?: string | null; condition?: string | null; price: number };
export type HintPast = HintPiece & { id: string; /** What was paid, in PLN; for the pieces still in the window, what is asked. */ paid: number; sold: boolean; /** Days in the window, when known. */ days: number | null };
export type HintLine = { id: string; title: string; paid: number; days: number | null; sold: boolean; like: ("category" | "fabric" | "maker" | "time" | "state")[] };
export type Hint = { price: number; low: number; high: number; /** From real sales, or only from what is asked in the window. */ real: boolean; days: number | null; pace: "fast" | "fair" | "slow" | null; lines: HintLine[]; n: number };

export const roundPrice = (n: number) => (n >= 1000 ? Math.round(n / 50) * 50 : n >= 200 ? Math.round(n / 10) * 10 : Math.round(n / 5) * 5);
/** «Excellent» in any of the three languages → a step of 0–4 (the wording of lib/piece-i18n CONDITIONS, plus what is written by hand). */
const STATE: [RegExp, number][] = [[/tags|etichet|metk|\bnew\b|\bnuov|\bnow[ya]\b/i, 4], [/excellent|eccellent|ideal|perfett/i, 3], [/very good|ottim|bardzo dobr/i, 2], [/good|buon|dobr/i, 1]];
const state = (s?: string | null) => (s ? STATE.find(([r]) => r.test(s))?.[1] ?? null : null);
const norm = (s?: string | null) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, " ").trim();
const decade = (p: HintPiece) => (p.year ? Math.floor(p.year / 10) * 10 : p.era ? Number(p.era.replace(/\D/g, "").slice(-2)) + (Number(p.era.replace(/\D/g, "").slice(-2)) < 30 ? 2000 : 1900) || null : null);

/** What a wait says about the price that was paid: gone in a week it could have cost more, three months of waiting say less. */
const paceOf = (d: number | null) => (d == null ? 1 : d <= 7 ? 1.08 : d <= 45 ? 1 : d <= 90 ? 0.94 : 0.88);

function near(p: HintPiece, x: HintPast): { w: number; like: HintLine["like"] } {
  const like: HintLine["like"] = [];
  let w = 0;
  if (p.category === x.category) { w += 3; like.push("category"); }
  const f = fabricOf(p.fabric);
  if (f && f === fabricOf(x.fabric)) { w += 2; like.push("fabric"); }
  const m = norm(p.maker);
  if (m.length > 2 && m === norm(x.maker)) { w += 4; like.push("maker"); }
  const a = decade(p), b = decade(x);
  if (a && b && Math.abs(a - b) <= 10) { w += a === b ? 1 : 0.5; if (a === b) like.push("time"); }
  const s = state(p.condition), t = state(x.condition);
  if (s != null && t != null) { if (s === t) { w += 1; like.push("state"); } else w -= Math.abs(s - t) * 0.4; }
  return { w, like };
}

export function priceHint(p: HintPiece, past: HintPast[]): Hint | null {
  const rank = (list: HintPast[]) => list.filter((x) => x.id !== p.id && x.paid > 0).map((x) => ({ x, ...near(p, x) })).filter((r) => r.w >= 3 && (r.like.includes("category") || r.like.includes("maker"))).sort((a, b) => b.w - a.w).slice(0, 12);
  const sold = rank(past.filter((x) => x.sold)), real = sold.length >= 2, use = real ? sold : rank(past);
  if (use.length < 2) return null;
  // The odd one out (a couture gown among T-shirts) must not pull the sum: prices beyond two and a half times the middle one are left out.
  const mid = [...use].map((r) => r.x.paid).sort((a, b) => a - b)[Math.floor(use.length / 2)]!, kept = use.filter((r) => r.x.paid <= mid * 2.5 && r.x.paid >= mid / 2.5);
  const list = kept.length >= 2 ? kept : use, sum = list.reduce((s, r) => s + r.w, 0);
  const fix = (r: (typeof list)[number]) => { const a = state(p.condition), b = state(r.x.condition); return r.x.paid * (r.x.sold ? paceOf(r.x.days) : 1) * (a != null && b != null ? 1 + (a - b) * 0.06 : 1); };
  const mean = list.reduce((s, r) => s + fix(r) * r.w, 0) / sum, dev = Math.sqrt(list.reduce((s, r) => s + r.w * (fix(r) - mean) ** 2, 0) / sum), wide = Math.min(mean * 0.3, Math.max(mean * 0.08, dev));
  const waits = list.filter((r) => r.x.sold && r.x.days != null).map((r) => r.x.days!).sort((a, b) => a - b), days = waits.length ? waits[Math.floor(waits.length / 2)]! : null;
  return {
    price: roundPrice(mean), low: roundPrice(mean - wide), high: roundPrice(mean + wide), real, days, pace: days == null ? null : days <= 14 ? "fast" : days <= 60 ? "fair" : "slow", n: list.length,
    lines: list.slice(0, 4).map((r) => ({ id: r.x.id, title: r.x.title, paid: r.x.paid, days: r.x.days, sold: r.x.sold, like: r.like })),
  };
}
