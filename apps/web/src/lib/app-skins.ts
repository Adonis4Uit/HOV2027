/**
 * The colours of the HOV app ("Dress the app": members may pick one in Me › Look). "cobalt" (cobalt black) is the
 * default since session 17; the others are switched on in Admin › HOV APP › Look. The full designs of the app
 * (fonts, menu, icons…) are admin-only: app-brand.ts.
 */
export const APP_SKINS = ["cobalt", "venus", "midnight", "emerald", "rosegold", "obsidian", "aurora", "garnet", "pearl"] as const;
/** Added after the first six: switched on for everyone once, even where an older list was saved. */
export const NEW_SKINS = ["cobalt", "garnet", "pearl"] as const;
export const DEFAULT_SKIN = "cobalt" as const;
export type AppSkin = (typeof APP_SKINS)[number];
/** Background, accent and light of each skin (for the little preview in the picker and the browser bar). */
export const SKIN_SWATCH: Record<AppSkin, { bg: string; accent: string; halo: string }> = {
  venus: { bg: "#0A0710", accent: "#C9A46A", halo: "#7A1E4E" },
  midnight: { bg: "#060A14", accent: "#A9C1E8", halo: "#27468F" },
  emerald: { bg: "#06100B", accent: "#D4B26A", halo: "#14603F" },
  rosegold: { bg: "#140A0D", accent: "#E3A999", halo: "#8C3F4E" },
  obsidian: { bg: "#070707", accent: "#D6B46E", halo: "#3A3226" },
  aurora: { bg: "#050F10", accent: "#8FE3CF", halo: "#5B3FA6" },
  cobalt: { bg: "#04060C", accent: "#7EA2FF", halo: "#1D3FD1" },
  garnet: { bg: "#0D0406", accent: "#E2B46C", halo: "#8A1430" },
  pearl: { bg: "#09090B", accent: "#DCDFEA", halo: "#6E6A8E" },
};
export const isSkin = (v: unknown): v is AppSkin => (APP_SKINS as readonly string[]).includes(String(v));
/** The skins a visitor may choose: the default first, then the ones switched on (always at least one). */
export function allowedSkins(on: unknown, fallback: unknown): AppSkin[] {
  const def = isSkin(fallback) ? fallback : DEFAULT_SKIN;
  const list = Array.isArray(on) ? (on as unknown[]).filter(isSkin) : [...APP_SKINS];
  return [def, ...list.filter((s) => s !== def)].filter((s, i, a) => a.indexOf(s) === i);
}
