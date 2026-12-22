// Idea 77 (approved 22/12): one member's calendar. Moon, Venus changing sign, transits to their own Venus and Sun, personal days,
// birthdays of the people in their passports, their solar return and parcels with a chosen day. Server side.
import { eclipticLongitude, toZodiac, type Body } from "@hov/astro";
import type { Sign } from "@hov/astro/zodiac";
import type { SupabaseClient } from "@supabase/supabase-js";
import { myTransits, type Aspect, type Point } from "./my-transits";
import { numerology, personalCycles, reduce } from "./numerology";
import { ingresses, moonMonth, nextPhase, solarReturn } from "./sky";

export type CalEvent = { at: string; /** Day in Warsaw time, YYYY-MM-DD. */ day: string } & (
  | { k: "new" | "full" | "venus"; sign: Sign }
  | { k: "transit"; body: Body; point: Point; aspect: Aspect }
  | { k: "birthday"; name: string; age: number; mine?: boolean }
  | { k: "return" }
  | { k: "parcel"; number: string }
);
export type CalDay = { iso: string; personal: number | null; path: boolean; phase: number; angle: number; sign: Sign };
export type Me = { birth_date?: string | null; full_name?: string | null; chart?: unknown };
const DAY = 86_400_000;
export const warsawDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(d);

export async function myEvents(db: SupabaseClient, uid: string, me: Me, from: Date, to: Date): Promise<CalEvent[]> {
  const out: CalEvent[] = [];
  const put = (at: Date, e: Record<string, unknown>) => { if (at >= from && at < to) out.push({ at: at.toISOString(), day: warsawDay(at), ...e } as CalEvent); };
  const start = new Date(from.getTime() - DAY);
  for (const [k, ang] of [["new", 0], ["full", 180]] as const) for (let d = nextPhase(ang, start), i = 0; d < to && i < 16; d = nextPhase(ang, new Date(d.getTime() + 20 * DAY)), i++) put(d, { k, sign: toZodiac(eclipticLongitude("Moon", d)).sign });
  for (let c = start, i = 0; i < 20; i++) { const x = ingresses(c, ["Venus"])[0]; if (!x || new Date(x.date) >= to) break; put(new Date(x.date), { k: "venus", sign: x.sign }); c = new Date(Date.parse(x.date) + 2 * DAY); }
  const n = (me.chart ?? null) as { sun?: { longitude?: number }; venus?: { longitude?: number } } | null;
  if (n) for (const x of myTransits({ venus: n.venus?.longitude, sun: n.sun?.longitude }, new Date(from.getTime() - 6 * DAY), Math.ceil((to.getTime() - from.getTime()) / DAY) + 7)) if (!x.now) put(new Date(x.at), { k: "transit", body: x.body, point: x.point, aspect: x.aspect });
  if (typeof n?.sun?.longitude === "number") put(solarReturn(n.sun.longitude, start), { k: "return" });
  const [{ data: people }, { data: parcels }] = await Promise.all([
    db.from("saved_charts").select("label, birth_date").eq("user_id", uid).limit(200),
    db.from("orders").select("number, deliver_on").eq("user_id", uid).not("deliver_on", "is", null).limit(50),
  ]);
  const born = [...(me.birth_date ? [{ label: me.full_name ?? "", birth_date: me.birth_date, mine: true }] : []), ...((people ?? []) as { label: string; birth_date: string | null }[]).map((p) => ({ ...p, mine: false }))];
  for (let y = from.getUTCFullYear(); y <= to.getUTCFullYear(); y++) for (const p of born) {
    if (!p.birth_date) continue;
    const [by, bm, bd] = p.birth_date.split("-").map(Number) as [number, number, number];
    if (p.mine === false && me.birth_date === p.birth_date && p.label === me.full_name) continue;
    const at = new Date(Date.UTC(y, bm - 1, bd, 11));
    if (y > by) put(at.getUTCMonth() === bm - 1 ? at : new Date(Date.UTC(y, 1, 28, 11)), { k: "birthday", name: p.label, age: y - by, mine: p.mine });
  }
  for (const o of (parcels ?? []) as { number: string | number; deliver_on: string }[]) put(new Date(`${o.deliver_on}T11:00:00Z`), { k: "parcel", number: String(o.number) });
  return out.sort((a, b) => a.at.localeCompare(b.at));
}

export function myDays(birth: string | null | undefined, year: number, month: number): { days: CalDay[]; first: number } {
  const m = moonMonth(year, month);
  const path = birth ? reduce(numerology(birth).lifePath, false) : 0;
  return { first: m.firstWeekday, days: m.days.map((d) => { const p = birth ? personalCycles(birth, new Date(year, month, d.day, 12)).day : null; return { iso: d.iso, personal: p, path: p !== null && p === path, phase: d.phase, angle: d.angle, sign: d.sign }; }) };
}

/** Title and note of an event in the visitor's language. `t` = MyCalendar, plus the shared words of the sky. */
export type Say = { t: (k: string, v?: Record<string, string | number>) => string; sign: (s: string) => string; body: (b: string) => string; tr: (k: string) => string };
export function sayEvent(e: CalEvent, s: Say): { icon: string; title: string; note: string } {
  if (e.k === "new" || e.k === "full" || e.k === "venus") return { icon: e.k === "new" ? "🌑" : e.k === "full" ? "🌕" : "♀", title: s.t(`${e.k}.title`, { sign: s.sign(e.sign) }), note: s.t(`${e.k}.note`) };
  if (e.k === "transit") return { icon: ({ 0: "☌", 60: "✶", 90: "□", 120: "△", 180: "☍" } as const)[e.aspect], title: s.t("transit.title", { planet: s.body(e.body), aspect: s.tr(`asp.${e.aspect}`), point: s.tr(`point.${e.point}`) }), note: s.tr(`mean.${e.aspect}`) };
  if (e.k === "birthday") return e.mine ? { icon: "🎂", title: s.t("mine.title"), note: s.t("mine.note", { n: e.age }) } : { icon: "🎂", title: s.t("birthday.title", { name: e.name }), note: s.t("birthday.note", { n: e.age }) };
  if (e.k === "return") return { icon: "☉", title: s.t("return.title"), note: s.t("return.note") };
  return { icon: "📦", title: s.t("parcel.title"), note: s.t("parcel.note", { n: (e as { number: string }).number }) };
}
