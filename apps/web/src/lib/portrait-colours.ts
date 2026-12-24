import type { LocalTraits } from "./venus-traits";

const sat = (h: string) => { const n = parseInt(h.slice(1, 7), 16), c = [n >> 16, (n >> 8) & 255, n & 255]; return Math.max(...c) - Math.min(...c); };
const lum = (h: string) => { const n = parseInt(h.slice(1, 7), 16); return (n >> 16) * 3 + ((n >> 8) & 255) * 6 + (n & 255); };
/** Colours of a sign for the Ascendant (calm first) or for the Midheaven (dark first), as in the style sheet. */
export const coloursFor = (t: LocalTraits, point: "rising" | "mc") => [...t.colours.slice(0, 6)].sort((a, b) => (point === "mc" ? lum(a.hex) - lum(b.hex) : sat(a.hex) - sat(b.hex)));
