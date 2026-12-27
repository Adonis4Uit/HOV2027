import type { Sign } from "@hov/astro/zodiac";
import type { ClosetKind } from "./closet";
import type { Ink, Piece } from "./look-machine";
import { colourGap } from "./my-colours";
import { isNeutral } from "./venus-wear";

/** G33: a colour she already has, and four ways to wear it for a Venus: tone on tone, calm, awake, evening. */
export const WAYS = ["tone", "calm", "awake", "night"] as const;
export type Way = (typeof WAYS)[number];
/** The neutrals of a wardrobe; `k` is the key of their name. */
const NEUTRALS = [["cream", "#F3EADB"], ["sand", "#D8C3A2"], ["camel", "#B98A55"], ["grey", "#8B8A8C"], ["chocolate", "#4A2E22"], ["navy", "#1F2A44"], ["black", "#141315"]] as const;
export type Mate = { hex: string; name?: string; /** Name in the texts, for neutrals and shades. */ k?: string };
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a: string, b: string, t: number) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i]! - v) * t).toString(16).padStart(2, "0")).join("")}`;
export const light = (h: string) => { const [r, g, b] = rgb(h) as [number, number, number]; return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
/** The two colours that go with `hex`, for each way. Always from the palette of the sign when it has one that stands apart enough. */
export function matesOf(hex: string, palette: Ink[]): Record<Way, [Mate, Mate]> {
  const L = light(hex), far = palette.map((c) => ({ c, g: colourGap(hex, c.hex) })).filter((x) => x.g > 22).sort((a, b) => b.g - a.g), own = (x?: { c: Ink }): Mate => (x ? { hex: x.c.hex, name: x.c.name } : { hex: "#D8C3A2", k: "sand" });
  const neutral = [...NEUTRALS].map(([k, h]) => ({ k, h, g: colourGap(hex, h), d: Math.abs(light(h) - L) })).filter((x) => x.g > 24).sort((a, b) => Math.abs(a.d - 0.42) - Math.abs(b.d - 0.42)), n = neutral[0]!, n2 = neutral.find((x) => x.k !== n.k && Math.sign(light(x.h) - L) !== Math.sign(light(n.h) - L)) ?? neutral[1]!;
  // Awake: strong, but one of the two stays quiet. Evening: the darkest of the sign, and one that shines.
  const bold = far.filter((x) => !isNeutral(x.c.hex)), mid = bold.filter((x) => x.g < 95)[0] ?? bold[0] ?? far[0], quiet = mid && light(mid.c.hex) > 0.5, dark = [...far].sort((a, b) => light(a.c.hex) - light(b.c.hex))[0], glow = [...far].filter((x) => x !== dark).sort((a, b) => light(b.c.hex) - light(a.c.hex))[0];
  return {
    tone: [{ hex: mix(hex, L > 0.5 ? "#3a2a26" : "#fff6ea", L > 0.5 ? 0.34 : 0.46), k: L > 0.5 ? "deeper" : "lighter" }, { hex: mix(hex, L > 0.5 ? "#ffffff" : "#120c10", 0.42), k: L > 0.5 ? "lighter" : "deeper" }],
    calm: [{ hex: n.h, k: n.k }, { hex: n2.h, k: n2.k }], awake: [own(mid), { hex: quiet ? "#1F2A44" : "#F3EADB", k: quiet ? "navy" : "cream" }], night: [own(dark), own(glow)],
  };
}
/** What she can choose, and what goes around it in each way. */
export const MAIN = { jacket: ["blazer", "outer"], top: ["blouse", "top"], skirt: ["midiskirt", "bottom"], trousers: ["trousers", "bottom"], dress: ["daydress", "dress"], bag: ["handbag", "bag"], shoes: ["heels", "shoes"] } as const satisfies Record<string, readonly [string, ClosetKind]>;
export type Main = keyof typeof MAIN;
const AROUND: Record<Main, Record<Way, [string, string]>> = {
  jacket: { tone: ["trousers", "turtleneck"], calm: ["trousers", "shirt"], awake: ["midiskirt", "blouse"], night: ["slipdress", "heels"] },
  top: { tone: ["trousers", "cardigan"], calm: ["trousers", "coat"], awake: ["midiskirt", "blazer"], night: ["maxiskirt", "clutch"] },
  skirt: { tone: ["sweater", "ankleboots"], calm: ["shirt", "blazer"], awake: ["blouse", "loafers"], night: ["corset", "heels"] },
  trousers: { tone: ["sweater", "coat"], calm: ["shirt", "loafers"], awake: ["blouse", "blazer"], night: ["corset", "heels"] },
  dress: { tone: ["cardigan", "ankleboots"], calm: ["coat", "flats"], awake: ["blazer", "handbag"], night: ["cape", "clutch"] },
  bag: { tone: ["coat", "sweater"], calm: ["trousers", "shirt"], awake: ["daydress", "blazer"], night: ["evening", "heels"] },
  shoes: { tone: ["trousers", "sweater"], calm: ["jeans", "shirt"], awake: ["midiskirt", "blouse"], night: ["evening", "clutch"] },
};
const KIND: Record<string, ClosetKind> = { trousers: "bottom", jeans: "bottom", midiskirt: "bottom", maxiskirt: "bottom", turtleneck: "top", shirt: "top", blouse: "top", corset: "top", sweater: "top", cardigan: "top", blazer: "outer", coat: "outer", cape: "outer", slipdress: "dress", daydress: "dress", evening: "dress", heels: "shoes", ankleboots: "shoes", loafers: "shoes", flats: "shoes", clutch: "bag", handbag: "bag" };
export function outfit(main: Main, hex: string, way: Way, mates: [Mate, Mate]): Piece[] {
  const [t, k] = MAIN[main], p = (type: string, kind: ClosetKind, ink: Ink): Piece => ({ id: `${way}-${type}`, kind, type, fabric: null, ink });
  return [p(t, k, { hex }), ...AROUND[main][way].map((x, i) => p(x, KIND[x] ?? "top", { hex: mates[i as 0 | 1].hex }))];
}
export type { Sign };
