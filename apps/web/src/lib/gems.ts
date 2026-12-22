/** The stone of every Venus sign: the first of the pair written on the sign's page (messages SignRitual.<sign>.stone). */
import type { Sign } from "@hov/astro/zodiac";

export type GemCut = "round" | "step" | "cushion" | "oval" | "marquise" | "hexagon" | "pear" | "trillion" | "cabochon" | "pearl";
export type Gem = { cut: GemCut; colour: string; deep: string; metal: string; look?: "agate" | "opal" | "turquoise" };
export const GEMS: Record<Sign, Gem> = {
  aries: { cut: "round", colour: "#F2F7FF", deep: "#9FB6D8", metal: "#D9A07F" },
  taurus: { cut: "step", colour: "#1FA36B", deep: "#06402B", metal: "#D9B25F" },
  gemini: { cut: "cabochon", colour: "#D8A26A", deep: "#7A3F22", metal: "#C9C2B4", look: "agate" },
  cancer: { cut: "pearl", colour: "#F6EFE6", deep: "#CDBFB8", metal: "#D5D8DE" },
  leo: { cut: "cushion", colour: "#F6B52E", deep: "#A8570B", metal: "#D9B25F" },
  virgo: { cut: "oval", colour: "#2E55D8", deep: "#0A1B5E", metal: "#E4E6EA" },
  libra: { cut: "cabochon", colour: "#F1E9EE", deep: "#A9C7D8", metal: "#D9A07F", look: "opal" },
  scorpio: { cut: "marquise", colour: "#E88A3A", deep: "#7B2A0C", metal: "#8D8A88" },
  sagittarius: { cut: "cabochon", colour: "#2FB3AE", deep: "#0E5F66", metal: "#B98F4A", look: "turquoise" },
  capricorn: { cut: "hexagon", colour: "#B3162F", deep: "#3E0310", metal: "#A8813F" },
  aquarius: { cut: "pear", colour: "#9A55E0", deep: "#34106B", metal: "#B9C0C9" },
  pisces: { cut: "trillion", colour: "#7FD8E6", deep: "#1C6E8E", metal: "#D5D8DE" },
};
