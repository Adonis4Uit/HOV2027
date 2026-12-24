/** Fabrics in 3D: how each kind falls and shines, and which cloth hangs for a fabric of a Venus sign, of the care guide or of a piece. */
import type { FabExtra, FabKind } from "./venus-traits";

export const FABRICS = ["silk", "wool", "cashmere", "linen", "cotton", "velvet", "leather", "fur", "lace", "beads", "denim", "synthetic"] as const;
export type Fabric = (typeof FABRICS)[number];

/** `flat` = the fabric photographed flat (one picture for the whole cloth). `photo` = a photo of the owner, cleaned of its folds. `tint` = a flat of that kind dyed in `hex`. */
export type ClothSpec = { kind: FabKind; hex: string; flat?: string; photo?: string; tint?: boolean; extra?: FabExtra };
const flat = (k: string) => `/media/fabrics/flat/${k}.webp`;
/** A neutral flat of every kind, to be dyed (fabrics without a photo). */
const NEUTRAL: Record<FabKind, string> = { satin: "virgo-4", velvet: "gemini-4", sequin: "pisces-4", leather: "aries-1", suede: "sagittarius-1", scales: "scorpio-6", sheer: "libra-2", lace: "libra-4", knit: "libra-6", wool: "capricorn-1", crisp: "virgo-3", denim: "aries-2", cord: "taurus-5", fur: "leo-5", feather: "leo-6", brocade: "taurus-6", embroidery: "virgo-3", print: "virgo-4", metal: "aquarius-1" };

/** The cloth of a fabric of the signs: our photos have a flat twin with the same name. */
export function clothOf(f: { kind: FabKind; hex: string; img?: string; flat?: string; extra?: FabExtra }): ClothSpec {
  const own = f.img?.match(/^\/media\/fabrics\/([a-z]+(?:-soft)?-\d)\.webp$/)?.[1];
  if (f.flat) return { kind: f.kind, hex: f.hex, flat: f.flat, extra: f.extra };
  if (own) return { kind: f.kind, hex: f.hex, flat: flat(own), extra: f.extra };
  if (f.img) return { kind: f.kind, hex: f.hex, photo: f.img, extra: f.extra };
  return { kind: f.kind, hex: f.hex, flat: flat(NEUTRAL[f.kind]), tint: true, extra: f.extra };
}
export const CARE_CLOTH: Record<Fabric, ClothSpec> = {
  silk: { kind: "satin", hex: "#D9A441", flat: flat("leo-3") }, wool: { kind: "wool", hex: "#46484E", flat: flat("capricorn-1") }, cashmere: { kind: "knit", hex: "#C9A987", flat: flat("capricorn-3") },
  linen: { kind: "crisp", hex: "#D6CBB9", flat: flat("sagittarius-2") }, cotton: { kind: "crisp", hex: "#F5F6F8", flat: flat("virgo-3") }, velvet: { kind: "velvet", hex: "#7A0F2A", flat: flat("leo-1") },
  leather: { kind: "leather", hex: "#4A2A1E", flat: flat("capricorn-4") }, fur: { kind: "fur", hex: "#8A6038", flat: flat("leo-5") }, lace: { kind: "lace", hex: "#EDE4D6", flat: flat("cancer-3") },
  beads: { kind: "sequin", hex: "#D39A80", flat: flat("leo-2") }, denim: { kind: "denim", hex: "#2A4C74", flat: flat("sagittarius-4") }, synthetic: { kind: "metal", hex: "#B9BCC2", flat: flat("aquarius-1") },
};

/** Fall: weight, stiffness, how much air moves it, how narrow it hangs. Surface: roughness, relief of the weave, sheen, varnish, silk direction, metal. */
export type Drape = { heavy: number; stiff: number; air: number; full: number; rough: number; relief: number; sheen?: number; coat?: number; aniso?: number; metal?: number; env?: number };
const D = (heavy: number, stiff: number, air: number, full: number, rough: number, relief: number, x: Omit<Drape, "heavy" | "stiff" | "air" | "full" | "rough" | "relief"> = {}): Drape => ({ heavy, stiff, air, full, rough, relief, ...x });
export const DRAPE: Record<FabKind, Drape> = {
  satin: D(0.6, 0.02, 1, 0.66, 0.3, 0.04, { aniso: 0.65, metal: 0.42, env: 1.25 }), velvet: D(1.25, 0.12, 0.3, 0.7, 0.95, 0.25, { sheen: 1, env: 0.16 }), sequin: D(1.8, 0.04, 0.16, 0.78, 0.6, 0.3, { env: 0.6 }),
  leather: D(1.7, 0.5, 0.14, 0.84, 0.5, 0.8, { coat: 0.35, env: 0.5 }), suede: D(1.5, 0.45, 0.18, 0.86, 1, 0.45, { sheen: 0.7, env: 0.2 }), scales: D(1.4, 0.4, 0.2, 0.84, 0.42, 1.1, { coat: 0.4, env: 0.5 }),
  sheer: D(0.32, 0.01, 1.35, 0.64, 0.7, 0.2, { env: 0.35 }), lace: D(0.5, 0.12, 0.8, 0.82, 0.8, 1.3, { env: 0.25 }), knit: D(1, 0.1, 0.4, 0.8, 1, 0.9, { sheen: 0.55, env: 0.2 }), wool: D(1.1, 0.35, 0.34, 0.82, 0.96, 0.7, { sheen: 0.2, env: 0.22 }),
  crisp: D(0.75, 0.3, 0.6, 0.8, 0.9, 0.8, { env: 0.22 }), denim: D(1.45, 0.62, 0.2, 0.88, 0.94, 0.8, { env: 0.22 }), cord: D(1.3, 0.35, 0.24, 0.82, 0.95, 1.5, { sheen: 0.6, env: 0.22 }), fur: D(1.35, 0.3, 0.2, 0.88, 1, 0.3, { env: 0.2 }),
  feather: D(0.8, 0.2, 0.7, 0.88, 0.8, 0.2, { env: 0.4 }), brocade: D(1.35, 0.5, 0.22, 0.86, 0.52, 1.1, { metal: 0.2, sheen: 0.3, env: 0.6 }), embroidery: D(0.8, 0.22, 0.55, 0.82, 0.85, 1.4, { env: 0.3 }), print: D(0.65, 0.08, 0.9, 0.78, 0.42, 0.15, { aniso: 0.35, metal: 0.12, env: 0.7 }),
  metal: D(0.6, 0.18, 0.75, 0.76, 0.26, 1, { metal: 0.92, env: 1.4 }),
};

/** The main fabric of a piece, read from its description (English, Italian or Polish). */
const WORDS: [RegExp, Fabric][] = [
  [/fur|modacryl|pellicc|futr|shearling|kożuch/i, "fur"], [/bead|sequin|perlin|paillett|koralik|cekin/i, "beads"], [/lace|pizzo|koronk|chantilly/i, "lace"], [/velvet|velluto|aksamit|welur/i, "velvet"],
  [/leather|lambskin|suede|pelle\b|camoscio|skór|zamsz/i, "leather"], [/denim|jeans/i, "denim"], [/lam[eé]|metallic|vinyl|polyester|poliest|viscose|viscosa|wiskoz|nylon|acryl|acril|lurex/i, "synthetic"],
  [/cashmere|kaszmir/i, "cashmere"], [/linen|\blino\b|\blen\b|lnian/i, "linen"], [/wool|\blana\b|wełn|tweed|barathea|merino/i, "wool"], [/silk|\bseta\b|jedwab|satin|raso|chiffon|taffet|organza/i, "silk"], [/cotton|cotone|bawełn|poplin|piqu/i, "cotton"],
];
export function fabricOf(text: string | null | undefined): Fabric | null {
  if (!text) return null;
  // The first words name the outside of the piece; linings come after the comma.
  for (const part of text.split(/[,;·]/)) for (const [re, f] of WORDS) if (re.test(part)) return f;
  return null;
}
