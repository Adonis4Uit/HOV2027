/** «The secrets of Venus» (D10, D12–D16, 25/12/2026): pages /venus/secrets/<kind> and /hovapp/secrets/<kind>. Texts: lib/brain/style-lore.json. */
import type { Sign } from "@hov/astro/zodiac";
import type { IconName } from "@/components/icons/Icon";

export const SECRETS = ["scent", "jewels", "weather", "forbidden", "fifty", "wedding"] as const;
export type SecretKind = (typeof SECRETS)[number];
export type SecretTexts = Record<string, Record<string, string>>;
export const SECRET: Record<SecretKind, { feature: string; icon: IconName; pic: "look" | "portrait" | "still"; sign: Sign }> = {
  scent: { feature: "venusScent", icon: "water", pic: "still", sign: "taurus" },
  jewels: { feature: "venusJewels", icon: "star", pic: "portrait", sign: "leo" },
  weather: { feature: "venusWeather", icon: "sun", pic: "look", sign: "sagittarius" },
  forbidden: { feature: "forbiddenColour", icon: "eye", pic: "look", sign: "scorpio" },
  fifty: { feature: "venusFifty", icon: "moon", pic: "portrait", sign: "capricorn" },
  wedding: { feature: "venusWedding", icon: "heart", pic: "look", sign: "libra" },
};
export const secretOn = (k: SecretKind, f: Record<string, boolean | undefined>) => f[SECRET[k].feature] !== false;
export const isSecret = (x: string): x is SecretKind => (SECRETS as readonly string[]).includes(x);

/** The colour each Venus is better without, painted: one flat colour, or two for a pattern. */
export const FORBIDDEN: Record<Sign, { a: string; b?: string; how?: "check" | "candy"; ink: string }> = {
  aries: { a: "#CDB593", ink: "#2A1F14" }, taurus: { a: "#C8FF1F", ink: "#1C2600" }, gemini: { a: "#4A2E20", ink: "#F6E9DD" }, cancer: { a: "#FF7A1C", ink: "#2B1000" },
  leo: { a: "#8F8D8B", ink: "#141312" }, virgo: { a: "#DE1F86", ink: "#FFFFFF" }, libra: { a: "#8A8258", ink: "#14130A" }, scorpio: { a: "#F8C9DC", b: "#C9EFE2", how: "candy", ink: "#33131F" },
  sagittarius: { a: "#17171A", ink: "#F3F0EC" }, capricorn: { a: "#EEFF2E", ink: "#222600" }, aquarius: { a: "#E9D6C9", ink: "#33241A" }, pisces: { a: "#0E0E10", b: "#FAFAFA", how: "check", ink: "#FFFFFF" },
};

/** The six kinds of weather of D13 and how a forecast becomes one of them. */
export const SKIES = ["hot", "mild", "rain", "wind", "cold", "snow"] as const;
export type Sky = (typeof SKIES)[number];
export type WeatherNow = { sky: Sky; t: number; wind: number; moon: Sign };
export function skyOf(x: { t: number; wind: number; codes: string[] }): Sky {
  if (x.codes.some((c) => /snow|sleet/.test(c))) return "snow";
  if (x.codes.some((c) => /rain|shower|thunder/.test(c))) return "rain";
  if (x.wind >= 8) return "wind";
  return x.t >= 26 ? "hot" : x.t <= 6 ? "cold" : "mild";
}
