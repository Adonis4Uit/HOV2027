// The full features of the signs (server side, and the dashboard editor): bases, checks and the merge with the settings.
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { FAB_EXTRAS, FAB_KINDS, type Base, type Fab, type FabKind, type FabricPart, type L3, type Layer, type LocalTraits, type PalettePart, type SignTraits, type Swatch, type Tints, type TraitPreset, type VenusTraits } from "./venus-traits";
import { GUIDE_FABRIC, GUIDE_PALETTE, ORIGIN_FABRIC, ORIGIN_PALETTE } from "./venus-traits-data";

export const PALETTE_BASE: Record<Base, Record<Sign, PalettePart>> = { guide: GUIDE_PALETTE, origin: ORIGIN_PALETTE };
export const FABRIC_BASE: Record<Base, Record<Sign, FabricPart>> = { guide: GUIDE_FABRIC, origin: ORIGIN_FABRIC };
export const TRAITS_DEFAULT: VenusTraits = { palette: { base: "guide", signs: {} }, fabrics: { base: "guide", signs: {} }, presets: [] };

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
const l3 = (v: unknown, n: number): L3 => { const o = obj(v); return { pl: str(o.pl, n), en: str(o.en, n), it: str(o.it, n) }; };
const hex = (v: unknown, d = "#888888") => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : d);
const pic = (v: unknown) => (typeof v === "string" && /^(\/media\/|https:\/\/)[^\s"'()\\]+$/.test(v) ? v.slice(0, 600) : undefined);

function palettePart(v: unknown): PalettePart | null {
  const o = obj(v);
  if (!Array.isArray(o.colours) || !o.colours.length) return null;
  const colours = o.colours.slice(0, 10).map((x): Swatch => {
    const c = obj(x), img = pic(c.img), fx = (["dots", "dots-fine", "sheen", "pearl"] as const).find((k) => k === c.fx);
    return { hex: hex(c.hex), name: l3(c.name, 60), ...(img ? { img } : {}), ...(fx ? { fx, hex2: hex(c.hex2, "#FFFFFF") } : {}) };
  });
  const ix = (n: unknown, d: number) => (Number.isInteger(n) && (n as number) >= 0 && (n as number) < colours.length ? (n as number) : Math.min(d, colours.length - 1));
  const core = Array.isArray(o.core) ? o.core : [];
  const mixes = (Array.isArray(o.mixes) ? o.mixes : []).slice(0, 8).map((m) => (Array.isArray(m) ? m.filter((n) => Number.isInteger(n) && n >= 0 && n < colours.length).slice(0, 4) : [])).filter((m) => m.length > 1) as number[][];
  return { colours, core: [ix(core[0], 0), ix(core[1], 1), ix(core[2], 2)], mixes, quote: l3(o.quote, 200), text: l3(o.text, 900) };
}
function fabricPart(v: unknown): FabricPart | null {
  const o = obj(v);
  if (!Array.isArray(o.fabrics) || !o.fabrics.length) return null;
  const fabrics = o.fabrics.slice(0, 10).map((x): Fab => {
    const f = obj(x), img = pic(f.img), flat = pic(f.flat), extra = FAB_EXTRAS.find((k) => k === f.extra);
    return { name: l3(f.name, 60), kind: (FAB_KINDS as readonly string[]).includes(String(f.kind)) ? (f.kind as FabKind) : "wool", hex: hex(f.hex), ...(img ? { img } : {}), ...(flat ? { flat } : {}), ...(extra ? { extra } : {}) };
  });
  return { fabrics, text: l3(o.text, 900), silhouette: l3(o.silhouette, 200), silText: l3(o.silText, 900) };
}
function layer<T>(v: unknown, part: (x: unknown) => T | null): Layer<T> {
  const o = obj(v), s = obj(o.signs), signs: Partial<Record<Sign, T>> = {};
  for (const k of SIGNS) { const p = s[k] ? part(s[k]) : null; if (p) signs[k] = p; }
  return { base: o.base === "origin" ? "origin" : "guide", signs };
}
export function normalizeTraits(v: unknown): VenusTraits {
  const o = obj(v);
  const presets = (Array.isArray(o.presets) ? o.presets : []).slice(0, 40).map((x): TraitPreset | null => {
    const p = obj(x), kind = (["palette", "fabrics", "both"] as const).find((k) => k === p.kind);
    if (!kind || !str(p.id, 40)) return null;
    return { id: str(p.id, 40), name: str(p.name, 80) || "Preset", date: str(p.date, 30), kind, ...(kind !== "fabrics" ? { palette: layer(p.palette, palettePart) } : {}), ...(kind !== "palette" ? { fabrics: layer(p.fabrics, fabricPart) } : {}) };
  }).filter((x): x is TraitPreset => !!x);
  return { palette: layer(o.palette, palettePart), fabrics: layer(o.fabrics, fabricPart), presets };
}

export const paletteOf = (c: Layer<PalettePart>, s: Sign): PalettePart => c.signs[s] ?? PALETTE_BASE[c.base][s];
export const fabricOf = (c: Layer<FabricPart>, s: Sign): FabricPart => c.signs[s] ?? FABRIC_BASE[c.base][s];
export const traitsOf = (c: VenusTraits, s: Sign): SignTraits => { const f = fabricOf(c.fabrics, s), p = paletteOf(c.palette, s); return { ...f, ...p, text: p.text }; };

/** The light part for every component: three core colours and all the plain ones. */
export function tintsOf(c: VenusTraits): Tints {
  const core = {} as Tints["core"], all = {} as Tints["all"];
  for (const s of SIGNS) {
    const p = paletteOf(c.palette, s);
    core[s] = p.core.map((i) => p.colours[i]?.hex ?? p.colours[0]!.hex) as [string, string, string];
    all[s] = [...new Set(p.colours.filter((x) => !x.img && !x.fx).map((x) => x.hex))];
    if (!all[s].length) all[s] = core[s];
  }
  return { core, all };
}

type Lang = keyof L3;
const lang = (l: string): Lang => (l === "en" || l === "it" ? l : "pl");
const say = (x: L3, l: Lang) => x[l] || x.en || x.pl || x.it;
/** One sign, one language: what the pages show. */
export function localTraits(c: VenusTraits, s: Sign, locale: string): LocalTraits {
  const l = lang(locale), p = paletteOf(c.palette, s), f = fabricOf(c.fabrics, s);
  return {
    colours: p.colours.map((x) => ({ ...x, name: say(x.name, l) })), mixes: p.mixes, quote: say(p.quote, l), text: say(p.text, l),
    fabrics: f.fabrics.map((x) => ({ ...x, name: say(x.name, l) })), fabricText: say(f.text, l), silhouette: say(f.silhouette, l), silText: say(f.silText, l),
  };
}
export const allLocalTraits = (c: VenusTraits, locale: string) => Object.fromEntries(SIGNS.map((s) => [s, localTraits(c, s, locale)])) as Record<Sign, LocalTraits>;

/** The short lines used all over the site («Silk · Velvet · …»): laid over the text files by i18n/request.ts. */
export function traitLines(c: VenusTraits, locale: string) {
  const l = lang(locale);
  return Object.fromEntries(SIGNS.map((s) => { const f = fabricOf(c.fabrics, s); return [s, { fabrics: f.fabrics.slice(0, 4).map((x) => say(x.name, l)).join(" · "), silhouettes: say(f.silhouette, l) }]; })) as Record<Sign, { fabrics: string; silhouettes: string }>;
}
/** The house guide of a sign in plain English, given to the generators and to the photo analysis. */
export function traitBrief(c: VenusTraits, s: Sign) {
  const p = paletteOf(c.palette, s), f = fabricOf(c.fabrics, s);
  return `House of Venus guide for Venus in ${s}: colours ${p.colours.map((x) => `${say(x.name, "en") || x.hex} (${x.hex})`).join(", ")}; fabrics ${f.fabrics.map((x) => say(x.name, "en")).join(", ")}; silhouette ${say(f.silhouette, "en")}.`;
}
