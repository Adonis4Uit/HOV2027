/** Colour seasons for the self scanner: a reading of skin, hair and eye colour, done in the browser. */
export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export type Season = (typeof SEASONS)[number];
export type Undertone = "warm" | "cool" | "neutral";

export const SEASON_PALETTE: Record<Season, { colors: string[]; avoid: string[]; metal: "gold" | "silver" | "rose" }> = {
  spring: { colors: ["#F6C28B", "#F28C6A", "#E9B44C", "#9BC53D", "#5FB49C", "#3AAFA9", "#F4A7B9", "#E4572E", "#FFF1D0", "#C98B5E", "#7EB6D9", "#8E5572"], avoid: ["#0B0B0D", "#5B6770", "#4B2E83"], metal: "gold" },
  summer: { colors: ["#B7C4CF", "#8FA6CB", "#C8A2C8", "#D9A5B3", "#7C9EA6", "#A3B18A", "#E8DFF5", "#6D7F9B", "#F2E9E4", "#9A8C98", "#B56576", "#4A6C8C"], avoid: ["#E4572E", "#F2A900", "#0B0B0D"], metal: "silver" },
  autumn: { colors: ["#8C3B1F", "#C1672D", "#D9A441", "#6B7A2A", "#3E5641", "#7A4B2A", "#A23B32", "#E0C097", "#5C3D2E", "#2F5D62", "#B5651D", "#6E1F2B"], avoid: ["#F4A7B9", "#B7C4CF", "#FFFFFF"], metal: "gold" },
  winter: { colors: ["#0B0B0D", "#FFFFFF", "#B00020", "#0F4C81", "#5B2A86", "#00796B", "#E6007E", "#1B1F3B", "#C0C0C8", "#6E1F2B", "#2E86AB", "#F7F7FA"], avoid: ["#C1672D", "#D9A441", "#E0C097"], metal: "silver" },
};

const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
/** sRGB → CIE Lab (D65). */
export function lab([r, g, b]: [number, number, number]): [number, number, number] {
  const R = lin(r), G = lin(g), B = lin(b);
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export const hex = ([r, g, b]: [number, number, number]) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

export type SelfReading = { season: Season; undertone: Undertone; contrast: "low" | "medium" | "high"; skin: string; hair: string; eyes: string };
/** Warm or cool from the skin's yellow/red balance; light or deep from hair and eyes; then the season. */
export function readSelf(skin: [number, number, number], hair: [number, number, number], eyes: [number, number, number]): SelfReading {
  const [Ls, as, bs] = lab(skin), [Lh, , bh] = lab(hair), [Le] = lab(eyes);
  const warmth = bs - as * 0.9 + (bh > 14 ? 2 : 0);
  const undertone: Undertone = warmth > 7.5 ? "warm" : warmth < 3.5 ? "cool" : "neutral";
  const gap = Math.abs(Ls - Lh);
  const contrast = gap > 45 ? "high" : gap > 25 ? "medium" : "low";
  const deep = (Lh + Le) / 2 < 34;
  const season: Season = undertone === "warm" ? (deep ? "autumn" : "spring") : undertone === "cool" ? (deep || contrast === "high" ? "winter" : "summer") : deep ? (bs > 16 ? "autumn" : "winter") : bs > 16 ? "spring" : "summer";
  return { season, undertone, contrast, skin: hex(skin), hair: hex(hair), eyes: hex(eyes) };
}
