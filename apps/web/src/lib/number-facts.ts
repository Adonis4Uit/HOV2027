/**
 * The numbers of a person, ready to be read (N67). Worked out in the browser: only these numbers go to `/api/sheet`,
 * never the date of birth nor the name.
 */
import { ageOn, LETTER, letters, lifePeaks, numerology, personalCycles, reduce } from "./numerology";

export const NUMBER_ROLES = ["lifePath", "expression", "soulUrge", "personality", "birthday", "personalYear"] as const;
export type NumberRole = (typeof NUMBER_ROLES)[number];
export type NumberFacts = {
  n: Partial<Record<NumberRole, number>>;
  /** Digits missing from the name, and those that return at least four times. */ lack: number[]; plenty: number[];
  peaks: { n: number; test: number; from: number; to: number | null }[]; age: number;
  /** Personal month of the next twelve months, from this one: [year, month 1–12, number]. */ months: [number, number, number][];
};

export function numberFacts(date: string, name: string, now = new Date()): NumberFacts {
  const x = numerology(date, name, now), l = letters(name), count = Array.from({ length: 9 }, (_, i) => [...l].filter((c) => LETTER[c] === i + 1).length);
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() + i, 15); return [d.getFullYear(), d.getMonth() + 1, personalCycles(date, d).month] as [number, number, number]; });
  return {
    n: { lifePath: x.lifePath, birthday: x.birthday, personalYear: x.personalYear, ...(x.expression ? { expression: x.expression } : {}), ...(x.soulUrge ? { soulUrge: x.soulUrge } : {}), ...(x.personality ? { personality: x.personality } : {}) },
    lack: l.length > 3 ? count.flatMap((c, i) => (c ? [] : [i + 1])) : [], plenty: l.length > 3 ? count.flatMap((c, i) => (c >= Math.max(4, l.length / 4) ? [i + 1] : [])) : [],
    peaks: lifePeaks(date), age: ageOn(date, now), months,
  };
}
export const baseNumber = (n: number) => reduce(n, false);
