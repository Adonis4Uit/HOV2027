import { pickFx, type CursorFx, type EnterFx, type NavFx, type PointerFx, type ScrollFx, type SkyFx, type TapFx } from "./page-fx";
import type { TabSet } from "@/components/icons/TabIcons";
import { isTexture, TEX_K, texUrl, type TextureId } from "./textures";
import { normalizeOpening, SITE_OPENING_DEFAULT, type Opening } from "./opening";
/**
 * Site skins (Admin › Theme Site, settings key "site_theme"). A skin is a full set of colour tokens for the light and
 * the dark mode; the owner can then override any token. The tokens feed every themed surface of the site
 * (`--hov-*` → Tailwind colours bg, surface, ink, muted, hairline, gold, plum, celeste).
 */
export const THEME_TOKENS = ["bg", "surface", "ink", "muted", "hairline", "gold", "plum", "celeste", "rose"] as const;
export type ThemeToken = (typeof THEME_TOKENS)[number];
export type Palette = Record<ThemeToken, string>;
export type Skin = { id: string; name: Record<"pl" | "en" | "it", string>; light: Palette; dark: Palette; /** Its photographic background and the icon set that goes with it (22/12/2026). */ tex?: TextureId; icons?: TabSet };

export const SKINS: Skin[] = [
  {
    id: "venus",
    name: { pl: "Venus (oryginał)", en: "Venus (original)", it: "Venus (originale)" },
    light: { bg: "#F4EFE6", surface: "#EBE4D8", ink: "#141113", muted: "#6F665C", hairline: "#D6CCBD", gold: "#A8834F", plum: "#5E3F52", celeste: "#9DB0C3", rose: "#C4A09A" },
    dark: { bg: "#0C0B0D", surface: "#17151A", ink: "#EDE6DA", muted: "#9A929E", hairline: "#2B2730", gold: "#C9A46A", plum: "#5E3F52", celeste: "#9DB0C3", rose: "#C4A09A" },
  },
  {
    id: "noir",
    name: { pl: "Noir i złoto", en: "Noir & gold", it: "Noir e oro" },
    light: { bg: "#F7F5F0", surface: "#ECE8DF", ink: "#0B0B0B", muted: "#5F5B55", hairline: "#D9D3C7", gold: "#B08A3E", plum: "#2A2522", celeste: "#8E9AA6", rose: "#BFA48C" },
    dark: { bg: "#060606", surface: "#121110", ink: "#F2ECE0", muted: "#958E83", hairline: "#26231F", gold: "#D9B66C", plum: "#3A3128", celeste: "#8E9AA6", rose: "#BFA48C" },
  },
  {
    id: "porcelain",
    name: { pl: "Porcelana", en: "Porcelain", it: "Porcellana" },
    light: { bg: "#F6F7F9", surface: "#E9EDF2", ink: "#121826", muted: "#5D6677", hairline: "#D3DAE4", gold: "#2F4F8F", plum: "#3D4E7A", celeste: "#7FA3D6", rose: "#C8A2B4" },
    dark: { bg: "#0A0E16", surface: "#141B27", ink: "#E8EDF5", muted: "#8F9AAE", hairline: "#243046", gold: "#9DB7E6", plum: "#3D4E7A", celeste: "#7FA3D6", rose: "#C8A2B4" },
  },
  {
    id: "emerald",
    name: { pl: "Szmaragdowy salon", en: "Emerald salon", it: "Salotto smeraldo" },
    light: { bg: "#F1F1EA", surface: "#E3E6DB", ink: "#0F1A14", muted: "#5B685F", hairline: "#CCD3C6", gold: "#9C7B3A", plum: "#1F5A42", celeste: "#7FA89A", rose: "#C2A38E" },
    dark: { bg: "#06100B", surface: "#0F1D16", ink: "#ECE7D6", muted: "#93A398", hairline: "#20342A", gold: "#D4B26A", plum: "#1F6B4A", celeste: "#7FA89A", rose: "#C2A38E" },
  },
  {
    id: "rose",
    name: { pl: "Różane atelier", en: "Rose atelier", it: "Atelier rosa" },
    light: { bg: "#F8F1EE", surface: "#F0E2DD", ink: "#2A1418", muted: "#7A6266", hairline: "#E2CCC6", gold: "#B56E5E", plum: "#8C3F4E", celeste: "#B3A3C9", rose: "#E3A999" },
    dark: { bg: "#140A0D", surface: "#21131A", ink: "#F3E6E1", muted: "#A8939A", hairline: "#3A252C", gold: "#E3A999", plum: "#8C3F4E", celeste: "#B3A3C9", rose: "#E3A999" },
  },
  {
    id: "bordeaux",
    name: { pl: "Bordo i kość słoniowa", en: "Bordeaux & ivory", it: "Bordeaux e avorio" },
    light: { bg: "#F5EFE4", surface: "#EADFCF", ink: "#1E0E12", muted: "#6E5A55", hairline: "#DCCBB6", gold: "#9A2F45", plum: "#6E2340", celeste: "#A7A1B8", rose: "#C98C8C" },
    dark: { bg: "#12070A", surface: "#1F0F14", ink: "#F2E4D8", muted: "#A48E8A", hairline: "#3A1F27", gold: "#D9A066", plum: "#7A2442", celeste: "#A7A1B8", rose: "#C98C8C" },
  },
  {
    id: "cobalt",
    name: { pl: "Kobaltowa czerń", en: "Cobalt black", it: "Nero cobalto" },
    light: { bg: "#F2F3F7", surface: "#E3E6EE", ink: "#0B1020", muted: "#596079", hairline: "#CDD2DF", gold: "#2C4BB8", plum: "#1B2A66", celeste: "#7C9BE8", rose: "#C9A3B5" },
    dark: { bg: "#05070D", surface: "#0E1322", ink: "#E8ECF6", muted: "#8C94AE", hairline: "#1E2740", gold: "#6E8FFF", plum: "#22337A", celeste: "#7C9BE8", rose: "#C9A3B5" },
  },
  {
    id: "nocturne",
    name: { pl: "Nokturn Wenus", en: "Venus nocturne", it: "Notturno di Venere" },
    light: { bg: "#F3F0F7", surface: "#E6E0EE", ink: "#17122A", muted: "#675F7A", hairline: "#D5CDE2", gold: "#9A7BC8", plum: "#4A3470", celeste: "#9FB3E0", rose: "#D7A7C0" },
    dark: { bg: "#0A0814", surface: "#151125", ink: "#EEE8F6", muted: "#9C93B0", hairline: "#2A2342", gold: "#C9B2F2", plum: "#4A3470", celeste: "#9FB3E0", rose: "#D7A7C0" },
  },
  {
    id: "terracotta",
    name: { pl: "Piasek i terakota", en: "Sand & terracotta", it: "Sabbia e terracotta" },
    light: { bg: "#F6EFE6", surface: "#EDDFCF", ink: "#24160E", muted: "#7A6656", hairline: "#E0CDB8", gold: "#B4582E", plum: "#6B3A26", celeste: "#9DB2B0", rose: "#D9A38A" },
    dark: { bg: "#120B07", surface: "#21150E", ink: "#F3E7DA", muted: "#AA968A", hairline: "#3B2A1F", gold: "#E28A5C", plum: "#7A3E28", celeste: "#9DB2B0", rose: "#D9A38A" },
  },
  {
    id: "marble", tex: "marble", icons: "onyx",
    name: { pl: "Czarny marmur", en: "Black marble", it: "Marmo nero" },
    light: { bg: "#F5F4F1", surface: "#E9E7E2", ink: "#111111", muted: "#605D58", hairline: "#D5D2CB", gold: "#A17C34", plum: "#26231F", celeste: "#9AA5AE", rose: "#C2A78F" },
    dark: { bg: "#0A0A0B", surface: "#151517", ink: "#F1EDE4", muted: "#9B968D", hairline: "#29282A", gold: "#DDBB74", plum: "#3B352C", celeste: "#9AA5AE", rose: "#C9AF97" },
  },
  {
    id: "nacre", tex: "nacre", icons: "pearl",
    name: { pl: "Masa perłowa", en: "Mother-of-pearl", it: "Madreperla" },
    light: { bg: "#F7F3F1", surface: "#ECE6E6", ink: "#221C26", muted: "#6D6472", hairline: "#DBD1D4", gold: "#A0705C", plum: "#6C5577", celeste: "#8FAFC9", rose: "#D3A7AE" },
    dark: { bg: "#100E15", surface: "#1B1822", ink: "#F1ECF2", muted: "#A49BAC", hairline: "#302A39", gold: "#E0C3A8", plum: "#6C5577", celeste: "#A5C3DA", rose: "#DDB2BA" },
  },
  {
    id: "champagne", tex: "silk", icons: "powder",
    name: { pl: "Jedwab szampański", en: "Champagne silk", it: "Seta champagne" },
    light: { bg: "#F8F1E7", surface: "#EFE3D3", ink: "#2A1D14", muted: "#746150", hairline: "#E2D2BD", gold: "#A5743E", plum: "#6A4530", celeste: "#A9B4BC", rose: "#D8AE98" },
    dark: { bg: "#130D09", surface: "#211811", ink: "#F5E9DA", muted: "#AC9985", hairline: "#3A2C20", gold: "#E3BE8C", plum: "#7A5238", celeste: "#A9B4BC", rose: "#DDB5A0" },
  },
  {
    id: "damask", tex: "damask", icons: "thread",
    name: { pl: "Rubinowy adamaszek", en: "Ruby damask", it: "Damasco rubino" },
    light: { bg: "#F8EFEE", surface: "#F0DFDE", ink: "#2B0D15", muted: "#7C5D63", hairline: "#E3C9C9", gold: "#9C6B3C", plum: "#7A1633", celeste: "#AFA6BE", rose: "#D99AA0" },
    dark: { bg: "#14060B", surface: "#230D15", ink: "#F6E6E0", muted: "#B1959A", hairline: "#421C28", gold: "#E3B877", plum: "#8E1D3F", celeste: "#B5ACC4", rose: "#E2A3A9" },
  },
  {
    id: "linen", tex: "linen", icons: "cameo",
    name: { pl: "Len i szałwia", en: "Linen & sage", it: "Lino e salvia" },
    light: { bg: "#F3F3EA", surface: "#E5E8DA", ink: "#1B2318", muted: "#5E6756", hairline: "#CFD5C2", gold: "#857338", plum: "#4C6144", celeste: "#93ADA8", rose: "#CDAE98" },
    dark: { bg: "#0C110B", surface: "#171E15", ink: "#EDEEDF", muted: "#9CA593", hairline: "#2B3527", gold: "#CFC07E", plum: "#55704B", celeste: "#9DB8B3", rose: "#D3B5A0" },
  },
];

/** Site effects (Admin › Theme Site › Effects): lists and names in lib/page-fx.ts. */
export type SiteFx = {
  nav: NavFx;
  enter: EnterFx;
  scroll: ScrollFx;
  tap: TapFx;
  cursor: CursorFx;
  pointer: PointerFx;
  sky: SkyFx;
  /** Curtain: velvet colour, the mark in the middle (text) and an optional logo image instead of it. */
  curtainColor: string;
  curtainMark: string;
  curtainLogo: string;
};
export const FX_DEFAULT: SiteFx = { nav: "orb", enter: "rise", scroll: "rise", tap: "off", cursor: "off", pointer: "default", sky: "off", curtainColor: "#5a0f22", curtainMark: "♀", curtainLogo: "" };

export type SiteTheme = { skin: string; light: Partial<Palette>; dark: Partial<Palette>; mode: "light" | "dark"; /** Background picture: "" = the skin's own, "none", or one of TEXTURES; k = strength 0–1, null = its default. */ tex: { id: TextureId | "" | "none"; k: number | null }; fx: SiteFx; /** Opening screen and installed web app (lib/opening.ts). */ opening: Opening };
export const THEME_DEFAULT: SiteTheme = { skin: "venus", light: {}, dark: {}, mode: "light", tex: { id: "", k: null }, fx: FX_DEFAULT, opening: SITE_OPENING_DEFAULT };

const HEX = /^#[0-9a-fA-F]{6}$/;
const clean = (o: unknown): Partial<Palette> =>
  Object.fromEntries(Object.entries((o ?? {}) as Record<string, unknown>).filter(([k, v]) => (THEME_TOKENS as readonly string[]).includes(k) && typeof v === "string" && HEX.test(v))) as Partial<Palette>;

export function normalizeTheme(v: unknown): SiteTheme {
  const o = (v ?? {}) as Record<string, unknown>;
  const f = (o.fx ?? {}) as Record<string, unknown>;
  const tx = (o.tex ?? {}) as Record<string, unknown>;
  const fx: SiteFx = {
    nav: pickFx("nav", f.nav, FX_DEFAULT.nav),
    enter: pickFx("enter", f.enter, FX_DEFAULT.enter),
    scroll: pickFx("scroll", f.scroll, FX_DEFAULT.scroll),
    tap: pickFx("tap", f.tap, FX_DEFAULT.tap),
    cursor: pickFx("cursor", f.cursor, FX_DEFAULT.cursor),
    pointer: pickFx("pointer", f.pointer, FX_DEFAULT.pointer),
    sky: pickFx("sky", f.sky, FX_DEFAULT.sky),
    curtainColor: typeof f.curtainColor === "string" && /^#[0-9a-f]{6}$/i.test(f.curtainColor) ? f.curtainColor : FX_DEFAULT.curtainColor,
    curtainMark: typeof f.curtainMark === "string" ? f.curtainMark.slice(0, 4) : FX_DEFAULT.curtainMark,
    curtainLogo: typeof f.curtainLogo === "string" && /^(https?:\/\/|\/)/.test(f.curtainLogo) ? f.curtainLogo : "",
  };
  return { skin: SKINS.some((s) => s.id === o.skin) ? (o.skin as string) : "venus", light: clean(o.light), dark: clean(o.dark), mode: o.mode === "dark" ? "dark" : "light", tex: { id: isTexture(tx.id) ? tx.id : tx.id === "none" ? "none" : "", k: typeof tx.k === "number" && Number.isFinite(tx.k) ? Math.max(0.05, Math.min(1, tx.k)) : null }, fx, opening: normalizeOpening(o.opening, SITE_OPENING_DEFAULT) };
}

/** The palettes actually worn: the skin, then the owner's overrides. */
export function themePalettes(t: SiteTheme): { light: Palette; dark: Palette } {
  const s = SKINS.find((x) => x.id === t.skin) ?? SKINS[0]!;
  return { light: { ...s.light, ...t.light }, dark: { ...s.dark, ...t.dark } };
}

/** The background picture actually worn and its strength in the light and the dark mode; null = none. */
export function themeTexture(t: SiteTheme): { id: TextureId; k: [number, number] } | null {
  const own = SKINS.find((x) => x.id === t.skin)?.tex;
  const id = t.tex?.id === "none" ? undefined : t.tex?.id || own;
  if (!id) return null;
  return { id, k: t.tex?.k == null ? TEX_K[id] : [t.tex.k, t.tex.k] };
}

/** CSS for the html element: beats the base tokens, while inner skins (the HOV APP) keep their own. */
export function themeCss(t: SiteTheme): string {
  const tex = themeTexture(t);
  // One still layer behind everything (sections with a colour of their own cover it); never on paper.
  const back = tex ? `@media screen{body::before{content:"";position:fixed;top:0;left:0;width:100vw;height:100vh;height:100lvh;z-index:-1;pointer-events:none;background:url(${texUrl(tex.id, "light")}) center/cover no-repeat;opacity:${tex.k[0]}}html[data-theme="dark"] body::before{background-image:url(${texUrl(tex.id, "dark")});opacity:${tex.k[1]}}}` : "";
  if (t.skin === "venus" && !Object.keys(t.light).length && !Object.keys(t.dark).length) return back;
  const p = themePalettes(t);
  const decl = (x: Palette) => THEME_TOKENS.map((k) => `--hov-${k}:${x[k]}`).join(";");
  return `html:root{${decl(p.light)}}html[data-theme="dark"]{${decl(p.dark)}}${back}`;
}

/** The skin a member chose for herself (lib/my-look.ts): it is written after the skin of the house and replaces all of it, the background picture too. */
export function memberSkinCss(id: string): string {
  if (!SKINS.some((x) => x.id === id)) return "";
  const t: SiteTheme = { ...THEME_DEFAULT, skin: id }, p = themePalettes(t);
  const decl = (x: Palette) => THEME_TOKENS.map((k) => `--hov-${k}:${x[k]}`).join(";");
  return `html:root{${decl(p.light)}}html[data-theme="dark"]{${decl(p.dark)}}${themeTexture(t) ? themeCss(t).slice(themeCss(t).indexOf("@media screen")) : "body::before{content:none!important}"}`;
}
