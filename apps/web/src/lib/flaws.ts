import { cleanL3, sayL3, type L3p } from "./l3";
/** One mark of a garment (C2): what it is, how big, where on the first photo (in %), and whether it shows from a metre away. */
export type Flaw = { text: L3p; photo?: string; x?: number; y?: number; mm?: number; far?: boolean };
const pct = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(Math.max(0, Math.min(100, v)) * 10) / 10 : undefined);
export function cleanFlaws(v: unknown): Flaw[] {
  return (Array.isArray(v) ? v : []).slice(0, 8).map((r) => {
    const o = (r ?? {}) as Record<string, unknown>, x = pct(o.x), y = pct(o.y), mm = Number(o.mm);
    const photo = typeof o.photo === "string" && /^(\/media\/|\/gen\/|\/files\/|https:\/\/)/.test(o.photo) ? o.photo.slice(0, 600) : undefined;
    return { text: cleanL3(o.text, 300), ...(photo && { photo }), ...(x !== undefined && y !== undefined && { x, y }), ...(mm > 0 && mm <= 1000 && { mm: Math.round(mm * 10) / 10 }), far: o.far === true };
  }).filter((f) => sayL3(f.text, "pl"));
}
