import { cleanL3, type L3p } from "./l3";
/** Holiday mode (idea E26), setting «away_mode»: the days away, the day the parcels leave again, how many days before it is said and where. Dates are YYYY-MM-DD, days of Warsaw. */
export const AWAY_PLACES = ["strip", "shop", "reply", "readings"] as const;
export type AwayPlace = (typeof AWAY_PLACES)[number];
export type AwayCfg = { on: boolean; from: string; to: string; /** First day the parcels leave. */ ship: string; before: number; places: Record<AwayPlace, boolean>; words: Partial<Record<AwayPlace, L3p>> };
export const AWAY_DEFAULT: AwayCfg = { on: false, from: "", to: "", ship: "", before: 5, places: { strip: true, shop: true, reply: true, readings: true }, words: {} };
const ymd = (x: unknown) => (typeof x === "string" && /^20\d\d-\d\d-\d\d$/.test(x) ? x : "");
export const dayAfter = (d: string, n = 1) => (d ? new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10) : "");
export function normalizeAway(v: unknown): AwayCfg {
  const o = (v && typeof v === "object" ? v : {}) as Partial<AwayCfg>, from = ymd(o.from), to = ymd(o.to), good = !!from && !!to && from <= to;
  return {
    on: o.on === true && good, from, to, ship: ymd(o.ship) > to ? ymd(o.ship) : dayAfter(to), before: Math.min(30, Math.max(0, Math.round(Number(o.before ?? 5)) || 0)),
    places: Object.fromEntries(AWAY_PLACES.map((p) => [p, o.places?.[p] !== false])) as AwayCfg["places"],
    words: Object.fromEntries(AWAY_PLACES.map((p) => [p, cleanL3(o.words?.[p], 240)]).filter(([, x]) => Object.keys(x as object).length)),
  };
}
const today = (now: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
/** «now» during the days away and until the parcels leave again, «soon» in the days before, null otherwise. */
export function awayState(c: AwayCfg | undefined, now: Date): "now" | "soon" | null {
  if (!c?.on || !c.from || !c.to) return null;
  const d = today(now);
  return d >= c.from && d < c.ship ? "now" : d < c.from && d >= dayAfter(c.from, -c.before) ? "soon" : null;
}
/** A date inside a sentence. Italian and English carry the day of the week, so no article is needed; Polish takes the day and the month. */
export const awayDate = (d: string, locale: string) => (d ? new Intl.DateTimeFormat(locale, { timeZone: "UTC", day: "numeric", month: "long", ...(locale === "pl" ? {} : { weekday: "long" }) }).format(new Date(`${d}T12:00:00Z`)).replace(",", "") : "");
export const awayWords = (t: string, c: AwayCfg, locale: string) => t.replaceAll("{from}", awayDate(c.from, locale)).replaceAll("{to}", awayDate(c.to, locale)).replaceAll("{ship}", awayDate(c.ship, locale));
