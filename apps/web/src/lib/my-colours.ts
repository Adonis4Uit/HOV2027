"use client";
// C34 · «My drawer of colours»: what she keeps while she looks round the house. Without an account it stays on the device (lib/my-items).
import { useItems } from "./my-items";
import { colourHex } from "./colour-names";

export type MyColour = { hex: string; name: string; /** Where she met it: the name of the sign, of the piece… */ from?: string };
export const useMyColours = () => useItems<MyColour>("colour");
export const HEX = /^#[0-9a-f]{6}$/i;
export const colourRef = (hex: string) => hex.toLowerCase();

const lab = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16), [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { const c = v / 255; return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92; }) as [number, number, number];
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
/** How far two colours are for the eye (0 = the same; under 24 they are cousins). */
export function colourGap(a: string, b: string) { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }
/** The colours written on a piece («black, gold» = two). */
export const pieceColours = (text: string | null | undefined) => (text ?? "").split(/[,;/&+]|\s(?:and|with|i|z|e|con)\s/i).map((x) => colourHex(x.trim())).filter((x): x is string => !!x);
export const isNear = (hex: string, text: string | null | undefined) => pieceColours(text).some((c) => colourGap(hex, c) <= 24);
