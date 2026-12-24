// Features of the Venus signs (owner's request 22/12): colours, patterns, mixes, fabrics and silhouette of every sign, one source
// for the whole site. The words and pictures are in venus-traits-data.ts (server side); here are the types and the light part
// that every component can read: PALETTES (dark, middle, light) and COLOURS (all the plain colours of a sign).
// Setting `venus_traits` (Admin › Venus features): the models, the one in use and what single signs take from another model.
import type { Sign } from "@hov/astro/zodiac";

export type L3 = { pl: string; en: string; it: string };
export type SwatchFx = "dots" | "dots-fine" | "sheen" | "pearl";
/** A colour or a pattern: `hex` is always there (the main colour), `img` or `fx` + `hex2` draw a pattern. */
export type Swatch = { hex: string; name: L3; img?: string; fx?: SwatchFx; hex2?: string };
export type PalettePart = { colours: Swatch[]; /** Dark, middle and light colour: backgrounds, small accents. */ core: [number, number, number]; mixes: number[][]; quote: L3; text: L3 };
export const FAB_KINDS = ["satin", "velvet", "sequin", "leather", "suede", "scales", "sheer", "lace", "knit", "wool", "crisp", "denim", "cord", "fur", "feather", "brocade", "embroidery", "print", "metal"] as const;
export type FabKind = (typeof FAB_KINDS)[number];
/** Something built in 3D on top of the cloth. */
export const FAB_EXTRAS = ["pearls", "buckle", "furleather", "mohair"] as const;
export type FabExtra = (typeof FAB_EXTRAS)[number];
/** `img` = the draped photo of the card; `flat` = the same fabric photographed flat, for the 3D cloth (ours have one already). */
export type Fab = { name: L3; kind: FabKind; hex: string; img?: string; flat?: string; extra?: FabExtra };
export type FabricPart = { fabrics: Fab[]; text: L3; silhouette: L3; silText: L3 };
/** Where a model starts from: the sheets of 22/12/2026, their softer review of 24/12/2026, the three colours of the beginning. */
export type Base = "guide" | "soft" | "origin";
/** Models of palettes and fabrics for all the signs (owner, 24/12/2026): 1 and 2 are ours and always there, 3 to 5 are free. */
export const MODEL_IDS = ["m1", "m2", "m3", "m4", "m5"] as const;
export type ModelId = (typeof MODEL_IDS)[number];
export type TraitModel = { id: ModelId; name: string; from: Base; palette: Partial<Record<Sign, PalettePart>>; fabrics: Partial<Record<Sign, FabricPart>> };
/** What a sign can take from a model of its choice. */
export const MIX_PARTS = ["colours", "core", "mixes", "fabrics", "silhouette"] as const;
export type MixPart = (typeof MIX_PARTS)[number];
export type VenusTraits = { use: ModelId; mix: Partial<Record<Sign, Partial<Record<MixPart, ModelId>>>>; models: TraitModel[] };
export type SignTraits = PalettePart & FabricPart;

/** One sign in one language, ready to show. */
export type LocalSwatch = { hex: string; name: string; img?: string; fx?: SwatchFx; hex2?: string };
export type LocalTraits = { colours: LocalSwatch[]; /** The colours the mixes point to, when they come from another model. */ pool?: LocalSwatch[]; mixes: number[][]; quote: string; text: string; fabrics: { name: string; kind: FabKind; hex: string; img?: string; flat?: string; extra?: FabExtra }[]; fabricText: string; silhouette: string; silText: string };

export type Tints = { core: Record<Sign, [string, string, string]>; all: Record<Sign, string[]> };

/** Dark, middle, light of every sign. Filled again from the settings: on the server by getSettings, in the browser by SiteUiProvider. */
export const PALETTES: Record<Sign, [string, string, string]> = {
  aries: ["#0B0B0C", "#BC2F38", "#C49466"],
  taurus: ["#6E432B", "#425134", "#CDB89B"],
  gemini: ["#2B4470", "#8FB5DA", "#F2DF96"],
  cancer: ["#AC9A8C", "#CD98A2", "#F4F1EA"],
  leo: ["#9C2F42", "#E6C369", "#F6EEDB"],
  virgo: ["#1E2D4A", "#81835C", "#D1BC9F"],
  libra: ["#D8B0B0", "#D0C2DB", "#F8F7F2"],
  scorpio: ["#0B0A0C", "#621424", "#8B2A2C"],
  sagittarius: ["#443B70", "#B15232", "#C1946A"],
  capricorn: ["#3D3D3D", "#464B35", "#BC9166"],
  aquarius: ["#172645", "#4A66C4", "#F1F6F9"],
  pisces: ["#1A3F76", "#94C6D3", "#CAC0DB"],
};
/** Every plain colour of a sign (patterns left out), for the rows of dots and for matching photos to a sign. */
export const COLOURS: Record<Sign, string[]> = Object.fromEntries(Object.entries(PALETTES).map(([s, v]) => [s, [...v]])) as Record<Sign, string[]>;

/** The palettes of the settings replace the ones above, in place: everything that reads them follows. */
export function setTints(t: Tints | undefined) {
  if (!t) return;
  for (const s of Object.keys(PALETTES) as Sign[]) {
    if (t.core[s]) PALETTES[s] = t.core[s];
    if (t.all[s]?.length) COLOURS[s] = t.all[s];
  }
}

/** CSS of a swatch: plain colour, picture of the pattern, or a pattern drawn by the browser. */
export function swatchStyle(s: { hex: string; img?: string; fx?: SwatchFx; hex2?: string }): React.CSSProperties {
  const b = s.hex2 ?? "#FFFFFF";
  if (s.img) return { backgroundColor: s.hex, backgroundImage: `url("${s.img}")`, backgroundSize: "cover", backgroundPosition: "center" };
  if (s.fx === "dots") return { backgroundColor: b, backgroundImage: `radial-gradient(circle, ${s.hex} 30%, transparent 32%), radial-gradient(circle, ${s.hex} 30%, transparent 32%)`, backgroundSize: "26px 26px", backgroundPosition: "0 0, 13px 13px" };
  if (s.fx === "dots-fine") return { backgroundColor: b, backgroundImage: `radial-gradient(circle, ${s.hex} 26%, transparent 30%), radial-gradient(circle, ${s.hex} 26%, transparent 30%)`, backgroundSize: "10px 10px", backgroundPosition: "0 0, 5px 5px" };
  if (s.fx === "sheen") return { background: `linear-gradient(125deg, ${s.hex} 10%, ${b} 46%, ${s.hex} 66%, ${b} 92%)` };
  if (s.fx === "pearl") return { background: `linear-gradient(125deg, ${s.hex} 0%, #FFF8F6 28%, ${b} 48%, ${s.hex} 68%, #F2ECFA 100%)` };
  return { background: s.hex };
}
