// The full features of the signs (server side, and the dashboard editor): bases, checks and the merge with the settings.
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { FAB_EXTRAS, FAB_KINDS, type Base, type Fab, type FabKind, type FabricPart, type L3, type LocalTraits, type PalettePart, type SignTraits, type Swatch, type Tints, type MixPart, type ModelId, type TraitModel, type VenusTraits, MIX_PARTS, MODEL_IDS } from "./venus-traits";
import { GUIDE_FABRIC, GUIDE_PALETTE, ORIGIN_FABRIC, ORIGIN_PALETTE, SOFT_FABRIC, SOFT_PALETTE } from "./venus-traits-data";

export const PALETTE_BASE: Record<Base, Record<Sign, PalettePart>> = { guide: GUIDE_PALETTE, soft: SOFT_PALETTE, origin: ORIGIN_PALETTE };
export const FABRIC_BASE: Record<Base, Record<Sign, FabricPart>> = { guide: GUIDE_FABRIC, soft: SOFT_FABRIC, origin: ORIGIN_FABRIC };
const house = (id: "m1" | "m2"): TraitModel => ({ id, name: "", from: id === "m1" ? "guide" : "soft", palette: {}, fabrics: {} });
/** Model 2 is what the site shows until the owner chooses something else. */
export const TRAITS_DEFAULT: VenusTraits = { use: "m2", mix: {}, models: [house("m1"), house("m2")] };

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
function signsOf<T>(v: unknown, part: (x: unknown) => T | null): Partial<Record<Sign, T>> {
  const s = obj(v), out: Partial<Record<Sign, T>> = {};
  for (const k of SIGNS) { const p = s[k] ? part(s[k]) : null; if (p) out[k] = p; }
  return out;
}
export function normalizeTraits(v: unknown): VenusTraits {
  const o = obj(v), raw = (Array.isArray(o.models) ? o.models : []).map(obj);
  const models = MODEL_IDS.flatMap((id): TraitModel[] => {
    const m = raw.find((x) => x.id === id), own = id === "m1" || id === "m2";
    if (!m) return own ? [house(id)] : [];
    const from: Base = own ? house(id).from : ((["guide", "soft", "origin"] as const).find((b) => b === m.from) ?? "guide");
    return [{ id, name: str(m.name, 60), from, palette: signsOf(m.palette, palettePart), fabrics: signsOf(m.fabrics, fabricPart) }];
  });
  const known = (x: unknown): ModelId | undefined => models.find((m) => m.id === x)?.id;
  const use = known(o.use) ?? "m2", mix: VenusTraits["mix"] = {};
  for (const s of SIGNS) {
    const r = obj(obj(o.mix)[s]), out: Partial<Record<MixPart, ModelId>> = {};
    for (const p of MIX_PARTS) { const id = known(r[p]); if (id && id !== use) out[p] = id; }
    if (Object.keys(out).length) mix[s] = out;
  }
  return { use, mix, models };
}

/** The palette and the fabrics of a sign inside one model: what was edited there, or its starting point. */
export const modelPalette = (m: TraitModel, s: Sign): PalettePart => m.palette[s] ?? PALETTE_BASE[m.from][s];
export const modelFabric = (m: TraitModel, s: Sign): FabricPart => m.fabrics[s] ?? FABRIC_BASE[m.from][s];
/** The model a sign takes a part from. */
export const modelFor = (c: VenusTraits, s: Sign, p: MixPart): TraitModel => { const id = c.mix[s]?.[p] ?? c.use; return c.models.find((m) => m.id === id) ?? c.models[1] ?? house("m2"); };
export const coreHex = (p: PalettePart) => p.core.map((i) => p.colours[i]?.hex ?? p.colours[0]!.hex) as [string, string, string];

/** What the site shows for a sign, the parts already mixed. */
export const paletteOf = (c: VenusTraits, s: Sign): PalettePart => modelPalette(modelFor(c, s, "colours"), s);
export const coreOf = (c: VenusTraits, s: Sign) => coreHex(modelPalette(modelFor(c, s, "core"), s));
export const fabricOf = (c: VenusTraits, s: Sign): FabricPart => { const f = modelFabric(modelFor(c, s, "fabrics"), s), z = modelFabric(modelFor(c, s, "silhouette"), s); return { ...f, silhouette: z.silhouette, silText: z.silText }; };
export const traitsOf = (c: VenusTraits, s: Sign): SignTraits => { const f = fabricOf(c, s), p = paletteOf(c, s); return { ...f, ...p, text: p.text }; };

/** The light part for every component: three core colours and all the plain ones. */
export function tintsOf(c: VenusTraits): Tints {
  const core = {} as Tints["core"], all = {} as Tints["all"];
  for (const s of SIGNS) {
    const p = paletteOf(c, s);
    core[s] = coreOf(c, s);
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
  const l = lang(locale), p = paletteOf(c, s), f = fabricOf(c, s);
  const names = (a: Swatch[]) => a.map((x) => ({ ...x, name: say(x.name, l) })), q = modelPalette(modelFor(c, s, "mixes"), s);
  return {
    colours: names(p.colours), ...(q !== p ? { pool: names(q.colours) } : {}), mixes: q.mixes, quote: say(p.quote, l), text: say(p.text, l),
    fabrics: f.fabrics.map((x) => ({ ...x, name: say(x.name, l) })), fabricText: say(f.text, l), silhouette: say(f.silhouette, l), silText: say(f.silText, l),
  };
}
export const allLocalTraits = (c: VenusTraits, locale: string) => Object.fromEntries(SIGNS.map((s) => [s, localTraits(c, s, locale)])) as Record<Sign, LocalTraits>;

/** The short lines used all over the site («Silk · Velvet · …»): laid over the text files by i18n/request.ts. */
export function traitLines(c: VenusTraits, locale: string) {
  const l = lang(locale);
  return Object.fromEntries(SIGNS.map((s) => { const f = fabricOf(c, s); return [s, { fabrics: f.fabrics.slice(0, 4).map((x) => say(x.name, l)).join(" · "), silhouettes: say(f.silhouette, l) }]; })) as Record<Sign, { fabrics: string; silhouettes: string }>;
}
/** The house guide of a sign in plain English, given to the generators and to the photo analysis. */
export function traitBrief(c: VenusTraits, s: Sign) {
  const p = paletteOf(c, s), f = fabricOf(c, s);
  return `House of Venus guide for Venus in ${s}: colours ${p.colours.map((x) => `${say(x.name, "en") || x.hex} (${x.hex})`).join(", ")}; fabrics ${f.fabrics.map((x) => say(x.name, "en")).join(", ")}; silhouette ${say(f.silhouette, "en")}.`;
}
