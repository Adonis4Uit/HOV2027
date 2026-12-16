import { normalizeOpening, SITE_OPENING_DEFAULT, type Opening } from "./opening";
/**
 * Site skins (Admin › Theme Site, settings key "site_theme"). A skin is a full set of colour tokens for the light and
 * the dark mode; the owner can then override any token. The tokens feed every themed surface of the site
 * (`--hov-*` → Tailwind colours bg, surface, ink, muted, hairline, gold, plum, celeste).
 */
export const THEME_TOKENS = ["bg", "surface", "ink", "muted", "hairline", "gold", "plum", "celeste", "rose"] as const;
export type ThemeToken = (typeof THEME_TOKENS)[number];
export type Palette = Record<ThemeToken, string>;
export type Skin = { id: string; name: Record<"pl" | "en" | "it", string>; light: Palette; dark: Palette };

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
];

/** Site effects (Admin › Theme Site › Effects). Default = the look the site had from the start. */
export const NAV_FX = ["orb", "curtain", "stars", "none"] as const;
export const CURSOR_FX = ["off", "stars", "hearts"] as const;
/** The mouse pointer itself (desktop only). */
export const POINTER_FX = ["default", "planet", "star", "venus", "moon"] as const;
/** An animated background on the site (default off). */
export const SKY_FX = ["off", "stars", "today"] as const;
export type SiteFx = {
  nav: (typeof NAV_FX)[number];
  cursor: (typeof CURSOR_FX)[number];
  pointer: (typeof POINTER_FX)[number];
  sky: (typeof SKY_FX)[number];
  /** Curtain: velvet colour, the mark in the middle (text) and an optional logo image instead of it. */
  curtainColor: string;
  curtainMark: string;
  curtainLogo: string;
};
export const FX_DEFAULT: SiteFx = { nav: "orb", cursor: "off", pointer: "default", sky: "off", curtainColor: "#5a0f22", curtainMark: "♀", curtainLogo: "" };

export type SiteTheme = { skin: string; light: Partial<Palette>; dark: Partial<Palette>; mode: "light" | "dark"; fx: SiteFx; /** Opening screen and installed web app (lib/opening.ts). */ opening: Opening };
export const THEME_DEFAULT: SiteTheme = { skin: "venus", light: {}, dark: {}, mode: "light", fx: FX_DEFAULT, opening: SITE_OPENING_DEFAULT };

const HEX = /^#[0-9a-fA-F]{6}$/;
const clean = (o: unknown): Partial<Palette> =>
  Object.fromEntries(Object.entries((o ?? {}) as Record<string, unknown>).filter(([k, v]) => (THEME_TOKENS as readonly string[]).includes(k) && typeof v === "string" && HEX.test(v))) as Partial<Palette>;

export function normalizeTheme(v: unknown): SiteTheme {
  const o = (v ?? {}) as Record<string, unknown>;
  const f = (o.fx ?? {}) as Record<string, unknown>;
  const fx: SiteFx = {
    nav: NAV_FX.find((x) => x === f.nav) ?? FX_DEFAULT.nav,
    cursor: CURSOR_FX.find((x) => x === f.cursor) ?? FX_DEFAULT.cursor,
    pointer: POINTER_FX.find((x) => x === f.pointer) ?? FX_DEFAULT.pointer,
    sky: SKY_FX.find((x) => x === f.sky) ?? FX_DEFAULT.sky,
    curtainColor: typeof f.curtainColor === "string" && /^#[0-9a-f]{6}$/i.test(f.curtainColor) ? f.curtainColor : FX_DEFAULT.curtainColor,
    curtainMark: typeof f.curtainMark === "string" ? f.curtainMark.slice(0, 4) : FX_DEFAULT.curtainMark,
    curtainLogo: typeof f.curtainLogo === "string" && /^(https?:\/\/|\/)/.test(f.curtainLogo) ? f.curtainLogo : "",
  };
  return { skin: SKINS.some((s) => s.id === o.skin) ? (o.skin as string) : "venus", light: clean(o.light), dark: clean(o.dark), mode: o.mode === "dark" ? "dark" : "light", fx, opening: normalizeOpening(o.opening, SITE_OPENING_DEFAULT) };
}

/** The palettes actually worn: the skin, then the owner's overrides. */
export function themePalettes(t: SiteTheme): { light: Palette; dark: Palette } {
  const s = SKINS.find((x) => x.id === t.skin) ?? SKINS[0]!;
  return { light: { ...s.light, ...t.light }, dark: { ...s.dark, ...t.dark } };
}

/** CSS for the html element: beats the base tokens, while inner skins (the HOV APP) keep their own. */
export function themeCss(t: SiteTheme): string {
  if (t.skin === "venus" && !Object.keys(t.light).length && !Object.keys(t.dark).length) return "";
  const p = themePalettes(t);
  const decl = (x: Palette) => THEME_TOKENS.map((k) => `--hov-${k}:${x[k]}`).join(";");
  return `html:root{${decl(p.light)}}html[data-theme="dark"]{${decl(p.dark)}}`;
}
