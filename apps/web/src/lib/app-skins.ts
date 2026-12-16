/** The looks of the HOV app. "venus" is the house skin; the others are switched on in Admin › HOV APP › Look. */
export const APP_SKINS = ["venus", "midnight", "emerald", "rosegold", "obsidian", "aurora"] as const;
export type AppSkin = (typeof APP_SKINS)[number];
/** Background, accent and light of each skin (for the little preview in the picker and the browser bar). */
export const SKIN_SWATCH: Record<AppSkin, { bg: string; accent: string; halo: string }> = {
  venus: { bg: "#0A0710", accent: "#C9A46A", halo: "#7A1E4E" },
  midnight: { bg: "#060A14", accent: "#A9C1E8", halo: "#27468F" },
  emerald: { bg: "#06100B", accent: "#D4B26A", halo: "#14603F" },
  rosegold: { bg: "#140A0D", accent: "#E3A999", halo: "#8C3F4E" },
  obsidian: { bg: "#070707", accent: "#D6B46E", halo: "#3A3226" },
  aurora: { bg: "#050F10", accent: "#8FE3CF", halo: "#5B3FA6" },
};
export const isSkin = (v: unknown): v is AppSkin => (APP_SKINS as readonly string[]).includes(String(v));
/** The skins a visitor may choose: the default first, then the ones switched on (always at least one). */
export function allowedSkins(on: unknown, fallback: unknown): AppSkin[] {
  const def = isSkin(fallback) ? fallback : "venus";
  const list = Array.isArray(on) ? (on as unknown[]).filter(isSkin) : [...APP_SKINS];
  return [def, ...list.filter((s) => s !== def)].filter((s, i, a) => a.indexOf(s) === i);
}
