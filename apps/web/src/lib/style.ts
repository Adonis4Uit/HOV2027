import type { Element } from "@hov/astro/zodiac";
import type { StaticImageData } from "next/image";
import air from "../../public/media/passport/air.jpg";
import earth from "../../public/media/passport/earth.jpg";
import fire from "../../public/media/passport/fire.jpg";
import water from "../../public/media/passport/water.jpg";

/** The colours of every Venus sign: see venus-traits.ts (edited in Admin › Venus features). */
export { COLOURS, PALETTES } from "./venus-traits";

/** Fabric textures behind the passport, one per dominant element (Higgsfield 2a079423, e765e5bb, cf827d4d, d2b2b4c8). */
export const ELEMENT_ART: Record<Element, StaticImageData> = { fire, earth, air, water };

/** 7.78 → 7°46′ */
export function formatDegree(degree: number): string {
  const d = Math.floor(degree);
  const m = Math.floor((degree - d) * 60);
  return `${d}°${String(m).padStart(2, "0")}′`;
}
