import { ELEMENT_OF, SIGNS, type Element, type Sign } from "@hov/astro/zodiac";

/** Two birth charts laid over each other: every planet of one against every planet of the other (browser side, nothing stored). */
export const POINTS = ["sun", "moon", "mercury", "venus", "mars", "ascendant"] as const;
export type SynPoint = (typeof POINTS)[number];
export type SynChart = Partial<Record<SynPoint, { sign: Sign; degree: number; longitude: number } | null>> & { timeKnown?: boolean; moonUncertain?: boolean };
export type Tone = "blend" | "flow" | "chance" | "friction" | "mirror";
export const AREAS = ["heart", "attraction", "talk", "everyday", "style"] as const;
export type Area = (typeof AREAS)[number];
export type Kind = "couple" | "friends" | "family" | "work";
export const KINDS: Kind[] = ["couple", "friends", "family", "work"];

const ASPECT: { tone: Tone; angle: number; orb: number; pts: number }[] = [
  { tone: "blend", angle: 0, orb: 8, pts: 18 },
  { tone: "chance", angle: 60, orb: 5, pts: 11 },
  { tone: "friction", angle: 90, orb: 6, pts: -10 },
  { tone: "flow", angle: 120, orb: 7, pts: 16 },
  { tone: "mirror", angle: 180, orb: 7, pts: 4 },
];
/** The pair of points as one key, always in the order of POINTS («venus-mars»). */
export const pairKey = (a: SynPoint, b: SynPoint) => (POINTS.indexOf(a) <= POINTS.indexOf(b) ? `${a}-${b}` : `${b}-${a}`);
const AREA_OF: Record<string, Area> = {
  "sun-moon": "heart", "sun-venus": "heart", "moon-venus": "heart",
  "venus-mars": "attraction", "mars-mars": "attraction", "sun-mars": "attraction", "moon-mars": "attraction", "mars-ascendant": "attraction",
  "sun-mercury": "talk", "moon-mercury": "talk", "mercury-mercury": "talk", "mercury-venus": "talk", "mercury-mars": "talk", "mercury-ascendant": "talk",
  "sun-sun": "everyday", "moon-moon": "everyday", "sun-ascendant": "everyday", "moon-ascendant": "everyday",
  "venus-venus": "style", "venus-ascendant": "style", "ascendant-ascendant": "style",
};
/** What each area compares when no exact aspect speaks: the elements of these points. */
const BASE: Record<Area, [SynPoint, SynPoint][]> = {
  heart: [["sun", "moon"], ["moon", "sun"], ["venus", "moon"], ["moon", "venus"]],
  attraction: [["venus", "mars"], ["mars", "venus"]],
  talk: [["mercury", "mercury"], ["mercury", "sun"], ["sun", "mercury"]],
  everyday: [["sun", "sun"], ["moon", "moon"]],
  style: [["venus", "venus"], ["venus", "ascendant"], ["ascendant", "venus"]],
};
const FRIENDS: Record<Element, Element> = { fire: "air", air: "fire", earth: "water", water: "earth" };
const meet = (a: Sign, b: Sign) => {
  const d = Math.abs(((SIGNS.indexOf(a) - SIGNS.indexOf(b) + 18) % 12) - 6), ea = ELEMENT_OF[a], eb = ELEMENT_OF[b];
  return a === b ? 86 : ea === eb ? 90 : FRIENDS[ea] === eb ? (d === 6 ? 78 : 84) : d === 3 ? 60 : 69;
};

export type Contact = { a: SynPoint; b: SynPoint; key: string; tone: Tone; orb: number; area: Area; weight: number };
export type Reading = { score: number; areas: Partial<Record<Area, number>>; contacts: Contact[] };

/** Which areas count for this kind of bond. */
export const areasOf = (k: Kind): Area[] => (k === "couple" ? ["heart", "attraction", "talk", "everyday", "style"] : k === "work" ? ["talk", "everyday", "style"] : ["heart", "talk", "everyday", "style"]);
const WEIGHT: Record<Kind, Partial<Record<Area, number>>> = { couple: { heart: 3, attraction: 2, talk: 2, everyday: 2, style: 1 }, friends: { heart: 2, talk: 2, everyday: 2, style: 2 }, family: { heart: 3, talk: 2, everyday: 3, style: 1 }, work: { talk: 3, everyday: 2, style: 1 } };

export function compare(A: SynChart, B: SynChart, kind: Kind): Reading {
  const areas = areasOf(kind);
  const contacts: Contact[] = [];
  for (const a of POINTS) for (const b of POINTS) {
    const x = A[a], y = B[b];
    if (!x || !y) continue;
    const key = pairKey(a, b), area = AREA_OF[key]!;
    if (!areas.includes(area)) continue;
    const d = Math.abs((((x.longitude - y.longitude) % 360) + 540) % 360 - 180);
    for (const s of ASPECT) {
      const orb = Math.abs(d - s.angle);
      // Without a birth time the Moon can be up to seven degrees off: only close contacts are kept.
      const max = (a === "moon" && A.timeKnown === false) || (b === "moon" && B.timeKnown === false) ? s.orb / 2 : s.orb;
      if (orb <= max) contacts.push({ a, b, key, tone: s.tone, orb: Math.round(orb * 10) / 10, area, weight: s.pts * (1 - orb / (s.orb * 1.4)) });
    }
  }
  const out: Partial<Record<Area, number>> = {};
  let sum = 0, tot = 0;
  for (const ar of areas) {
    const base = BASE[ar].flatMap(([p, q]) => (A[p] && B[q] ? [meet(A[p]!.sign, B[q]!.sign)] : []));
    const b = base.length ? base.reduce((x, y) => x + y, 0) / base.length : 72;
    const bonus = contacts.filter((c) => c.area === ar).reduce((x, c) => x + c.weight, 0);
    const v = Math.round(Math.max(38, Math.min(98, b + bonus * 0.7)));
    out[ar] = v;
    const w = WEIGHT[kind][ar] ?? 1;
    sum += v * w; tot += w;
  }
  return { score: Math.round(sum / tot), areas: out, contacts: contacts.sort((x, y) => Math.abs(y.weight) - Math.abs(x.weight)) };
}

/** Under 18 on a given day: these charts are never read as a couple. */
export function isMinor(date: string, now = new Date()) {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y + 18, m - 1, d)).getTime() > now.getTime();
}

/** How many Suns, Moons and Venuses of the group fall in each element. */
export function groupElements(charts: SynChart[]): Record<Element, number> {
  const e: Record<Element, number> = { fire: 0, earth: 0, air: 0, water: 0 };
  for (const c of charts) for (const p of ["sun", "moon", "venus"] as const) if (c[p]) e[ELEMENT_OF[c[p]!.sign]]++;
  return e;
}
