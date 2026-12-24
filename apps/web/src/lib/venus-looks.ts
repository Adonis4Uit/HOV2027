import type { Sign } from "@hov/astro/zodiac";
import { CLOSET_KINDS, CLOSET_TYPES, type ClosetKind } from "./closet";

/** Styles people talk about, and the Venuses closest to each (texts: «Aesthetics»). */
export const AESTHETICS: Record<string, Sign[]> = {
  oldmoney: ["taurus", "virgo", "capricorn", "libra", "cancer"], coquette: ["libra", "cancer", "pisces"], boho: ["sagittarius", "pisces", "taurus", "leo"], academia: ["virgo", "capricorn", "gemini"],
  minimal: ["virgo", "aquarius", "capricorn"], romantic: ["cancer", "libra", "pisces"], goth: ["scorpio", "pisces", "aries"], sporty: ["aries", "gemini", "sagittarius", "aquarius"],
  paris: ["gemini", "libra", "virgo"], western: ["sagittarius", "aries", "taurus", "leo"], glam: ["leo", "scorpio", "taurus"], avant: ["aquarius", "gemini", "scorpio"],
};
export const OCCASIONS = ["day", "work", "date", "party", "travel", "wedding"] as const, VOLUMES = ["quiet", "normal", "loud"] as const, SEASONS4 = ["spring", "summer", "autumn", "winter"] as const, ACCESSORIES = ["bags", "glasses", "belts", "hats", "hose", "scarves"] as const, AGES = ["a20", "a40", "a60"] as const, HIM = ["wear", "colour", "detail"] as const;

/** Twelve pieces for each Venus: «type fabric colour», type and fabric as in the member's wardrobe (names from the texts «Closet»), colour = its place in the palette of the sign. */
const CAP: Record<Sign, string> = {
  aries: "biker leather 2|blazer wool 0|tshirt cotton 1|tank jersey 0|trousers leather 2|jeans denim 5|miniskirt patent 0|jumpsuit viscose 0|ankleboots leather 2|sneakers canvas 1|crossbody leather 3|scarf silk 4",
  taurus: "coat wool 3|cardigan cashmere 3|sweater cashmere 0|blouse silk 5|midiskirt velvet 0|trousers corduroy 1|knitdress knit 2|slipdress satin 0|boots suede 1|loafers leather 1|shoulderbag leather 1|silkscarf silk 4",
  gemini: "trench cotton 1|jacket denim 5|shirt cotton 3|blouse chiffon 0|turtleneck knit 2|trousers linen 5|miniskirt cotton 4|daydress viscose 0|flats patent 2|sneakers canvas 1|crossbody patent 2|silkscarf silk 3",
  cancer: "coat wool 5|cardigan knit 0|sweater mohair 2|blouse silk 1|tank satin 1|maxiskirt viscose 3|trousers wool 5|slipdress satin 1|flats leather 0|ankleboots suede 5|shoulderbag suede 5|silkscarf silk 4",
  leo: "cape wool 1|blazer velvet 2|shirt satin 5|corset satin 3|trousers wool 5|midiskirt satin 1|evening satin 0|jumpsuit velvet 2|heels metal 0|boots leather 1|handbag leather 1|silkscarf silk 4",
  virgo: "trench cotton 1|blazer wool 4|shirt cotton 3|turtleneck knit 2|sweater cashmere 1|trousers wool 2|midiskirt wool 0|shirtdress linen 1|loafers leather 5|flats leather 2|tote leather 5|belt leather 5",
  libra: "coat wool 0|blazer tweed 2|blouse silk 3|cardigan cashmere 1|corset satin 0|midiskirt satin 2|trousers viscose 5|daydress chiffon 4|heels satin 0|flats satin 2|handbag leather 3|silkscarf silk 1",
  scorpio: "trench leather 0|blazer wool 0|turtleneck knit 2|body lace 4|corset satin 1|trousers leather 0|midiskirt velvet 3|slipdress satin 1|boots leather 0|heels patent 5|handbag leather 1|gloves leather 0",
  sagittarius: "jacket suede 5|cape wool 2|shirt denim 0|blouse viscose 4|sweater wool 1|jeans denim 0|maxiskirt viscose 3|daydress cotton 1|boots leather 5|ankleboots suede 2|crossbody leather 5|hat wool 5",
  capricorn: "coat wool 3|blazer wool 1|vest wool 4|turtleneck cashmere 2|shirt cotton 2|trousers wool 1|midiskirt tweed 0|knitdress wool 5|laceups leather 1|boots leather 1|handbag leather 5|watch metal 0",
  aquarius: "puffer technical 1|blazer synthetic 0|raincoat technical 5|tank jersey 4|tshirt cotton 5|trousers technical 4|miniskirt sequin 1|jumpsuit denim 0|sneakers technical 5|ankleboots patent 1|beltbag technical 3|sunglasses metal 1",
  pisces: "coat mohair 1|cardigan mohair 3|blouse chiffon 0|tank silk 3|sweater cashmere 2|maxiskirt chiffon 4|trousers linen 0|slipdress silk 1|sandals leather 3|flats satin 1|shoulderbag knit 5|scarf chiffon 2",
};
export type CapsulePiece = { type: string; kind: ClosetKind; fabric: string; colour: number };
export const capsuleOf = (s: Sign): CapsulePiece[] => CAP[s].split("|").map((x) => { const [type, fabric, c] = x.split(" ") as [string, string, string]; return { type, kind: CLOSET_KINDS.find((k) => CLOSET_TYPES[k].includes(type)) ?? "other", fabric, colour: Number(c) }; });

const n = (h: string) => { const v = parseInt(h.slice(1, 7), 16); return [v >> 16, (v >> 8) & 255, v & 255] as const; };
const lum = (h: string) => { const [r, g, b] = n(h); return r * 3 + g * 6 + b; }, sat = (h: string) => Math.max(...n(h)) - Math.min(...n(h)), warm = (h: string) => { const [r, , b] = n(h); return r - b; };
/** Two colours of the palette for each season: the darkest for winter, the lightest for spring, the warmest for autumn, the brightest for summer; no two seasons share the main one. */
export function seasonColours<T extends { hex: string }>(all: T[]): Record<(typeof SEASONS4)[number], T[]> {
  const by: [(typeof SEASONS4)[number], (c: T) => number][] = [["winter", (c) => lum(c.hex)], ["spring", (c) => -lum(c.hex)], ["autumn", (c) => -warm(c.hex)], ["summer", (c) => -sat(c.hex)]], used: T[] = [], out = {} as Record<(typeof SEASONS4)[number], T[]>;
  for (const [s, f] of by) { const sorted = [...all].sort((a, b) => f(a) - f(b)), main = sorted.find((c) => !used.includes(c)) ?? sorted[0]!; used.push(main); out[s] = [main]; }
  // The second colour: first the ones nobody has taken yet, then the next best of that season.
  for (const [s, f] of by) { const rest = [...all].filter((c) => c !== out[s][0]).sort((a, b) => Number(used.includes(a)) - Number(used.includes(b)) || f(a) - f(b)); if (rest[0]) { out[s].push(rest[0]); used.push(rest[0]); } }
  return out;
}
/** The palette at three volumes: a whisper keeps the calmest colours, out loud takes them all, the strongest first. */
export function volumeColours<T extends { hex: string }>(all: T[], v: 0 | 1 | 2): T[] {
  const calm = [...all].sort((a, b) => sat(a.hex) - sat(b.hex));
  return v === 0 ? calm.slice(0, 2) : v === 1 ? calm.slice(0, 4) : [...calm].reverse();
}
