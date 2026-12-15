import { eclipticLongitude, isRetrograde, moonPhase, toZodiac, type Body } from "@hov/astro";

export const SKY_BODIES: Body[] = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
export const BODY_GLYPH: Record<Body, string> = { Sun: "☉", Moon: "☽", Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄" };

/** Where the classical planets stand right now (tropical, geocentric) and the Moon's phase. */
export function skyNow(now = new Date()) {
  const planets = SKY_BODIES.map((body) => {
    const z = toZodiac(eclipticLongitude(body, now));
    return { body, sign: z.sign, degree: Math.floor(z.degree), minutes: Math.floor((z.degree % 1) * 60), retro: isRetrograde(body, now) };
  });
  const phase = moonPhase(now);
  const k = Math.round(phase.angle / 45) % 8; // 0 new … 4 full … 7 waning crescent
  return { planets, moon: { ...phase, step: k }, at: now.toISOString() };
}
