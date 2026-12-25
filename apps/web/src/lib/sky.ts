// Sky calculations for the site (server side: pages compute once per hour and hand plain data to the client).
import { eclipticLongitude, isRetrograde, moonPhase, nextIngress, toZodiac, type Body, type Sign } from "@hov/astro";


const DAY = 86_400_000;
/** 0 new · 1 waxing crescent · 2 first quarter · 3 waxing gibbous · 4 full · 5 waning gibbous · 6 last quarter · 7 waning crescent */
export const phaseIndex = (angle: number) => Math.round(angle / 45) % 8;

export type MoonDay = { day: number; iso: string; phase: number; illum: number; sign: Sign; angle: number; peak?: "new" | "full" };
export type MoonMonth = { year: number; month: number; days: MoonDay[]; firstWeekday: number };

/** A month of moons (noon UTC each day): phase, light and the sign the Moon walks through. */
export function moonMonth(year: number, month: number): MoonMonth {
  const days: MoonDay[] = [];
  const n = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  for (let d = 1; d <= n; d++) {
    const date = new Date(Date.UTC(year, month, d, 12));
    const { angle, illumination } = moonPhase(date);
    days.push({ day: d, iso: date.toISOString().slice(0, 10), phase: phaseIndex(angle), illum: Math.round(illumination * 100), angle: Math.round(angle), sign: toZodiac(eclipticLongitude("Moon", date)).sign });
  }
  // The exact new and full moon days: the phase angle crosses 0° or 180° between this noon and the next.
  for (let i = 0; i < days.length; i++) {
    const a = days[i]!.angle;
    const b = i + 1 < days.length ? days[i + 1]!.angle : Math.round(moonPhase(new Date(Date.UTC(year, month, n + 1, 12))).angle);
    if (a > 300 && b < 60) days[i + 1 < days.length ? i + 1 : i]!.peak = "new";
    else if (a < 180 && b >= 180) days[Math.abs(180 - a) < Math.abs(b - 180) || i + 1 >= days.length ? i : i + 1]!.peak = "full";
  }
  for (const d of days) if (d.peak) d.phase = d.peak === "new" ? 0 : 4;
  // Monday-first grid.
  const firstWeekday = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  return { year, month, days, firstWeekday };
}

/** Next exact moment the Moon reaches a phase angle (0 new, 180 full), found by bisection. */
export function nextPhase(target: 0 | 90 | 180 | 270, from: Date): Date {
  const diff = (d: Date) => ((moonPhase(d).angle - target + 540) % 360) - 180;
  let a = from.getTime();
  for (let i = 0; i < 40; i++) {
    const b = a + DAY;
    if (diff(new Date(a)) < 0 && diff(new Date(b)) >= 0) {
      let lo = a, hi = b;
      while (hi - lo > 60_000) {
        const m = (lo + hi) / 2;
        if (diff(new Date(m)) < 0) lo = m; else hi = m;
      }
      return new Date(hi);
    }
    a = b;
  }
  return new Date(from.getTime() + 29.5 * DAY);
}

export type Station = { body: Body; retro: boolean; start: string | null; end: string | null; nextStart: string | null; nextEnd: string | null; sign: Sign };

/** Is a planet retrograde now, since/until when, and when is the next retrograde (scanned day by day). */
export function retrograde(body: Body, from = new Date(), horizon = 760): Station {
  const day0 = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate(), 12));
  const r = (i: number) => isRetrograde(body, new Date(day0.getTime() + i * DAY));
  const iso = (i: number) => new Date(day0.getTime() + i * DAY).toISOString().slice(0, 10);
  const now = r(0);
  let start: string | null = null, end: string | null = null, nextStart: string | null = null, nextEnd: string | null = null;
  if (now) {
    for (let i = 1; i < 140; i++) if (!r(-i)) { start = iso(-i + 1); break; }
    for (let i = 1; i < 140; i++) if (!r(i)) { end = iso(i); break; }
  }
  let i = now && end ? Math.round((Date.parse(end) - day0.getTime()) / DAY) + 1 : 1;
  for (; i < horizon; i++) if (r(i)) { nextStart = iso(i); break; }
  if (nextStart) for (let j = i + 1; j < i + 140; j++) if (!r(j)) { nextEnd = iso(j); break; }
  return { body, retro: now, start, end, nextStart, nextEnd, sign: toZodiac(eclipticLongitude(body, from)).sign };
}

/** «back» = the planet is retrograde and goes back to the sign before. The longitude of nextIngress is already just inside the new sign. */
export type Ingress = { body: Body; date: string; sign: Sign; back?: boolean };

/** The next sign changes of the visible planets, soonest first. */
export function ingresses(from = new Date(), bodies: Body[] = ["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"]): Ingress[] {
  const out: Ingress[] = [];
  for (const b of bodies) {
    const n = nextIngress(b, from, b === "Saturn" || b === "Jupiter" ? 900 : 400);
    if (n) out.push({ body: b, date: n.date.toISOString(), sign: toZodiac(n.longitude).sign, back: isRetrograde(b, n.date) });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export type VenusNow = { sign: Sign; degree: number; progress: number; next: Ingress | null; retro: boolean };
export function venusNow(from = new Date()): VenusNow {
  const z = toZodiac(eclipticLongitude("Venus", from));
  const n = nextIngress("Venus", from, 400);
  return { sign: z.sign, degree: Math.floor(z.degree), progress: z.degree / 30, next: n ? { body: "Venus", date: n.date.toISOString(), sign: toZodiac(n.longitude).sign } : null, retro: isRetrograde("Venus", from) };
}

export type SkyEvent = { kind: "new" | "full" | "quarter1" | "quarter3" | "ingress"; date: string; body?: Body; sign?: Sign };
/** What happens in the sky in the next days: moon phases and sign changes. */
export function weekAhead(from = new Date(), days = 14): SkyEvent[] {
  const until = from.getTime() + days * DAY;
  const ev: SkyEvent[] = [];
  for (const [k, a] of [["new", 0], ["quarter1", 90], ["full", 180], ["quarter3", 270]] as const) {
    const d = nextPhase(a, from);
    if (d.getTime() <= until) ev.push({ kind: k, date: d.toISOString(), sign: toZodiac(eclipticLongitude("Moon", d)).sign });
  }
  for (const i of ingresses(from, ["Sun", "Mercury", "Venus", "Mars"])) if (Date.parse(i.date) <= until) ev.push({ kind: "ingress", date: i.date, body: i.body, sign: i.sign });
  return ev.sort((a, b) => a.date.localeCompare(b.date));
}


export type SkyChange = { kind: "ingress" | "retro" | "direct" | "new" | "full"; body: "Sun" | "Mercury" | "Venus" | "Mars" | "Moon"; sign: Sign; date: string };
const WEIGHT = (c: SkyChange) => (c.body === "Venus" ? (c.kind === "ingress" ? 9 : 10) : c.kind === "retro" || c.kind === "direct" ? 7 : { full: 6, new: 6, ingress: { Mars: 5, Sun: 4, Mercury: 3 }[c.body as "Mars"] ?? 1 }[c.kind as "full"]);
/** What changed in the sky between two moments (at most the last 45 days), the most important first: one line for each planet, the latest one. */
export function skyBetween(from: Date, to = new Date()): SkyChange[] {
  const out = new Map<string, SkyChange>(), end = to.getTime(), start = Math.max(from.getTime(), end - 45 * DAY);
  const sign = (b: Body, t: number) => toZodiac(eclipticLongitude(b, new Date(t))).sign;
  /** The hour of the change, between two moments with a different answer. */
  const when = (same: (t: number) => boolean, a: number, b: number) => { while (b - a > 600_000) { const m = (a + b) / 2; if (same(m)) a = m; else b = m; } return b; };
  for (let a = start; a < end; a += DAY) {
    const b = Math.min(a + DAY, end);
    for (const body of ["Sun", "Mercury", "Venus", "Mars"] as const) {
      const s = sign(body, a), s2 = sign(body, b);
      if (s !== s2) out.set(body, { kind: "ingress", body, sign: s2, date: new Date(when((t) => sign(body, t) === s, a, b)).toISOString() });
      if (body === "Sun") continue;
      const r = isRetrograde(body, new Date(a)), r2 = isRetrograde(body, new Date(b));
      if (r !== r2) out.set(`${body}.r`, { kind: r2 ? "retro" : "direct", body, sign: s2, date: new Date(b).toISOString() });
    }
    for (const [kind, target] of [["new", 0], ["full", 180]] as const) {
      const d = (t: number) => ((moonPhase(new Date(t)).angle - target + 540) % 360) - 180;
      if (d(a) < 0 && d(b) >= 0 && d(b) - d(a) < 90) { const t = when((x) => d(x) < 0, a, b); out.set("Moon", { kind, body: "Moon", sign: sign("Moon", t), date: new Date(t).toISOString() }); }
    }
  }
  return [...out.values()].sort((x, y) => WEIGHT(y) - WEIGHT(x) || y.date.localeCompare(x.date));
}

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

/** Ecliptic longitudes of Venus, Sun and Moon, for the sphere of the app. */
export const lonsNow = (now = new Date()) => ({ venusLon: eclipticLongitude("Venus", now), sunLon: eclipticLongitude("Sun", now), moonLon: eclipticLongitude("Moon", now) });

/** The next solar return: when the Sun comes back to the degree it held at birth (exact to the minute). */
export function solarReturn(natalLon: number, from = new Date()): Date {
  const diff = (d: Date) => ((eclipticLongitude("Sun", d) - natalLon + 540) % 360) - 180;
  let a = from.getTime();
  for (let i = 0; i < 380; i++) {
    const b = a + DAY;
    if (diff(new Date(a)) < 0 && diff(new Date(b)) >= 0) {
      let lo = a, hi = b;
      while (hi - lo > 60_000) {
        const m = (lo + hi) / 2;
        if (diff(new Date(m)) < 0) lo = m; else hi = m;
      }
      return new Date(hi);
    }
    a = b;
  }
  return new Date(from.getTime() + 365 * DAY);
}

export type Visit = { here: boolean; enter: string | null; leave: string | null };
/** When Venus is next in a sign: whether she is there now, when she arrives, and when she leaves. */
export function venusVisit(sign: Sign, from = new Date()): Visit {
  const z = toZodiac(eclipticLongitude("Venus", from));
  if (z.sign === sign) {
    const n = nextIngress("Venus", from, 400);
    return { here: true, enter: null, leave: n ? n.date.toISOString() : null };
  }
  let t = from;
  for (let i = 0; i < 16; i++) {
    const n = nextIngress("Venus", t, 400);
    if (!n) break;
    if (toZodiac(n.longitude).sign === sign) {
      const out = nextIngress("Venus", new Date(n.date.getTime() + DAY), 400);
      return { here: false, enter: n.date.toISOString(), leave: out ? out.date.toISOString() : null };
    }
    t = new Date(n.date.getTime() + DAY / 4);
  }
  return { here: false, enter: null, leave: null };
}

export type RetroSpan = { from: string; to: string; signs: [Sign, Sign] };
/** Venus retrograde with its real dates: the last time (or the one going on) and the next ones. */
export function venusRetro(now = new Date(), ahead = 4): { on: boolean; last: RetroSpan | null; next: RetroSpan[] } {
  const d0 = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()), at = (i: number) => new Date(d0 + i * 86400_000), rx = (i: number) => isRetrograde("Venus", at(i));
  const sign = (i: number) => toZodiac(eclipticLongitude("Venus", at(i))).sign, spans: RetroSpan[] = [], day = (i: number) => at(i).toISOString().slice(0, 10);
  for (let i = -640; i < 365 * 9 && spans.filter((s) => s.from > day(0)).length < ahead; i += 10) {
    if (!rx(i)) continue;
    let a = i, b = i; while (rx(a - 1)) a--; while (rx(b + 1)) b++;
    spans.push({ from: day(a), to: day(b), signs: [sign(a), sign(b)] }); i = b;
  }
  const today = day(0);
  return { on: rx(0), last: spans.filter((s) => s.from <= today).at(-1) ?? null, next: spans.filter((s) => s.from > today) };
}
