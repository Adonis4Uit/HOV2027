/** One rule for everything that is paid (owner, 27/12/2026): money and Venus Points, or money only. Setting «pay»; the same sums are done in the database (functions points_on, points_cost). No imports. */
export const PAY_ITEMS = ["live", "reading", "book", "style", "report", "app"] as const;
export type PayItem = (typeof PAY_ITEMS)[number];
export type PayRule = { /** Off = money only, everywhere. */ points: boolean; /** Points for one złoty. */ rate: number; /** The same, thing by thing. */ items: Record<PayItem, boolean>; /** Points chosen by hand: live, livePair, book, astral, matrix, complete, numerology. */ costs: Record<string, number> };
export const PAY_COSTS = ["live", "livePair", "astral", "matrix", "complete", "numerology", "book", "style_pack", "style_online", "style_home", "style_shopping", "style_look"] as const;
export const PAY_DEFAULT: PayRule = { points: true, rate: 3, items: { live: true, reading: true, book: true, style: true, report: true, app: true }, costs: {} };
export function normalizePay(v: unknown): PayRule {
  const o = (v && typeof v === "object" ? v : {}) as Partial<PayRule>, i = (o.items ?? {}) as Partial<Record<PayItem, boolean>>, r = Number(o.rate), c: Record<string, number> = {};
  for (const k of PAY_COSTS) { const n = Math.round(Number(o.costs?.[k])); if (n > 0) c[k] = Math.min(n, 9_999_999); }
  return { points: o.points !== false, rate: r > 0 ? Math.min(100, Math.max(0.1, Math.round(r * 100) / 100)) : PAY_DEFAULT.rate, items: Object.fromEntries(PAY_ITEMS.map((k) => [k, i[k] !== false])) as PayRule["items"], costs: c };
}
export const pointsOn = (r: PayRule, k: PayItem) => r.points && r.items[k];
/** How many points something costs; 0 = it is paid with money only. */
export const pointsCost = (r: PayRule, k: PayItem, pln: number, key: string = k) => (!pointsOn(r, k) || pln <= 0 ? 0 : (r.costs[key] ?? Math.max(1, Math.ceil(pln * r.rate))));
