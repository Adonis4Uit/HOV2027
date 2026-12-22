// Features of the Venus signs (owner's request 22/12): colours, patterns, mixes, fabrics and silhouette of every sign, one source
// for the whole site. The words and pictures are in venus-traits-data.ts (server side); here are the types and the light part
// that every component can read: PALETTES (dark, middle, light) and COLOURS (all the plain colours of a sign).
// Setting `venus_traits` (Admin › Venus features): what the owner changed, on top of a base, plus the named presets.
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
export type Base = "guide" | "origin";
export type Layer<T> = { base: Base; signs: Partial<Record<Sign, T>> };
export type TraitPreset = { id: string; name: string; date: string; kind: "palette" | "fabrics" | "both"; palette?: Layer<PalettePart>; fabrics?: Layer<FabricPart> };
export type VenusTraits = { palette: Layer<PalettePart>; fabrics: Layer<FabricPart>; presets: TraitPreset[] };
export type SignTraits = PalettePart & FabricPart;

/** One sign in one language, ready to show. */
export type LocalSwatch = { hex: string; name: string; img?: string; fx?: SwatchFx; hex2?: string };
export type LocalTraits = { colours: LocalSwatch[]; mixes: number[][]; quote: string; text: string; fabrics: { name: string; kind: FabKind; hex: string; img?: string; flat?: string; extra?: FabExtra }[]; fabricText: string; silhouette: string; silText: string };

export type Tints = { core: Record<Sign, [string, string, string]>; all: Record<Sign, string[]> };

/** Dark, middle, light of every sign. Filled again from the settings: on the server by getSettings, in the browser by SiteUiProvider. */
export const PALETTES: Record<Sign, [string, string, string]> = {
  aries: ["#0B0B0C", "#C8162C", "#C49466"],
  taurus: ["#6E432B", "#425134", "#CDB89B"],
  gemini: ["#183FB8", "#E21691", "#DBDF32"],
  cancer: ["#AC9A8C", "#CD98A2", "#F4F1EA"],
  leo: ["#A51A34", "#E6C369", "#F6EEDB"],
  virgo: ["#1E2D4A", "#81835C", "#D1BC9F"],
  libra: ["#D8B0B0", "#D0C2DB", "#F8F7F2"],
  scorpio: ["#0B0A0C", "#621424", "#9A151A"],
  sagittarius: ["#3A2E6E", "#B15232", "#C1946A"],
  capricorn: ["#3D3D3D", "#464B35", "#BC9166"],
  aquarius: ["#172645", "#0C2AEF", "#F1F6F9"],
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
