import { eclipticLongitude, isRetrograde, nextIngress, toZodiac } from "@hov/astro";
import type { Sign } from "@hov/astro/zodiac";

/** Venus's days of a year: every new sign and every turn (retrograde, direct). */
export function venusYear(year: number): { day: number; at: Date; kind: "sign" | "rx" | "direct"; sign: Sign }[] {
  const t0 = Date.UTC(year, 0, 1), t1 = Date.UTC(year + 1, 0, 1), D = 86_400_000;
  const out: { day: number; at: Date; kind: "sign" | "rx" | "direct"; sign: Sign }[] = [];
  let from = new Date(t0);
  for (let i = 0; i < 24; i++) {
    const n = nextIngress("Venus", from, 200);
    if (!n || n.date.getTime() >= t1) break;
    out.push({ day: (n.date.getTime() - t0) / D, at: n.date, kind: "sign", sign: toZodiac(eclipticLongitude("Venus", new Date(n.date.getTime() + 3_600_000))).sign });
    from = new Date(n.date.getTime() + 3_600_000);
  }
  let was = isRetrograde("Venus", new Date(t0));
  for (let d = 1; d < 366; d++) {
    const at = new Date(t0 + d * D);
    if (at.getTime() >= t1) break;
    const now = isRetrograde("Venus", at);
    if (now !== was) out.push({ day: d, at, kind: now ? "rx" : "direct", sign: toZodiac(eclipticLongitude("Venus", at)).sign });
    was = now;
  }
  return out.sort((a, b) => a.day - b.day);
}
