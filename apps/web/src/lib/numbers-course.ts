import { LETTER, letters, reduce } from "./numerology";

/** Idea 24 (approved 24/12/2026): the mini course of numerology, seven lessons and a quiz. Site /numerology/course, app /hovapp/course/numbers. Texts: «NumbersCourse». */
export const NUM_LESSONS = ["digits", "path", "masters", "name", "year", "square", "wear"] as const;
export type NumLesson = (typeof NUM_LESSONS)[number];
/** The colour of each digit, the same as in «The numbers your name leaves out». */
export const DIGIT_TINT = ["#C8162C", "#E8894A", "#EAC23C", "#5B7B4A", "#3F8FC2", "#D98CA6", "#6B55A5", "#7A4B2E", "#8C1D2F"] as const;

/** 1984 → [[1,9,8,4], [2,2]]: every sum until one digit, or a master number when `masters`. */
export function sumSteps(n: number, masters = true): number[][] {
  const out: number[][] = []; let v = n;
  while (v > 9 && !(masters && (v === 11 || v === 22 || v === 33))) { const d = String(v).split("").map(Number); out.push(d); v = d.reduce((a, b) => a + b, 0); }
  return out;
}
/** How many times each digit 1–9 is in a birth date (zeros stay out). */
export const dateDigits = (date: string) => { const c = Array(10).fill(0) as number[]; for (const x of date.replace(/\D/g, "")) if (x !== "0") c[Number(x)]!++; return c; };
/** How many letters of a name have the value 1–9. */
export const nameDigits = (name: string) => { const c = Array(10).fill(0) as number[]; for (const x of letters(name)) c[LETTER[x] ?? 0]!++; c[0] = 0; return c; };
export const single = (n: number) => reduce(n, false);
