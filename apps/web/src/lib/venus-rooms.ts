/** Data of the pages «dress with your Venus» (C9–C15, 25/12): the pieces of each formula, suitcase and style. Words: messages «Uniform», «WorkVenus», «MotherVenus», «CabinCase», «GuestVenus», «StyleBook». */
import type { Sign } from "@hov/astro/zodiac";
import { CLOSET_KINDS, CLOSET_TYPES } from "./closet";
import type { Ink, Piece } from "./look-machine";
import { capsuleOf } from "./venus-looks";

export const kindOf = (type: string) => CLOSET_KINDS.find((k) => CLOSET_TYPES[k].includes(type)) ?? "other";
/** «type» takes fabric and colour from the twelve pieces of the sign; «type:fabric:colour» is a piece that is not among them. */
const dress = (s: Sign, code: string, colours: Ink[]): Piece[] => {
  const cap = capsuleOf(s);
  return code.split(" ").map((x) => {
    const [type, fabric, c] = x.split(":") as [string, string?, string?], own = cap.find((p) => p.type === type);
    return { id: x, kind: kindOf(type), type, fabric: fabric ?? own?.fabric ?? "cotton", ink: colours[(c ? Number(c) : own?.colour ?? 0) % colours.length]! };
  });
};

export const FORMULAS = ["fast", "full", "out"] as const;
export type Formula = (typeof FORMULAS)[number];
const UNIFORM: Record<Sign, string> = {
  aries: "biker tshirt jeans|blazer trousers ankleboots|blazer jumpsuit", taurus: "knitdress boots|sweater trousers loafers|blouse midiskirt shoulderbag", gemini: "shirt trousers sneakers|trench turtleneck miniskirt|jacket daydress silkscarf",
  cancer: "sweater trousers flats|cardigan blouse maxiskirt|cardigan slipdress silkscarf", leo: "jumpsuit boots|shirt trousers handbag|blazer corset heels", virgo: "shirtdress belt loafers|blazer shirt trousers tote|turtleneck midiskirt flats",
  libra: "cardigan daydress flats|blazer blouse trousers|blazer corset midiskirt", scorpio: "turtleneck trousers boots|blazer body trousers|blazer slipdress heels", sagittarius: "shirt jeans ankleboots crossbody|jacket daydress hat|cape maxiskirt boots",
  capricorn: "coat knitdress|vest shirt laceups|turtleneck midiskirt boots", aquarius: "jumpsuit sneakers beltbag|blazer trousers sneakers|raincoat miniskirt ankleboots", pisces: "sweater slipdress flats|cardigan blouse trousers|coat tank maxiskirt",
};
export const uniformOf = (s: Sign, colours: Ink[]): Record<Formula, Piece[]> => { const p = UNIFORM[s].split("|"); return { fast: dress(s, p[0]!, colours), full: dress(s, p[1]!, colours), out: dress(s, p[2]!, colours) }; };

/** Eight pieces for three days: three tops, two bottoms, a dress, a layer, a pair of shoes. */
const CABIN: Record<Sign, string> = {
  aries: "tshirt tank shirt:cotton:5 jeans trousers jumpsuit biker sneakers", taurus: "sweater blouse cardigan trousers midiskirt knitdress coat loafers", gemini: "shirt blouse turtleneck trousers miniskirt daydress trench sneakers", cancer: "sweater blouse tank trousers maxiskirt slipdress cardigan flats",
  leo: "shirt corset turtleneck:wool:5 trousers midiskirt jumpsuit blazer boots", virgo: "shirt turtleneck sweater trousers midiskirt shirtdress blazer loafers", libra: "blouse cardigan corset trousers midiskirt daydress blazer flats", scorpio: "turtleneck body shirt:silk:1 trousers midiskirt slipdress blazer boots",
  sagittarius: "shirt blouse sweater jeans maxiskirt daydress jacket ankleboots", capricorn: "turtleneck shirt vest trousers midiskirt knitdress blazer laceups", aquarius: "tank tshirt sweatshirt:technical:1 trousers miniskirt jumpsuit blazer sneakers", pisces: "blouse tank sweater trousers maxiskirt slipdress cardigan flats",
};
export const cabinOf = (s: Sign, colours: Ink[]) => dress(s, CABIN[s], colours);
export const MOMENTS = ["train", "walk", "dinner", "breakfast", "museum", "coffee", "theatre", "market", "lunch", "home"] as const;
/** Which of the eight pieces make each of the ten looks (0–2 tops, 3–4 bottoms, 5 dress, 6 layer); the shoes go with all of them. */
export const LOOKS10: Record<(typeof MOMENTS)[number], number[]> = { train: [6, 0, 3], walk: [1, 3], dinner: [6, 5], breakfast: [2, 3], museum: [0, 4], coffee: [2, 4], theatre: [6, 1, 4], market: [0, 3], lunch: [5], home: [1, 4] };
export const DAYS3: readonly (readonly (typeof MOMENTS)[number][])[] = [["train", "walk", "dinner"], ["breakfast", "museum", "coffee", "theatre"], ["market", "lunch", "home"]];

/** How far two signs are, from 0 (the same) to 6 (facing each other). */
export const signGap = (a: number, b: number) => { const d = Math.abs(a - b) % 12; return Math.min(d, 12 - d); };
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const far = (a: string, b: string) => { const x = rgb(a), y = rgb(b); return Math.hypot(...x.map((v, i) => v - y[i]!)); };
/** The two colours, one from each palette, that resemble each other most; and for each palette the one farthest from the other. */
export function meet<T extends { hex: string }>(a: T[], b: T[]) {
  let best: [T, T] = [a[0]!, b[0]!], d = Infinity;
  for (const x of a) for (const y of b) { const v = far(x.hex, y.hex); if (v < d) { d = v; best = [x, y]; } }
  const own = (p: T[], q: T[]) => [...p].sort((m, n) => Math.min(...q.map((z) => far(n.hex, z.hex))) - Math.min(...q.map((z) => far(m.hex, z.hex))))[0]!;
  return { shared: best, a: own(a, b), b: own(b, a) };
}

/** The dictionary of styles: which Venuses love it and five pieces to try it, «type:fabric:colour». */
export const STYLES = {
  oldmoney: ["taurus virgo capricorn libra cancer", "blazer:wool:1f2a44 sweater:cashmere:e6d8c0 trousers:wool:8a7a64 loafers:leather:5e3b26 belt:leather:5e3b26"],
  preppy: ["virgo gemini libra capricorn", "polo:cotton:f4efe4 vest:knit:1f3a63 miniskirt:wool:6d1f2c loafers:leather:4a2616 tie:silk:2e5a46"],
  minimal: ["virgo aquarius capricorn", "coat:wool:c9b79c shirt:cotton:fbfaf6 trousers:wool:17171a flats:leather:17171a tote:leather:4b4744"],
  paris: ["gemini libra virgo", "trench:cotton:c8ab7e tshirt:cotton:f7f3ea jeans:denim:34506f flats:leather:1a1a1c silkscarf:silk:b5283a"],
  romantic: ["cancer libra pisces", "blouse:chiffon:f3dfd9 maxiskirt:chiffon:c98f97 cardigan:mohair:efe3d3 flats:satin:d9a6a6 hairpiece:satin:a8485a"],
  coquette: ["libra cancer pisces", "cardigan:knit:f2c9d2 corset:satin:fbeef0 miniskirt:satin:e79fb2 heels:satin:c9546f hairpiece:satin:c9546f"],
  ballet: ["pisces cancer libra", "body:jersey:e9c7c2 cardigan:knit:cfc4c0 miniskirt:chiffon:f0e3e0 tights:elastic:f3d9d2 flats:satin:e3b3ad"],
  coastal: ["cancer taurus sagittarius pisces", "shirt:linen:fbfaf5 trousers:linen:e4d6bd sweater:cotton:9fb9cb sandals:leather:a9743c hat:straw:d9b978"],
  boho: ["sagittarius pisces taurus leo", "blouse:cotton:f0e2c8 maxiskirt:viscose:9c4f33 jacket:suede:8a5a34 boots:suede:6b4226 crossbody:suede:a9743c"],
  western: ["sagittarius aries taurus leo", "shirt:denim:5f83a6 jeans:denim:2b3f5b belt:leather:7a4a26 boots:leather:8a4b22 hat:wool:5b4632"],
  utility: ["capricorn aries virgo aquarius", "jacket:cotton:5d6345 tshirt:cotton:ddd3bf trousers:cotton:7a6a4c ankleboots:leather:3a2c22 beltbag:canvas:3f4534"],
  academia: ["virgo capricorn gemini", "blazer:tweed:6a5640 turtleneck:wool:2f2a26 midiskirt:wool:5b3a2c laceups:leather:3b2416 shoulderbag:leather:5a3520"],
  goth: ["scorpio pisces aries", "corset:satin:241019 midiskirt:velvet:3a0f24 coat:wool:121013 boots:leather:0e0d10 gloves:lace:1a1218"],
  grunge: ["scorpio aquarius aries", "shirt:flannel:8c2f2a slipdress:satin:4a4550 sweater:mohair:6e6f5a ankleboots:leather:19171a tights:synthetic:26242a"],
  sporty: ["aries gemini sagittarius aquarius", "coat:wool:b99b74 sweatshirt:cotton:d9d6cf joggers:cotton:3b3d44 sneakers:leather:f6f4ef hat:cotton:1f3a63"],
  y2k: ["aquarius gemini leo", "tank:sequin:e6b7dc miniskirt:patent:b9c6e6 puffer:technical:c4c9d3 shoulderbag:patent:e35d9b sunglasses:metal:8fb7d9"],
  glam: ["leo scorpio taurus", "evening:satin:8e1b2e furcoat:fur:efe6d8 gloves:satin:17131a heels:satin:8e1b2e clutch:metal:c9a24f"],
  avant: ["aquarius gemini scorpio", "cape:synthetic:26262c tank:technical:d7d9dd maxiskirt:metal:9ea4ad ankleboots:patent:0f0f12 jewellery:metal:c6cad1"],
} as const satisfies Record<string, readonly [string, string]>;
export type StyleKey = keyof typeof STYLES;
export const STYLE_KEYS = Object.keys(STYLES) as StyleKey[];
export const styleSigns = (k: StyleKey) => STYLES[k][0].split(" ") as Sign[];
export const stylePieces = (k: StyleKey): Piece[] => STYLES[k][1].split(" ").map((x) => { const [type, fabric, hex] = x.split(":") as [string, string, string]; return { id: type, kind: kindOf(type), type, fabric, ink: { hex: `#${hex}` } }; });

/** «Mars, how you get angry» (C18): a comfortable pair of shoes for each Mars. */
const pair = (type: string, fabric: string, ink: string): Piece => ({ id: type, kind: kindOf(type), type, fabric, ink: { hex: `#${ink}`, name: "" } });
export const MARS_SHOES: Record<Sign, Piece> = {
  aries: pair("sneakers", "leather", "b5302a"), taurus: pair("loafers", "suede", "8a5a36"), gemini: pair("sneakers", "canvas", "f2e6c4"), cancer: pair("flats", "leather", "c9b7b0"), leo: pair("boots", "leather", "a8651f"), virgo: pair("laceups", "leather", "4b3325"),
  libra: pair("heels", "leather", "d9a9a6"), scorpio: pair("ankleboots", "leather", "17151a"), sagittarius: pair("ankleboots", "suede", "9c5f34"), capricorn: pair("laceups", "leather", "241f1e"), aquarius: pair("sneakers", "technical", "2f8fb8"), pisces: pair("sandals", "leather", "8fb0ad"),
};
/** «Venus and Mars together» (C22): what is seen comes from Venus, shoes and outer layer from Mars. */
const MARS_LAYER: Record<Sign, Piece> = {
  aries: pair("biker", "leather", "7d1a1f"), taurus: pair("coat", "wool", "7a6a4a"), gemini: pair("trench", "cotton", "d2b47c"), cancer: pair("cardigan", "knit", "dfe0e4"), leo: pair("blazer", "velvet", "a3642a"), virgo: pair("blazer", "wool", "6f6a5a"),
  libra: pair("blazer", "wool", "e2c3bd"), scorpio: pair("coat", "leather", "1b1519"), sagittarius: pair("denimjacket", "denim", "4f6d92"), capricorn: pair("coat", "wool", "2c2b30"), aquarius: pair("raincoat", "technical", "79b7cf"), pisces: pair("cape", "wool", "87a7ae"),
};
export const venusMarsLook = (v: Sign, m: Sign, colours: Ink[]): Piece[] => { const top = uniformOf(v, colours).full.filter((p) => p.kind !== "outer" && p.kind !== "shoes").slice(0, 2); return [...top.map((p, i) => ({ ...p, id: `v${i}` })), { ...MARS_LAYER[m], id: "layer" }, { ...MARS_SHOES[m], id: "shoes" }]; };
