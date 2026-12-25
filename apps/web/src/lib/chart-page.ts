import type { SheetLink } from "@/components/sheet/SheetLinks";
import { pageOn } from "./places";
import type { getSettings } from "./settings";
import type { StaticImageData } from "next/image";
import { arcanumFace } from "./tarot";

/** What the four pages of the birth chart share (N71): doors to the other readings, their pictures, and the pages of each part of the chart. */
type S = Awaited<ReturnType<typeof getSettings>>;
export function chartLinks(s: S, couture: boolean, app = false): SheetLink[] {
  const open = (site: string, inApp: string) => pageOn(app ? inApp : site, s.features, s.placeOff);
  const all: [SheetLink, boolean][] = couture
    ? [["sky", open("/astrology/chart", "/hovapp/chart")], ["numC", open("/numerology/couture", "/hovapp/numbers-couture") && s.sections.numerology], ["matC", open("/matrix/couture", "/hovapp/matrix-couture") && s.sections.matrix]]
    : [["skyC", open("/astrology/chart/couture", "/hovapp/chart-couture")], ["num", s.sections.numerology], ["mat", s.sections.matrix]];
  return all.filter(([, on]) => on).map(([k]) => k);
}
const src = (x?: string | StaticImageData) => (typeof x === "object" ? x.src : x);
export const chartPics = (ui: Record<string, string | undefined>, emblems: Record<string, string | StaticImageData>) => ({ sky: src(emblems.libra), skyC: src(emblems.taurus), num: ui["number.7"], numC: ui["number.6"], mat: arcanumFace(21), matC: arcanumFace(3) });

/** Pages about one part of the chart: [name of the tile in «Hub», disc, page on the site, page in HOV APP]. */
const PARTS = [["sunRising", "Sun", "/astrology/sun-rising", "/hovapp/sun-rising"], ["moonSign", "Moon", "/astrology/moon", "/hovapp/moon"], ["myMercury", "Mercury", "/astrology/mercury", "/hovapp/mercury"], ["myMars", "Mars", "/astrology/mars", "/hovapp/mars"], ["jupiter", "Jupiter", "/astrology/jupiter", "/hovapp/jupiter"], ["returns", "Saturn", "/astrology/returns", "/hovapp/returns"], ["ruler", "asc", "/astrology/ruler", "/hovapp/ruler"], ["emptyHouses", "mc", "/astrology/empty-houses", "/hovapp/empty"], ["lilith", "Pluto", "/astrology/lilith", "/hovapp/lilith"]] as const;
export const chartParts = (s: S, app = false) => PARTS.map(([k, body, site, inApp]) => ({ k, body, href: app ? inApp : site })).filter((x) => pageOn(x.href, s.features, s.placeOff));
export type ChartPart = ReturnType<typeof chartParts>[number];
