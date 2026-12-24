import type { Ruler } from "./planets-rules";
/** Three colours for each of the seven planets, light: used also by lib/planets.ts. */
export const COLOURS_OF: Record<Ruler, [string, string, string]> = {
  Sun: ["#E8B547", "#F3D58A", "#B9772A"], Moon: ["#E9E6F0", "#B7BCD6", "#6E7896"], Mercury: ["#9FB7A8", "#D9D2B4", "#5E7D8C"], Venus: ["#E7A6B4", "#C6A15B", "#7A2E4A"],
  Mars: ["#B4442F", "#E07A4E", "#3B1414"], Jupiter: ["#6C4A9E", "#C6A15B", "#2E2350"], Saturn: ["#2B2B30", "#7D7A70", "#C9C2B0"],
};
