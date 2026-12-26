/** The price of «My book» (N93), setting «book»: paid or free, an offer between two dates, corrections allowed. */
export type BookCfg = { mode: "paid" | "free"; pln: number; eur: number | null; offer: { on: boolean; from: string; until: string; pln: number; eur: number | null }; changes: number };
export const BOOK_DEFAULT: BookCfg = { mode: "paid", pln: 59, eur: null, offer: { on: false, from: "", until: "", pln: 0, eur: null }, changes: 3 };
const num = (v: unknown, d: number, max: number) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Math.min(max, Math.max(0, Number(v))) : d), day = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v ?? "")) ? String(v) : "");
export function normalizeBook(v: unknown): BookCfg {
  const o = (v && typeof v === "object" ? v : {}) as Partial<BookCfg>, f = (o.offer && typeof o.offer === "object" ? o.offer : {}) as Partial<BookCfg["offer"]>;
  return { mode: o.mode === "free" ? "free" : "paid", pln: num(o.pln, 59, 5000), eur: num(o.eur, 0, 2000) || null, offer: { on: f.on === true, from: day(f.from), until: day(f.until), pln: num(f.pln, 0, 5000), eur: num(f.eur, 0, 2000) || null }, changes: Math.round(num(o.changes, 3, 20)) };
}
