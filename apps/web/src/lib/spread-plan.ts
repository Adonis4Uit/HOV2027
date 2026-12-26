import { moonPhase } from "@hov/astro";
import type { Room } from "./spreads";
import type { Lang } from "./tarot";
import type { SpreadPlan, TarotRooms } from "./tarot-rooms";

/** E7 (26/12/2026): which spread stands in front today, from the calendar of Admin › Reading rooms. */
type T = Record<Lang, string>;
const t = (pl: string, en: string, it: string): T => ({ pl, en, it });
/** Easter Sunday (Gregorian, Meeus/Jones/Butcher). */
const easter = (y: number) => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1); };
/** Feasts of the Polish year, with the evenings around them: [from, to] as MM-DD. */
export const FEASTS: { id: string; name: T; from: string; to: string }[] = [
  { id: "newyear", name: t("W noworoczne dni", "In the days of the New Year", "Nei giorni di Capodanno"), from: "12-30", to: "01-06" },
  { id: "valentine", name: t("Na walentynki", "For Saint Valentine's Day", "Per San Valentino"), from: "02-10", to: "02-14" },
  { id: "women", name: t("Na Dzień Kobiet", "For Women's Day", "Per la Festa della Donna"), from: "03-06", to: "03-08" },
  { id: "easter", name: t("Na Wielkanoc", "At Easter", "A Pasqua"), from: "", to: "" },
  { id: "mother", name: t("Na Dzień Matki", "For Mother's Day in Poland", "Per la Festa della Mamma polacca"), from: "05-23", to: "05-26" },
  { id: "john", name: t("W Noc Kupały", "On Midsummer Night", "Nella notte di San Giovanni"), from: "06-20", to: "06-24" },
  { id: "saints", name: t("Na Wszystkich Świętych", "At All Saints", "A Ognissanti"), from: "10-30", to: "11-02" },
  { id: "andrew", name: t("Na andrzejki", "On Saint Andrew's Eve", "Nella notte di Sant'Andrea"), from: "11-27", to: "11-30" },
  { id: "christmas", name: t("W święta Bożego Narodzenia", "At Christmas", "A Natale"), from: "12-20", to: "12-26" },
];
export const SEASONS: { id: string; name: T; from: string; to: string }[] = [
  { id: "spring", name: t("Wiosną", "In spring", "In primavera"), from: "03-20", to: "06-20" }, { id: "summer", name: t("Latem", "In summer", "In estate"), from: "06-21", to: "09-21" },
  { id: "autumn", name: t("Jesienią", "In autumn", "In autunno"), from: "09-22", to: "12-20" }, { id: "winter", name: t("Zimą", "In winter", "In inverno"), from: "12-21", to: "03-19" },
];
export const MOONS: { id: "new" | "full"; name: T }[] = [{ id: "new", name: t("W dniach Nowiu", "In the days of the New Moon", "Nei giorni della Luna nuova") }, { id: "full", name: t("W dniach Pełni", "In the days of the Full Moon", "Nei giorni della Luna piena") }];
const NOW: T = t("Teraz", "Now", "Adesso");
const inside = (d: string, a: string, b: string) => (a <= b ? d >= a && d <= b : d >= a || d <= b);

/** Is this line of the calendar true on that day (in Warsaw)? The Moon counts three days before and after its moment. */
export function planOn(p: SpreadPlan, at: Date): T | null {
  const day = at.toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" }), md = day.slice(5);
  if (p.kind === "moon") { const a = moonPhase(at).angle, off = p.arg === "full" ? Math.abs(a - 180) : Math.min(a, 360 - a); return off <= 37 ? MOONS.find((m) => m.id === p.arg)!.name : null; }
  if (p.kind === "feast") {
    const f = FEASTS.find((x) => x.id === p.arg); if (!f) return null;
    if (f.id === "easter") { const e = easter(Number(day.slice(0, 4))), n = Date.parse(`${day}T00:00:00Z`); return n >= e - 3 * 86_400_000 && n <= e + 86_400_000 ? f.name : null; }
    return inside(md, f.from, f.to) ? f.name : null;
  }
  if (p.kind === "season") { const f = SEASONS.find((x) => x.id === p.arg); return f && inside(md, f.from, f.to) ? f.name : null; }
  return p.from && p.to && day >= p.from && day <= p.to ? { pl: p.name?.pl || NOW.pl, en: p.name?.en || NOW.en, it: p.name?.it || NOW.it } : null;
}
/** Own dates come first, then a feast, the Moon, the season. */
const RANK = { dates: 0, feast: 1, moon: 2, season: 3 } as const;
export function spreadToday(r: TarotRooms, room: Room, at = new Date()): { id: string; why: T } | null {
  for (const p of [...r.plan].filter((x) => x.room === room && !x.off).sort((a, b) => RANK[a.kind] - RANK[b.kind])) { const why = planOn(p, at); if (why) return { id: p.spread, why }; }
  return null;
}
/** The days of the next weeks on which a line is true, for the dashboard: up to three stretches. */
export function planNext(p: SpreadPlan, from = new Date(), days = 380): [string, string][] {
  const out: [string, string][] = []; let a = "", last = "";
  for (let i = 0; (i <= days || (a && i < days + 120)) && out.length < 3; i++) { const d = new Date(from.getTime() + i * 86_400_000), k = d.toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" }); if (planOn(p, d)) { a ||= k; last = k; } else if (a) { out.push([a, last]); a = ""; } }
  if (a && out.length < 3) out.push([a, last]);
  return out;
}
