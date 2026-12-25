import "server-only";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { getSettings } from "./settings";
import { allLocalTraits } from "./venus-traits-server";

export type StyleSigns = Record<Sign, { quote: string; colours: { hex: string; name: string }[]; fabrics: string[] }>;
/** C31: the little that «My style on one page» needs of every sign (the sign of the member is known only in the browser). */
export async function styleSigns(locale: string): Promise<StyleSigns> {
  const all = allLocalTraits((await getSettings()).venusTraits, locale);
  return Object.fromEntries(SIGNS.map((s) => [s, { quote: all[s].quote, colours: all[s].colours.filter((c) => !c.img && !c.fx).slice(0, 6).map((c) => ({ hex: c.hex, name: c.name || c.hex })), fabrics: all[s].fabrics.slice(0, 5).map((f) => f.name) }])) as StyleSigns;
}
