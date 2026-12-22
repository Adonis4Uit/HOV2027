/** Fabrics of the care guide and how they behave in 3D (idea 22): weight, stiffness and shine; textures painted in code. */
export const FABRICS = ["silk", "wool", "cashmere", "linen", "cotton", "velvet", "leather", "fur", "lace", "beads", "denim", "synthetic"] as const;
export type Fabric = (typeof FABRICS)[number];
export type Cloth = { colour: string; heavy: number; stiff: number; air: number; rough: number; sheen: number; metal?: number };
export const CLOTH: Record<Fabric, Cloth> = {
  silk: { colour: "#B4486B", heavy: 0.55, stiff: 0.02, air: 1, rough: 0.24, sheen: 0.5 },
  wool: { colour: "#4A4E5C", heavy: 1.1, stiff: 0.35, air: 0.35, rough: 0.98, sheen: 0.25 },
  cashmere: { colour: "#C9A27A", heavy: 0.85, stiff: 0.12, air: 0.45, rough: 0.95, sheen: 0.8 },
  linen: { colour: "#D9CCB2", heavy: 0.8, stiff: 0.4, air: 0.6, rough: 0.9, sheen: 0 },
  cotton: { colour: "#E9E6DF", heavy: 0.75, stiff: 0.25, air: 0.65, rough: 0.88, sheen: 0 },
  velvet: { colour: "#4E1230", heavy: 1.25, stiff: 0.22, air: 0.25, rough: 0.8, sheen: 1 },
  leather: { colour: "#3A2118", heavy: 1.7, stiff: 0.75, air: 0.12, rough: 0.42, sheen: 0 },
  fur: { colour: "#B99C78", heavy: 1.3, stiff: 0.3, air: 0.2, rough: 1, sheen: 1 },
  lace: { colour: "#F1E7DA", heavy: 0.4, stiff: 0.1, air: 1, rough: 0.75, sheen: 0.2 },
  beads: { colour: "#2B2340", heavy: 1.8, stiff: 0.05, air: 0.1, rough: 0.3, sheen: 0, metal: 0.55 },
  denim: { colour: "#2F4A73", heavy: 1.4, stiff: 0.65, air: 0.2, rough: 0.95, sheen: 0 },
  synthetic: { colour: "#C7C9D6", heavy: 0.6, stiff: 0.15, air: 0.8, rough: 0.2, sheen: 0, metal: 0.65 },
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
