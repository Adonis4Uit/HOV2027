import type { Element, Sign } from "@hov/astro/zodiac";
import type { StaticImageData } from "next/image";
import air from "../../public/media/passport/air.jpg";
import earth from "../../public/media/passport/earth.jpg";
import fire from "../../public/media/passport/fire.jpg";
import water from "../../public/media/passport/water.jpg";

/** Three colours per Venus sign, dark to light, for the passport palette. */
export const PALETTES: Record<Sign, readonly [string, string, string]> = {
  aries: ["#141113", "#8E1B1B", "#C9A46A"],
  taurus: ["#5C4632", "#B08A5B", "#E8DCC6"],
  gemini: ["#1F1F24", "#D8B24A", "#F2EBDD"],
  cancer: ["#6E7A86", "#C9C6C0", "#E9E2D5"],
  leo: ["#7A3E1D", "#C9A46A", "#F1E3C2"],
  virgo: ["#6F665C", "#B9AE9A", "#EDE6DA"],
  libra: ["#5E3F52", "#C4A09A", "#E7D3CC"],
  scorpio: ["#0C0B0D", "#3A1F2B", "#5E3F52"],
  sagittarius: ["#5B6B3C", "#A8794E", "#E2CDA8"],
  capricorn: ["#1E2A3A", "#3A3A3C", "#6B5B4B"],
  aquarius: ["#5D6A78", "#9DB0C3", "#E3E8EE"],
  pisces: ["#6C7FA0", "#B7A7C9", "#E3E6EE"],
};

/** Fabric textures behind the passport, one per dominant element (Higgsfield 2a079423, e765e5bb, cf827d4d, d2b2b4c8). */
export const ELEMENT_ART: Record<Element, StaticImageData> = { fire, earth, air, water };

/** 7.78 → 7°46′ */
export function formatDegree(degree: number): string {
  const d = Math.floor(degree);
  const m = Math.floor((degree - d) * 60);
  return `${d}°${String(m).padStart(2, "0")}′`;
}
