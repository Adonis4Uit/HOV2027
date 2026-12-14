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
