/** The visitor's own measures (cm), kept on the device (`hov.measures`) and, when signed in, with the profile. */
export const MEASURE_KEYS = ["height", "shoulders", "bust", "waist", "hips", "inseam", "foot"] as const;
export type MeasureKey = (typeof MEASURE_KEYS)[number];
export type Measures = Partial<Record<MeasureKey, number>>;
export const MEASURE_RANGE: Record<MeasureKey, [number, number]> = { height: [130, 215], shoulders: [30, 60], bust: [60, 150], waist: [45, 150], hips: [60, 160], inseam: [55, 100], foot: [20, 32] };
export const FIGURES = ["hourglass", "pear", "inverted", "rectangle", "apple"] as const;
export type Figure = (typeof FIGURES)[number];
const KEY = "hov.measures";

export function cleanMeasures(v: unknown): Measures {
  const out: Measures = {};
  if (!v || typeof v !== "object") return out;
  for (const k of MEASURE_KEYS) {
    const n = Number((v as Record<string, unknown>)[k]);
    const [lo, hi] = MEASURE_RANGE[k];
    if (Number.isFinite(n) && n >= lo && n <= hi) out[k] = Math.round(n * 10) / 10;
  }
  return out;
}
export function loadMeasures(): Measures {
  try { return cleanMeasures(JSON.parse(localStorage.getItem(KEY) ?? "null")); } catch { return {}; }
}
export function saveMeasures(m: Measures) {
  try {
    localStorage.setItem(KEY, JSON.stringify(cleanMeasures(m)));
    window.dispatchEvent(new Event("hov-measures"));
  } catch { /* storage blocked */ }
}
/** The figure from bust, waist and hips (shoulders help when given): the classic five. */
export function figureOf(m: Measures): Figure | null {
  const { bust, waist, hips } = m;
  if (!bust || !waist || !hips) return null;
  const top = m.shoulders ? Math.max(bust, m.shoulders * 2.05) : bust;
  const d = top - hips;
  const curve = (Math.min(top, hips) - waist) / Math.min(top, hips);
  if (waist >= Math.max(bust, hips) * 0.96) return "apple";
  if (Math.abs(d) <= hips * 0.055) return curve >= 0.2 ? "hourglass" : "rectangle";
  return d > 0 ? "inverted" : "pear";
}
/** A rough EU clothing size from bust/hips (women) or chest (men), only to compare with a piece. */
export function euSize(m: Measures, gender: "f" | "m" | "x" = "f"): number | null {
  const b = m.bust, h = m.hips;
  if (!b) return null;
  if (gender === "m") return Math.round(b / 2 / 2) * 2;
  const byBust = 36 + Math.round((b - 84) / 4) * 2;
  const byHips = h ? 36 + Math.round((h - 90) / 4) * 2 : byBust;
  return Math.max(30, Math.min(56, Math.max(byBust, byHips)));
}
