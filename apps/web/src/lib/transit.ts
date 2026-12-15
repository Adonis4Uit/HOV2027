import { eclipticLongitude, nextIngress, toZodiac } from "@hov/astro";

/** Live Venus position for the transit bar, hero wheel and drop countdown. */
export function venusNow(now = new Date()) {
  const longitude = eclipticLongitude("Venus", now);
  const pos = toZodiac(longitude);
  const next = nextIngress("Venus", now);
  return {
    longitude,
    sign: pos.sign,
    degree: Math.floor(pos.degree),
    minutes: Math.floor((pos.degree % 1) * 60),
    nextSign: next ? toZodiac(next.longitude + 0.01).sign : null,
    nextDate: next?.date.toISOString() ?? null,
  };
}

/** The next `count` Venus sign changes, for the Transit Drops calendar. */
export function upcomingIngresses(count = 3, from = new Date()) {
  const out: { sign: ReturnType<typeof toZodiac>["sign"]; date: string }[] = [];
  let cursor = from;
  for (let i = 0; i < count; i++) {
    const next = nextIngress("Venus", cursor);
    if (!next) break;
    out.push({ sign: toZodiac(next.longitude + 0.01).sign, date: next.date.toISOString() });
    cursor = new Date(next.date.getTime() + 3_600_000);
  }
  return out;
}
