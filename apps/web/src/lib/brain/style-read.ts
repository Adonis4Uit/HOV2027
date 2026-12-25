import "server-only";
/**
 * The brain of House of Venus, chapter 5: the secrets of each Venus (D10–D16, 25/12/2026): scent, jewels and metals, weather, forbidden colour, after
 * fifty, wedding, one more line of make-up and hair. No AI and no cost. Texts: style-lore.json, dashboard: site_content `stylelore.<group>`
 * (Admin › Astro › Settings › Secrets of Venus). Groups: `<kind>-<sign>`, `weather-<element>`, `weather-moon`.
 */
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import type { SecretKind, SecretTexts } from "@/lib/secrets";
import type { Lang } from "@/lib/tarot";
import { lorePatchesBy } from "./lore";
import LORE from "./style-lore.json";

export const styleLore = LORE as unknown as Record<string, Record<string, Record<Lang, string>>>;
const lang = (x: string): Lang => (x === "pl" || x === "it" ? x : "en");

/** The lines of one group, with what the dashboard rewrote on top. */
const group = (g: string, l: Lang, patch: Awaited<ReturnType<typeof lorePatchesBy>>) => Object.fromEntries(Object.entries(styleLore[g] ?? {}).map(([k, v]) => [k, patch[g]?.[k]?.[l]?.trim() || v[l]]));

/** Everything one page needs: the twelve signs of its kind; for the weather the four elements and the Moon. */
export async function secretTexts(kind: SecretKind | "beauty", locale: string): Promise<SecretTexts> {
  const l = lang(locale), patch = await lorePatchesBy("stylelore");
  if (kind === "weather") return Object.fromEntries(["fire", "earth", "air", "water", "moon"].map((e) => [e, group(`weather-${e}`, l, patch)]));
  return Object.fromEntries(SIGNS.map((s) => [s, group(`${kind}-${s}`, l, patch)]));
}
/** One sign, for a single page or for a prompt of the AI. */
export async function secretOf(kind: Exclude<SecretKind, "weather"> | "beauty", sign: Sign, locale: string) { return group(`${kind}-${sign}`, lang(locale), await lorePatchesBy("stylelore")); }
