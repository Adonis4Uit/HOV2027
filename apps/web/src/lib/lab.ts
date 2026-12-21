import { ELEMENT_OF, SIGNS, type Element, type Sign } from "@hov/astro/zodiac";

/**
 * The Venus Lab: the house's styling experiments (wardrobe wheel, tension, decans, scent, palette, sound, light,
 * story, today, date night, certificate, measures, treasure hunt, trade-in, club, solar return).
 * Each one is a switch in Admin › Venus Lab (site_settings key "lab").
 */
export const LAB_KEYS = ["wheel", "tension", "decans", "scent", "palette", "sound", "light", "story", "today", "datenight", "certificate", "measures", "hunt", "tradein", "club", "birthday", "birthdayCapsule", "horoscope", "look"] as const;
export type LabKey = (typeof LAB_KEYS)[number];
export type LabSettings = Record<LabKey, boolean> & { birthdayPercent: number };
export const LAB_DEFAULT: LabSettings = { ...(Object.fromEntries(LAB_KEYS.map((k) => [k, true])) as Record<LabKey, boolean>), birthdayPercent: 10 };
export const normalizeLab = (v: unknown): LabSettings => {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  const pct = Number(o.birthdayPercent);
  return { ...(Object.fromEntries(LAB_KEYS.map((k) => [k, typeof o[k] === "boolean" ? (o[k] as boolean) : true])) as Record<LabKey, boolean>), birthdayPercent: Number.isFinite(pct) ? Math.min(50, Math.max(1, Math.round(pct))) : 10 };
};

/** Each chart point dresses one part of the wardrobe. */
export const WHEEL = [
  { key: "venus", glyph: "♀", colour: "#C6A15B", categories: ["dresses", "accessories"] },
  { key: "ascendant", glyph: "↑", colour: "#8FA6B8", categories: ["coats", "tailoring"] },
  { key: "moon", glyph: "☽", colour: "#CFC6DA", categories: ["tops", "knitwear"] },
  { key: "mars", glyph: "♂", colour: "#B4442F", categories: ["tailoring", "accessories"] },
] as const;
export type WheelKey = (typeof WHEEL)[number]["key"];

/** The three decans of a sign: the sign itself, then the next two signs of its element. */
export const decanOf = (degree: number) => (Math.min(2, Math.max(0, Math.floor(degree / 10))) as 0 | 1 | 2);
export const decanSign = (sign: Sign, decan: 0 | 1 | 2): Sign => SIGNS[(SIGNS.indexOf(sign) + 4 * decan) % 12]!;

/** How two points of a chart sit together, from the distance between their signs. */
export type Tension = "same" | "ally" | "trine" | "square" | "opposite" | "odd";
export function tensionOf(a: Sign, b: Sign): Tension {
  const d = Math.min((SIGNS.indexOf(a) - SIGNS.indexOf(b) + 12) % 12, (SIGNS.indexOf(b) - SIGNS.indexOf(a) + 12) % 12);
  return d === 0 ? "same" : d === 6 ? "opposite" : d === 3 ? "square" : d === 4 ? "trine" : d === 2 ? "ally" : "odd";
}
/** 0 (two worlds) … 100 (one voice). */
export const tensionScore: Record<Tension, number> = { same: 100, trine: 88, ally: 74, odd: 52, square: 34, opposite: 46 };

// Scent ------------------------------------------------------------------------------
export const NOTE_KEYS = ["saffron", "pepper", "leather", "rose", "iris", "sandalwood", "bergamot", "neroli", "tea", "milk", "jasmine", "musk", "amber", "orange", "honey", "fig", "vetiver", "lavender", "violet", "peony", "cashmere", "oud", "incense", "patchouli", "tobacco", "cedar", "vanilla", "moss", "aldehydes", "ozone", "sea", "lotus", "tuberose", "birch"] as const;
export type Note = (typeof NOTE_KEYS)[number];
/** Top, heart, base for each Venus sign. */
export const SCENT: Record<Sign, [Note, Note, Note]> = {
  aries: ["pepper", "saffron", "leather"],
  taurus: ["fig", "rose", "sandalwood"],
  gemini: ["bergamot", "tea", "musk"],
  cancer: ["neroli", "jasmine", "milk"],
  leo: ["orange", "tuberose", "amber"],
  virgo: ["lavender", "iris", "vetiver"],
  libra: ["peony", "violet", "cashmere"],
  scorpio: ["incense", "rose", "oud"],
  sagittarius: ["saffron", "tobacco", "cedar"],
  capricorn: ["birch", "iris", "moss"],
  aquarius: ["ozone", "aldehydes", "musk"],
  pisces: ["sea", "lotus", "vanilla"],
};
/** A fabric and the note that wears like it. */
export const FABRIC_NOTE: { fabric: string; match: RegExp; note: Note }[] = [
  { fabric: "silk", match: /silk|jedwab|seta|satin|satyn|raso|chiffon|szyfon/i, note: "iris" },
  { fabric: "velvet", match: /velvet|aksamit|velluto/i, note: "amber" },
  { fabric: "lace", match: /lace|koronk|pizzo|tulle|tiul/i, note: "aldehydes" },
  { fabric: "leather", match: /leather|skór|pelle|suede|zamsz/i, note: "birch" },
  { fabric: "wool", match: /wool|wełn|lana|tweed|flannel/i, note: "cedar" },
  { fabric: "cashmere", match: /cashmere|kaszmir|mohair|angora/i, note: "cashmere" },
  { fabric: "linen", match: /linen|len\b|lnian|lino|cotton|bawełn|cotone/i, note: "neroli" },
  { fabric: "lame", match: /lam[eé]|sequin|cekin|paillett|metal|brocade|brokat|broccato/i, note: "saffron" },
];
export const noteForFabric = (fabric: string | null | undefined) => FABRIC_NOTE.find((f) => f.match.test(fabric ?? "")) ?? null;

// Sound ------------------------------------------------------------------------------
/** A small generated atmosphere for each element: a chord, a noise colour and how fast it breathes. */
export const SOUND: Record<Element, { chord: number[]; wave: OscillatorType; noise: "low" | "band" | "high"; breathe: number; colour: string }> = {
  fire: { chord: [110, 164.81, 220, 277.18], wave: "sawtooth", noise: "band", breathe: 0.9, colour: "#B4442F" },
  earth: { chord: [65.41, 98, 130.81, 196], wave: "triangle", noise: "low", breathe: 0.25, colour: "#7C6A46" },
  air: { chord: [220, 329.63, 440, 554.37, 659.25], wave: "sine", noise: "high", breathe: 0.5, colour: "#8FA6B8" },
  water: { chord: [73.42, 110, 146.83, 174.61], wave: "sine", noise: "low", breathe: 0.14, colour: "#3F5E7A" },
};

// Measures ---------------------------------------------------------------------------
export type PieceMeasures = Partial<Record<"bust" | "waist" | "hips" | "shoulders" | "length" | "sleeve" | "inseam", number>>;
const MEASURE_WORDS: [keyof PieceMeasures, RegExp][] = [
  ["bust", /^(b|bust|biust|seno|petto|chest|klatka|torace)$/i],
  ["waist", /^(w|waist|talia|vita|pas)$/i],
  ["hips", /^(h|hips?|biodra|fianchi)$/i],
  ["shoulders", /^(s|sh|shoulders?|ramiona|spalle|barki)$/i],
  ["length", /^(l|len|length|długość|dlugosc|lunghezza)$/i],
  ["sleeve", /^(sl|sleeve|rękaw|rekaw|manica)$/i],
  ["inseam", /^(in|inseam|krok|cavallo|inside)$/i],
];
/** Reads "B 86 · W 66 · H 92 · L 120" (letters or words, any of the three languages) into centimetres. */
export function parseMeasures(text: string | null | undefined): PieceMeasures {
  const out: PieceMeasures = {};
  for (const m of (text ?? "").matchAll(/([A-Za-zÀ-ž]+)\.?\s*:?\s*(\d{2,3}(?:[.,]\d)?)/g)) {
    const hit = MEASURE_WORDS.find(([, re]) => re.test(m[1]!));
    if (hit && out[hit[0]] === undefined) out[hit[0]] = Number(m[2]!.replace(",", "."));
  }
  return out;
}
/** A garment measured flat is worn with ease: how many centimetres of room each line needs. */
export const EASE: Record<"bust" | "waist" | "hips" | "shoulders", [number, number]> = { bust: [2, 10], waist: [1, 8], hips: [2, 10], shoulders: [0, 4] };
export type FitWord = "tight" | "close" | "easy" | "loose";
export function fitWord(body: number, piece: number, key: keyof typeof EASE): FitWord {
  const room = piece - body;
  const [min, max] = EASE[key];
  return room < 0 ? "tight" : room < min ? "close" : room <= max ? "easy" : "loose";
}

// Club -------------------------------------------------------------------------------
export const CLUB_TIERS = [0, 1, 3, 6, 10] as const;
export function clubOf(signs: Sign[][]) {
  const score: Record<Element, number> = { fire: 0, earth: 0, air: 0, water: 0 };
  for (const piece of signs) {
    const els = [...new Set(piece.map((s) => ELEMENT_OF[s]))];
    for (const e of els) score[e] += 1 / els.length;
  }
  const pieces = signs.length;
  const touched = (Object.values(score) as number[]).filter((v) => v > 0).length;
  const tier = CLUB_TIERS.reduce<number>((t, min, i) => (pieces >= min ? i : t), 0);
  return { score, pieces, touched, tier, balanced: touched === 4 };
}
