import { eclipticLongitude, nextIngress } from "@hov/astro";
import { SIGNS, type Sign } from "@hov/astro/zodiac";

export type Feast = { sign: Sign; from: Date; to: Date };
/** The sign the Sun is in now, with the day it began, and the eleven after it. */
export function feastYear(now = new Date()): Feast[] {
  const signOf = (d: Date) => Math.floor(eclipticLongitude("Sun", d) / 30) % 12;
  let back = new Date(now.getTime() - 864e5); while (signOf(back) === signOf(now)) back = new Date(back.getTime() - 864e5);
  const out: Feast[] = []; let from = nextIngress("Sun", back, 5)!.date;
  for (let i = 0; i < 12; i++) { const inside = new Date(from.getTime() + 864e5), to = nextIngress("Sun", inside, 40)!.date; out.push({ sign: SIGNS[signOf(inside)]!, from, to }); from = to; }
  return out;
}
