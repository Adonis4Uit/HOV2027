/** F23: when the three small steps of a reading fall: tomorrow, within the week, at the next New or Full Moon that is far enough. Dates are plain days of the browser. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const plus = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
export type StepWhen = { on: string; why: "today" | "tomorrow" | "week" | "new" | "full" };
export function stepDates(now: Date, moons: { new: Date; full: Date } | null): StepWhen[] {
  const far = moons ? (["new", "full"] as const).map((k) => ({ k, d: moons[k] })).filter((x) => +x.d - +now > 6 * 864e5).sort((a, b) => +a.d - +b.d)[0] : undefined;
  return [{ on: dayKey(plus(now, 1)), why: "tomorrow" }, { on: dayKey(plus(now, 5)), why: "week" }, far ? { on: dayKey(far.d), why: far.k } : { on: dayKey(plus(now, 14)), why: "week" }];
}
/** A step whose words say «today» comes first, and has the date of today. */
export const saysToday = (s: string) => /(^|[^\p{L}])(oggi|stasera|stanotte|today|tonight|this evening|dziś|dzisiaj|dzisiejsz\p{L}*)(?!\p{L})/iu.test(s);
export const orderSteps = (steps: string[]) => { const i = steps.findIndex(saysToday); return i > 0 ? [steps[i]!, ...steps.filter((_, k) => k !== i)] : steps; };
/** Nine in the morning; for a step of today, once nine has gone, two hours from now (never after 22). */
export const stepTime = (on: string, now: Date) => (on !== dayKey(now) || now.getHours() < 8 ? "09:00" : `${String(Math.min(22, now.getHours() + 2)).padStart(2, "0")}:00`);
/** A calendar file: one whole-day event with an alarm at nine for each step. */
export function stepsIcs(steps: { text: string; on: string }[], title: string, url: string) {
  const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n"), next = (d: string) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10).replace(/-/g, ""); }, stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
  const fold = (s: string) => { const out: string[] = []; let line = ""; for (const ch of s) { if (new TextEncoder().encode(line + ch).length > 72) { out.push(line); line = " "; } line += ch; } out.push(line); return out.join("\r\n"); };
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//House of Venus//Steps//EN", "CALSCALE:GREGORIAN", ...steps.flatMap((s, i) => ["BEGIN:VEVENT", `UID:hov-step-${stamp}-${i}@houseofvenus.pl`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${s.on.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${next(s.on)}`, `SUMMARY:${esc(s.text)}`, `DESCRIPTION:${esc(title)}`, `URL:${url}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(s.text)}`, "TRIGGER:PT9H", "END:VALARM", "END:VEVENT"]), "END:VCALENDAR"].map(fold).join("\r\n");
}
