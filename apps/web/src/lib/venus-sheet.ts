import "server-only";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import type { SheetPics } from "@/components/venus/VenusSheet";
import { getSettings } from "./settings";
import { getSiteImages, type Img } from "./site-media";
import { allLocalTraits } from "./venus-traits-server";

const url = (x: Img | undefined) => (!x ? "" : typeof x === "string" ? x : x.src);
/** Everything the style sheet needs from the server, for one sign or for all of them. */
export async function sheetData(locale: string) {
  const [s, im] = await Promise.all([getSettings(), getSiteImages()]);
  const pics = Object.fromEntries(SIGNS.map((k) => [k, { look: url(im.looks[k]), portrait: url(im.portraits[k]), still: url(im.stills[k]) }])) as SheetPics;
  return { traits: allLocalTraits(s.venusTraits, locale), pics, shop: s.shopEnabled };
}
export const oneSign = (x: string | undefined): Sign | undefined => (SIGNS as readonly string[]).includes(x ?? "") ? (x as Sign) : undefined;
