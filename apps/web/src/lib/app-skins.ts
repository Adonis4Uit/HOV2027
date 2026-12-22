/**
 * The colours of the HOV app ("Dress the app": members may pick one in Me › Look). "cobalt" (cobalt black) is the
 * default since session 17; the others are switched on in Admin › HOV APP › Look. The full designs of the app
 * (fonts, menu, icons…) are admin-only: app-brand.ts.
 */
export const APP_SKINS = ["cobalt", "venus", "midnight", "emerald", "rosegold", "obsidian", "aurora", "garnet", "pearl", "graphite", "navy", "stone", "glassice", "glassrose", "glasssmoke", "silk", "marble", "nacre", "champagne", "damask", "linen"] as const;
/** Added after the first six: switched on for everyone once, even where an older list was saved. */
export const NEW_SKINS = ["cobalt", "garnet", "pearl"] as const;
/** Added in session 19 (three sober "pro" palettes and three glass ones): switched on once for lists saved before. */
export const SKINS_V3 = ["graphite", "navy", "stone", "glassice", "glassrose", "glasssmoke", "silk"] as const;
/** Added on 22/12/2026 with the matching backgrounds and icon sets: switched on once for lists saved before. */
export const SKINS_V4 = ["marble", "nacre", "champagne", "damask", "linen"] as const;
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
  graphite: { bg: "#0B0C0E", accent: "#C8CCD4", halo: "#2A2D33" },
  navy: { bg: "#0A1220", accent: "#9DB4D6", halo: "#1E3256" },
  stone: { bg: "#121110", accent: "#CDB892", halo: "#3A342B" },
  glassice: { bg: "#0B1020", accent: "#9FD4FF", halo: "#5A4FE0" },
  glassrose: { bg: "#1A0F18", accent: "#F7C3D2", halo: "#C2508A" },
  glasssmoke: { bg: "#0D0E11", accent: "#E6E8EE", halo: "#5B6070" },
  silk: { bg: "#100A12", accent: "#DDB582", halo: "#A0486F" },
  marble: { bg: "#0A0A0B", accent: "#DDBB74", halo: "#4A4238" },
  nacre: { bg: "#100E15", accent: "#E0C3A8", halo: "#6C5C8E" },
  champagne: { bg: "#130D09", accent: "#E3BE8C", halo: "#7A5238" },
  damask: { bg: "#14060B", accent: "#E3B877", halo: "#8E1D3F" },
  linen: { bg: "#0C110B", accent: "#CFC07E", halo: "#4C6B44" },
};
/**
 * The surface a palette asks for: "pro" = flat, calm cards and no glow; "glass" = frosted, see-through cards on a soft
 * gradient. Palettes not listed follow the app design (Admin › HOV APP › Design).
 */
export type AppMat = "std" | "pro" | "glass" | "couture";
export const APP_MATS = ["std", "pro", "glass", "couture"] as const;
export const SKIN_MAT: Partial<Record<AppSkin, AppMat>> = { graphite: "pro", navy: "pro", stone: "pro", glassice: "glass", glassrose: "glass", glasssmoke: "glass", silk: "couture", marble: "couture", nacre: "glass", champagne: "couture", damask: "couture", linen: "pro" };
export const isSkin = (v: unknown): v is AppSkin => (APP_SKINS as readonly string[]).includes(String(v));
/** The skins a visitor may choose: the default first, then the ones switched on (always at least one). */
export function allowedSkins(on: unknown, fallback: unknown): AppSkin[] {
  const def = isSkin(fallback) ? fallback : DEFAULT_SKIN;
  const list = Array.isArray(on) ? (on as unknown[]).filter(isSkin) : [...APP_SKINS];
  return [def, ...list.filter((s) => s !== def)].filter((s, i, a) => a.indexOf(s) === i);
}
