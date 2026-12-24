import "server-only";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import type { MyVenusData, VenusPiece } from "@/components/account/MyVenusRoom";
import { available } from "./catalog";
import { signNames } from "./i18n-helpers";
import { productImage } from "./media";
import { getSettings } from "./settings";
import { sheetData } from "./venus-sheet";
import { venusVisit } from "./sky";

/** What «My Venus» needs from the server, for one sign (account) or for the twelve (HOV APP, where the sign is known only on the phone). */
export async function myVenusData(locale: string, only?: Sign): Promise<MyVenusData> {
  const list = only ? [only] : [...SIGNS], [d, { signs, signsIn }] = await Promise.all([sheetData(locale), signNames()]);
  const shop = d.shop ? await available(locale) : [], now = new Date();
  const pieces = (s: Sign): VenusPiece[] => shop.filter((p) => p.venus.includes(s)).sort((a, b) => a.venus.indexOf(s) - b.venus.indexOf(s)).slice(0, 6).map((p) => { const im = productImage(p); return { slug: p.slug, title: p.title, image: !im ? null : typeof im === "string" ? im : im.src }; });
  return {
    signs, signsIn, shop: d.shop, night: (await getSettings()).lab.datenight !== false,
    by: Object.fromEntries(list.map((s) => [s, { traits: d.traits[s], pics: d.pics[s], pieces: pieces(s), visit: venusVisit(s, now) }])),
  };
}
