import { cleanL3, type L3p } from "./l3";
/** Help on WhatsApp and Messenger (C41), setting «chat_help»: the numbers, the hours of each day (Warsaw time, Monday first), a note. */
export type Hours = [string, string] | null;
export type ChatHelp = { whatsapp: string; messenger: string; hours: Hours[]; note: L3p; /** Closed on the Polish public holidays. */ holidays: boolean; /** Days away, first and last (YYYY-MM-DD). */ away: [string, string] | null };
export const CHAT_DEFAULT: ChatHelp = { whatsapp: "", messenger: "", hours: [["10:00", "18:00"], ["10:00", "18:00"], ["10:00", "18:00"], ["10:00", "18:00"], ["10:00", "18:00"], null, null], note: {}, holidays: true, away: null };
const hm = (v: unknown) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : "");
export function normalizeChatHelp(v: unknown): ChatHelp {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const hours = Array.isArray(o.hours) && o.hours.length === 7 ? o.hours.map((h): Hours => { const a = Array.isArray(h) ? hm(h[0]) : "", b = Array.isArray(h) ? hm(h[1]) : ""; return a && b && a < b ? [a, b] : null; }) : CHAT_DEFAULT.hours;
  // A whole link can be pasted: only the number, or the name of the page, is kept.
  const wa = String(o.whatsapp ?? "").replace(/\D/g, "").replace(/^00/, "").slice(0, 15), ms = String(o.messenger ?? "").trim().replace(/^https?:\/\/(www\.)?(m\.me|facebook\.com|messenger\.com\/t)\//i, "").replace(/[^\w.-].*$/, "").slice(0, 80);
  const ymd = (x: unknown) => (typeof x === "string" && /^20\d\d-\d\d-\d\d$/.test(x) ? x : ""), a = Array.isArray(o.away) ? [ymd(o.away[0]), ymd(o.away[1])] : ["", ""];
  return { whatsapp: wa.length >= 8 ? wa : "", messenger: ms, hours, note: cleanL3(o.note, 300), holidays: o.holidays !== false, away: a[0] && a[1] && a[0]! <= a[1]! ? [a[0]!, a[1]!] : null };
}
/** Easter Sunday (Gregorian), as a UTC time. */
function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 19 * l) / 433), n = Math.floor((h + l - 7 * m + 90) / 25);
  return Date.UTC(y, n - 1, (h + l - 7 * m + 33 * n + 19) % 32);
}
/** The days off in Poland (Christmas Eve included, since 2025). */
export function polishHoliday(ymd: string) {
  if (["01-01", "01-06", "05-01", "05-03", "08-15", "11-01", "11-11", "12-24", "12-25", "12-26"].includes(ymd.slice(5))) return true;
  const e = easter(Number(ymd.slice(0, 4))), d = Math.round((Date.parse(`${ymd}T00:00:00Z`) - e) / 864e5);
  return d === 0 || d === 1 || d === 49 || d === 60;
}
/** The day (0 = Monday), the date and the time in Warsaw. */
export function warsaw(now: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Warsaw", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  return { day: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(p.weekday!), date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
/** The hours of a date, holidays and days away included. */
const hoursOn = (c: ChatHelp, day: number, date: string): Hours => ((c.holidays && polishHoliday(date)) || (c.away && date >= c.away[0] && date <= c.away[1]) ? null : (c.hours[day] ?? null));
export function chatOpen(c: ChatHelp, now: Date) { const { day, date, time } = warsaw(now), h = hoursOn(c, day, date); return !!h && time >= h[0] && time < h[1]; }
/** The next opening: in how many days, which date and at what time; null when it does not open in the next two months. */
export function chatNext(c: ChatHelp, now: Date): { days: number; day: number; date: string; from: string } | null {
  const { day, date, time } = warsaw(now), t0 = Date.parse(`${date}T00:00:00Z`);
  for (let i = 0; i < 62; i++) { const d = new Date(t0 + i * 864e5).toISOString().slice(0, 10), h = hoursOn(c, (day + i) % 7, d); if (h && (i > 0 || time < h[0])) return { days: i, day: (day + i) % 7, date: d, from: h[0] }; }
  return null;
}
