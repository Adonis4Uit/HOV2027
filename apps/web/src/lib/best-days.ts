// The best days of the month (idea 20): for shopping, a haircut, a date, new starts and tidying / rest, from the
// Moon's sign and phase of each day (noon UTC) and the retrogrades of Mercury and Venus. Traditional lunar-calendar
// rules, for entertainment. Words in messages › BestDays.
import { isRetrograde } from "@hov/astro";
import type { Sign } from "@hov/astro/zodiac";
import { moonMonth } from "./sky";

export const ACTS = ["shop", "hair", "date", "start", "rest"] as const;
export type Act = (typeof ACTS)[number];
const RULE: Record<Act, { signs: Sign[]; phase: "waxing" | "waning" | "any" | "start" }> = {
  shop: { signs: ["taurus", "libra", "leo", "cancer"], phase: "any" },
  hair: { signs: ["leo", "taurus", "virgo", "libra"], phase: "waxing" },
  date: { signs: ["libra", "taurus", "leo", "pisces", "cancer"], phase: "any" },
  start: { signs: ["aries", "capricorn", "leo", "sagittarius"], phase: "start" },
  rest: { signs: ["virgo", "capricorn", "scorpio", "pisces"], phase: "waning" },
};
export type BestDay = { day: number; iso: string; sign: Sign; phase: number; acts: Act[]; mercuryRx: boolean; venusRx: boolean; peak?: "new" | "full" };

export function bestDays(year: number, month: number): BestDay[] {
  return moonMonth(year, month).days.map((d) => {
    const at = new Date(`${d.iso}T12:00:00Z`);
    const mercuryRx = isRetrograde("Mercury", at), venusRx = isRetrograde("Venus", at);
    const waxing = d.phase > 0 && d.phase < 4, waning = d.phase > 4;
    const acts = ACTS.filter((a) => {
      const r = RULE[a];
      if (!r.signs.includes(d.sign)) return false;
      if (r.phase === "waxing" && !waxing) return false;
      if (r.phase === "waning" && !waning) return false;
      if (r.phase === "start" && !(d.phase >= 0 && d.phase <= 2)) return false;
      if (a === "shop" && mercuryRx) return false;
      if (a === "date" && venusRx) return false;
      return true;
    });
    return { day: d.day, iso: d.iso, sign: d.sign, phase: d.phase, acts, mercuryRx, venusRx, peak: d.peak };
  });
}
