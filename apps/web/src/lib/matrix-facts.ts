/**
 * The arcana of a person, ready to be read (N67). Worked out in the browser: only these numbers go to `/api/sheet`, never the date.
 */
import { ageLine, ageOn, codeOf, matrixPro, yearOf } from "./matrix-pro";
import { arcana } from "./numerology";

export const MATRIX_ROLES = ["centre", "personality", "talent", "love", "money", "karma", "purpose", "year"] as const;
export type MatrixRole = (typeof MATRIX_ROLES)[number];
export type MatrixFacts = {
  a: Record<MatrixRole, number>;
  /** Four corners of the square of the ancestors: father (gift, task), mother (gift, task). */ family: [number, number, number, number];
  /** Arcana that return in the main points, the most frequent first: [arcanum, times]. */ code: [number, number][];
  /** One arcanum every ten years of life, and the age now. */ line: number[]; age: number;
  /** The arcana of the next twelve months: [year, month 1–12, arcanum]. */ months: [number, number, number][];
};

export function matrixFacts(date: string, now = new Date()): MatrixFacts {
  const m = matrixPro(date), line = ageLine(m).filter((p) => p.key).map((p) => p.n);
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() + i, 15); return [d.getFullYear(), d.getMonth() + 1, arcana(yearOf(date, d.getFullYear()) + d.getMonth() + 1)] as [number, number, number]; });
  return {
    a: { centre: m.E, personality: m.A, talent: m.B, love: m.love, money: m.money, karma: m.D, purpose: m.personal, year: yearOf(date, now.getFullYear()) },
    family: [m.F, m.H, m.G, m.I], code: codeOf(m).repeated.slice(0, 6).map((c) => [c.n, c.times]), line, age: ageOn(date, now), months,
  };
}
