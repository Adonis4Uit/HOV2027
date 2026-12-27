import { SIGNS, type Sign } from "@hov/astro/zodiac";
import type { Ruler } from "./planets-rules";

/** G29: the classical places of the seven planets: in their own sign, in honour, far from home (the opposite signs), tired, or simply guests. */
export type Seat = "home" | "honour" | "guest" | "abroad" | "tired";
const far = (s: Sign) => SIGNS[(SIGNS.indexOf(s) + 6) % 12]!, row = (home: Sign[], honour: Sign) => ({ home, honour, abroad: home.map(far), tired: far(honour) });
export const DIGNITY: Record<Ruler, { home: Sign[]; honour: Sign; abroad: Sign[]; tired: Sign }> = {
  Sun: row(["leo"], "aries"), Moon: row(["cancer"], "taurus"), Mercury: row(["gemini", "virgo"], "virgo"), Venus: row(["taurus", "libra"], "pisces"),
  Mars: row(["aries", "scorpio"], "capricorn"), Jupiter: row(["sagittarius", "pisces"], "cancer"), Saturn: row(["capricorn", "aquarius"], "libra"),
};
export function seatOf(p: Ruler, s: Sign): Seat { const d = DIGNITY[p]; return d.home.includes(s) ? "home" : d.honour === s ? "honour" : d.abroad.includes(s) ? "abroad" : d.tired === s ? "tired" : "guest"; }
