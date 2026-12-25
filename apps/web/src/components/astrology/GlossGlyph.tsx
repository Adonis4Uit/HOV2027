import { Icon, type IconName } from "@/components/icons/Icon";

/** Every word of the glossary has a drawing of ours: no letters of the phone's font, which turn into coloured emoji (N74). */
const ICONS: Record<string, IconName> = { zodiac: "aries", sign: "taurus", element: "fire", sun: "sun", moon: "moon", venus: "venus", ascendant: "ascendant", matrix: "matrix", arcanum: "tarot", chart: "chart", solarreturn: "sun" };
const C = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const D: Record<string, string> = {
  chart: `${C(12, 12, 9)}${C(12, 12, 4.5)}M12 3v4.5M12 16.500V21M3 12h4.500M16.500 12H21M5.600 5.600l3.200 3.200M15.200 15.200l3.200 3.200M18.400 5.600l-3.200 3.200M8.800 15.200l-3.200 3.200`,
  modality: "M12 4l8.500 15h-17zM12 4v15",
  house: "M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-5.500h4V20",
  wholesign: `${C(12, 12, 9)}M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9`,
  mars: `${C(10, 14, 5.5)}M14 10l6-6M15 4h5v5`,
  mercury: `${C(12, 11, 4.2)}M12 15.200V21M9 18.200h6M8 3.500a4 4 0 0 0 8 0`,
  jupiter: "M6 6.500C8 3 13 4 12 8.500 11.200 12 8 14 5.500 15.500H18M15.500 5v15",
  saturn: "M9 3.500V16M6 7h7M9 11.500c2-3 7-2.500 7 1.500 0 3-3 3.500-3 6 0 1.500 1.500 2 3 1.200",
  mc: "M4 20h16M12 20V5M8 9l4-4 4 4M7 15h10",
  nodes: `M7.500 17C2.500 11 6 4 12 4s9.500 7 4.500 13${C(6.3, 18.6, 1.9)}${C(17.7, 18.6, 1.9)}`,
  conjunction: `${C(9.5, 14.5, 4.5)}M12.700 11.300L20 4`,
  opposition: `${C(7, 17, 3)}${C(17, 7, 3)}M9.200 14.800l5.600-5.600`,
  trine: "M12 4.500l8 14H4z", square: "M5 5h14v14H5z", sextile: "M12 4v16M5 8l14 8M19 8L5 16",
  retrograde: "M7 20V4h5a4 4 0 0 1 0 8H7M12 12l6 8M18 13l-6 7",
  ingress: "M4 12h11M11 8l4 4-4 4M19 4v16", transit: "M20 12a8 8 0 1 1-2.600-5.900M20 3.500V8h-4.500",
  lunation: `${C(12, 12, 8.5)}M12 3.500c-5 4-5 13 0 17M12 3.500c2 4 2 13 0 17`,
  eclipse: `${C(9.5, 12, 6)}${C(14.5, 12, 6)}`, synastry: `${C(8.5, 12, 5.5)}${C(15.500, 12, 5.5)}M12 4v2M12 18v2`,
  decan: `${C(12, 12, 9)}M12 12V3M12 12l7.800 4.500M12 12l-7.800 4.500`,
  lifepath: "M12 12c-2-3-3.500-4.500-5.500-4.500a4.500 4.500 0 0 0 0 9c2 0 3.500-1.500 5.500-4.500s3.500-4.500 5.500-4.500a4.500 4.500 0 0 1 0 9c-2 0-3.500-1.500-5.500-4.500z",
  pythagoras: "M4 4h16v16H4zM9.300 4v16M14.700 4v16M4 9.300h16M4 14.700h16",
};
export function GlossGlyph({ k, className }: { k: string; className?: string }) {
  if (!D[k]) return <Icon name={ICONS[k] ?? "star"} className={className} />;
  return <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d={D[k]} /></svg>;
}
