/**
 * Destiny Matrix Pro: the full octagram (about 40 points), the chakra health map, the purposes, the money and
 * love channels, the age line from 0 to 80 years and the couple matrix. Pure functions from a birth date
 * (YYYY-MM-DD); runs in the browser, nothing is sent anywhere. Texts in messages › MatrixPro (pl / en / it),
 * editable in Admin › Content.
 *
 * Method (Ladini school, as most calculators): numbers above 22 are reduced by summing their digits (25 → 7).
 *   A day · B month · C digits of the year · D = A+B+C · E (centre) = A+B+C+D
 *   corners F = A+B · G = B+C · H = C+D · I = D+A (ancestral square)
 *   on every line from an outer point X to the centre: X2 = X+E, X1 = X+X2, X3 = X2+E (outside → inside: X, X1, X2, X3, E)
 *   strength of the family = F+G+H+I; common strength = E + strength of the family (the two small circles beside the centre)
 *   money point = C2 + balance, love point = D2 + balance, where balance = C2 + D2
 *   purposes: sky = B+D, earth = A+C, personal = sky+earth; male = F+H, female = G+I, social = male+female;
 *   spiritual = personal+social; planetary = social+spiritual
 *   age line: A at 0, F 10, B 20, G 30, C 40, H 50, D 60, I 70 (back to A at 80); between two of them the middle
 *   (5 years) is their sum, then the quarters and eighths the same way: one arcanum every 1¼ years.
 */
import type { YearCode } from "./arc-cfg";
import { arcana, yearArcanum } from "./numerology";

export const OUTER = ["A", "B", "C", "D"] as const;
export const CORNERS = ["F", "G", "H", "I"] as const;
export type ProKey =
  | "A" | "B" | "C" | "D" | "E"
  | "A1" | "A2" | "A3" | "B1" | "B2" | "B3" | "C1" | "C2" | "C3" | "D1" | "D2" | "D3"
  | "F" | "G" | "H" | "I"
  | "F1" | "F2" | "G1" | "G2" | "H1" | "H2" | "I1" | "I2"
  | "balance" | "money" | "love"
  | "family" | "common"
  | "sky" | "earth" | "personal" | "male" | "female" | "social" | "spiritual" | "planetary";

export type ProMatrix = Record<ProKey, number>;

/** What each point is about (its role); the texts are MatrixPro.roles.<role>. */
export const ROLE: Record<ProKey, string> = {
  A: "personality", A1: "personality", A2: "personality", A3: "heart",
  B: "talent", B1: "talent", B2: "talent", B3: "heart",
  C: "money", C1: "money", C2: "money", C3: "work",
  D: "karma", D1: "karma", D2: "karma", D3: "work",
  E: "centre",
  F: "father", F1: "father", F2: "father", H: "father", H1: "father", H2: "father",
  G: "mother", G1: "mother", G2: "mother", I: "mother", I1: "mother", I2: "mother",
  family: "family", common: "common", balance: "balance", money: "moneyPoint", love: "lovePoint",
  sky: "sky", earth: "earth", personal: "personal", male: "male", female: "female", social: "social", spiritual: "spiritual", planetary: "planetary",
};

/** Groups of points that form a «line» (shown together when you pick one). */
export const LINES: Record<string, ProKey[]> = {
  personality: ["A", "A1", "A2"],
  talent: ["B", "B1", "B2"],
  money: ["C", "C1", "C2", "money"],
  karma: ["D", "D1", "D2"],
  love: ["D2", "balance", "love"],
  father: ["F", "F1", "F2", "H", "H1", "H2"],
  mother: ["G", "G1", "G2", "I", "I1", "I2"],
  heart: ["A3", "B3"],
  work: ["C3", "D3"],
};

export function matrixPro(date: string): ProMatrix {
  const [y, mo, d] = date.split("-").map(Number) as [number, number, number];
  const A = arcana(d), B = arcana(mo), C = arcana(String(y).split("").reduce((s, x) => s + Number(x), 0));
  const D = arcana(A + B + C), E = arcana(A + B + C + D);
  return build({ A, B, C, D, E });
}

/**
 * Two schools for the small circles between the ancestral corners and the middle (F1, F2 … I1, I2). «centre»: corner + centre E
 * (mind.university, axvii.ru, calcrio.com). «family», the choice of the house since 24/12/2026: corner + strength of the family, the
 * sum of the four corners (matrix-destiny.com, mymatrix22.com, astrolloai.ru, destinymatrixreading.com, the public calculators). Everything else is
 * the same in both. Chosen in Admin › HOV APP › Features (matrixFamily); set by getSettings on the server and SiteUiProvider.
 */
let SCHOOL: "centre" | "family" = "family";
export const matrixSchool = () => SCHOOL;
export const setMatrixSchool = (family: boolean | undefined) => { SCHOOL = family === false ? "centre" : "family"; };

/** The whole matrix from its five pillars (also used by the couple matrix, where the pillars are sums). */
export function build({ A, B, C, D, E }: { A: number; B: number; C: number; D: number; E: number }): ProMatrix {
  const line = (X: number) => { const x2 = arcana(X + E); return { x1: arcana(X + x2), x2, x3: arcana(x2 + E) }; };
  const a = line(A), b = line(B), c = line(C), d = line(D);
  const F = arcana(A + B), G = arcana(B + C), H = arcana(C + D), I = arcana(D + A);
  const family = arcana(F + G + H + I), mid = SCHOOL === "family" ? family : E;
  const corner = (X: number) => { const x2 = arcana(X + mid); return { x1: arcana(X + x2), x2 }; };
  const f = corner(F), g = corner(G), h = corner(H), i = corner(I);
  const balance = arcana(c.x2 + d.x2);
  const sky = arcana(B + D), earth = arcana(A + C), personal = arcana(sky + earth);
  const male = arcana(F + H), female = arcana(G + I), social = arcana(male + female);
  const spiritual = arcana(personal + social);
  return {
    A, B, C, D, E,
    A1: a.x1, A2: a.x2, A3: a.x3, B1: b.x1, B2: b.x2, B3: b.x3, C1: c.x1, C2: c.x2, C3: c.x3, D1: d.x1, D2: d.x2, D3: d.x3,
    F, G, H, I, F1: f.x1, F2: f.x2, G1: g.x1, G2: g.x2, H1: h.x1, H2: h.x2, I1: i.x1, I2: i.x2,
    family, common: arcana(E + family),
    balance, money: arcana(c.x2 + balance), love: arcana(d.x2 + balance),
    sky, earth, personal, male, female, social, spiritual, planetary: arcana(social + spiritual),
  };
}

/** Couple matrix: each pillar is the sum of the two people's pillars. */
export function couplePro(a: string, b: string): ProMatrix {
  const x = matrixPro(a), y = matrixPro(b);
  return build({ A: arcana(x.A + y.A), B: arcana(x.B + y.B), C: arcana(x.C + y.C), D: arcana(x.D + y.D), E: arcana(x.E + y.E) });
}

/** The relationship's own number, from the day it began (or the wedding): the arcanum of all its digits. */
export function relationArcanum(date: string): number {
  return arcana(date.replace(/\D/g, "").split("").reduce((s, x) => s + Number(x), 0));
}

/** Chakra health map: physical (left column), energy (right), emotions (= their sum), and the totals. */
export const CHAKRAS = ["sahasrara", "ajna", "vishuddha", "anahata", "manipura", "svadhisthana", "muladhara"] as const;
export type ChakraRow = { k: (typeof CHAKRAS)[number]; body: number; energy: number; emotion: number };
export function chakraMap(m: ProMatrix): { rows: ChakraRow[]; total: { body: number; energy: number; emotion: number } } {
  const pairs: [number, number][] = [[m.A, m.B], [m.A1, m.B1], [m.A2, m.B2], [m.A3, m.B3], [m.E, m.E], [m.C2, m.D2], [m.C, m.D]];
  const rows = pairs.map(([b, e], i) => ({ k: CHAKRAS[i]!, body: b, energy: e, emotion: arcana(b + e) }));
  const sum = (f: (r: ChakraRow) => number) => arcana(rows.reduce((s, r) => s + f(r), 0));
  return { rows, total: { body: sum((r) => r.body), energy: sum((r) => r.energy), emotion: sum((r) => r.emotion) } };
}

/** The age line: 64 arcana, one every 1¼ years from 0 to 78¾ (then the circle starts again). */
export type AgePoint = { age: number; n: number; key?: ProKey };
export function ageLine(m: ProMatrix): AgePoint[] {
  const ring: ProKey[] = ["A", "F", "B", "G", "C", "H", "D", "I"];
  const out: AgePoint[] = [];
  ring.forEach((k, i) => {
    const s = m[k], e = m[ring[(i + 1) % 8]!];
    const mid = arcana(s + e);
    const q1 = arcana(s + mid), q3 = arcana(mid + e);
    const seg = [s, arcana(s + q1), q1, arcana(q1 + mid), mid, arcana(mid + q3), q3, arcana(q3 + e)];
    seg.forEach((n, j) => out.push({ age: i * 10 + j * 1.25, n, key: j === 0 ? k : undefined }));
  });
  return out;
}

/** The arcanum that colours a given age (and the next change). */
export function ageAt(line: AgePoint[], age: number): { now: AgePoint; next: AgePoint } {
  const a = ((age % 80) + 80) % 80;
  let idx = 0;
  for (let i = 0; i < line.length; i++) if (line[i]!.age <= a) idx = i;
  return { now: line[idx]!, next: line[(idx + 1) % line.length]! };
}

/** «Your code»: the energies that come back most often in the main points, and those that never appear. */
export function codeOf(m: ProMatrix): { repeated: { n: number; times: number }[]; missing: number[] } {
  const main: ProKey[] = ["A", "B", "C", "D", "E", "A1", "A2", "B1", "B2", "C1", "C2", "D1", "D2", "F", "G", "H", "I", "money", "love", "personal", "social", "spiritual"];
  const count = new Map<number, number>();
  for (const k of main) count.set(m[k], (count.get(m[k]) ?? 0) + 1);
  const repeated = [...count.entries()].filter(([, t]) => t > 1).sort((x, y) => y[1] - x[1] || x[0] - y[0]).map(([n, times]) => ({ n, times }));
  const missing = Array.from({ length: 22 }, (_, i) => i + 1).filter((n) => !count.has(n));
  return { repeated, missing };
}

/** Personal year in the matrix: day + month + that year's digits (the arcanum of the year). */
export function yearOf(date: string, year: number): number {
  return yearArcanum(date, year);
}

/** Age in completed years on a day (defaults to today). */
export function ageOn(date: string, on = new Date()): number {
  const [y, mo, d] = date.split("-").map(Number) as [number, number, number];
  let a = on.getFullYear() - y;
  if (on.getMonth() + 1 < mo || (on.getMonth() + 1 === mo && on.getDate() < d)) a--;
  return Math.max(0, a);
}

/**
 * The code of a year (N103): the energy of the age on the ring (what happens), the point opposite, forty years away (why it happens), and their
 * sum (what it leaves). It changes on the birthday.
 */
export function yearCode(m: ProMatrix, age: number): YearCode {
  const line = ageLine(m), what = ageAt(line, age).now.n, why = ageAt(line, age + 40).now.n;
  return { age, what, why, sum: arcana(what + why) };
}
/** Two people: the outcomes of both years together. */
export const pairYear = (a: YearCode, b: YearCode) => arcana(a.sum + b.sum);

/** Every group of three neighbouring numbers of the drawing (the middle one is the sum of the other two), with the point it starts from. */
export function triples(m: ProMatrix): { k: ProKey; n: [number, number, number] }[] {
  const T: [ProKey, ProKey, ProKey][] = [["A", "A1", "A2"], ["B", "B1", "B2"], ["C", "C1", "C2"], ["D", "D1", "D2"], ["F", "F1", "F2"], ["G", "G1", "G2"], ["H", "H1", "H2"], ["I", "I1", "I2"], ["A2", "A3", "E"], ["B2", "B3", "E"], ["C2", "C3", "E"], ["D2", "D3", "E"], ["C2", "money", "balance"], ["D2", "love", "balance"], ["B", "sky", "D"], ["A", "earth", "C"], ["sky", "personal", "earth"], ["F", "male", "H"], ["G", "female", "I"], ["male", "social", "female"], ["personal", "spiritual", "social"], ["social", "planetary", "spiritual"]];
  return T.map((x) => ({ k: x[0], n: [m[x[0]], m[x[1]], m[x[2]]] }));
}
/** The programs a Matrix carries: a program is the same three numbers, whatever end one reads them from. */
export function programsOf<P extends { k: number[] }>(m: ProMatrix, all: P[]): { p: P; at: ProKey[] }[] {
  const key = (x: number[]) => [...x].sort((a, b) => a - b).join("-"), have = new Map<string, ProKey[]>();
  for (const x of triples(m)) have.set(key(x.n), [...(have.get(key(x.n)) ?? []), x.k]);
  return all.filter((p) => have.has(key(p.k))).map((p) => ({ p, at: have.get(key(p.k))! }));
}
