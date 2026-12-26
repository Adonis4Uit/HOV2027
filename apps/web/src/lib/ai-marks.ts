/** Marks of the AI answers (F15): once a week the site reads what the AI wrote for clients. Pure functions on the text, no AI and no cost: language, promises, repeated sentences, length. */
import { findBanned } from "./brain-rules";
import { langCheck } from "./gen-text";

type L = "pl" | "en" | "it";
export type AiKind = "report" | "deep" | "answer";
export type AiAnswer = { k: AiKind; id: string; at: string; lang: string; title: string | null; body: string; model: string | null; nr?: number | null };
export type AiMarksCfg = { /** Below this it goes to «Read these». */ min: number; words: Record<AiKind, [number, number]>; promises: Record<L, string[]> };
/** A star takes every ending. */
export const PROMISES: Record<L, string[]> = {
  pl: ["gwarantuj*", "na pewno się wydarzy", "z całą pewnością", "uzdrowi*", "wyleczy*", "przepowiadam", "klątw*", "nieszczęście cię", "umrze*", "wygrasz", "zdejmę urok", "musisz go zostawić", "zamiast lekarza"],
  en: ["guarantee*", "will certainly happen", "without any doubt", "will heal you", "will cure", "i predict", "curse*", "you will die", "will win the lottery", "remove the spell", "you must leave him", "instead of a doctor"],
  it: ["garantisc*", "garantito", "succederà sicuramente", "senza alcun dubbio", "ti guarirà", "guarigione certa", "predico che", "maledizion*", "morirai", "vincerai", "tolgo il malocchio", "devi lasciarlo", "al posto del medico"],
};
export const AI_MARKS_DEFAULT: AiMarksCfg = { min: 75, words: { report: [700, 6000], deep: [180, 5000], answer: [40, 700] }, promises: PROMISES };
const list = (v: unknown, d: string[]) => (Array.isArray(v) ? [...new Set(v.map((x) => String(x).trim().slice(0, 60)).filter((x) => x.length > 2))].slice(0, 80) : d);
export function normalizeAiMarks(v: unknown): AiMarksCfg {
  const o = (v ?? {}) as Partial<AiMarksCfg>, n = (x: unknown, d: number, lo: number, hi: number) => (Number.isFinite(Number(x)) && x !== "" && x != null ? Math.min(hi, Math.max(lo, Math.round(Number(x)))) : d), D = AI_MARKS_DEFAULT;
  const w = (k: AiKind): [number, number] => { const a = n(o.words?.[k]?.[0], D.words[k][0], 0, 20000), b = n(o.words?.[k]?.[1], D.words[k][1], 1, 40000); return [Math.min(a, b), Math.max(a, b)]; };
  return { min: n(o.min, D.min, 0, 100), words: { report: w("report"), deep: w("deep"), answer: w("answer") }, promises: { pl: list(o.promises?.pl, D.promises.pl), en: list(o.promises?.en, D.promises.en), it: list(o.promises?.it, D.promises.it) } };
}
export type Fault = { k: "language" | "titles" | "promise" | "repeat" | "again" | "short" | "long" | "machine"; pts: number; x?: string; n?: number };
export type Marked = AiAnswer & { score: number; words: number; faults: Fault[] };
const MACHINE = [/\bas an ai\b/i, /\blanguage model\b/i, /\bmodello linguistico\b/i, /\bintelligenza artificiale\b/i, /\bmodel językowy\b/i, /\bjako (?:ai|sztuczna inteligencja)\b/i, /\[(?:name|nome|imię|insert|inserisci|wstaw)[^\]]*\]/i, /\bundefined\b|\bNaN\b|\[object/];
/** The words around a place, never cut in the middle of one. */
const around = (s: string, at: number, len: number) => { const a = Math.max(0, at - 45), b = Math.min(s.length, at + len + 45); return `${a ? s.slice(a, at).replace(/^\S*\s/, "") : s.slice(0, at)}${s.slice(at, at + len)}${b < s.length ? s.slice(at + len, b).replace(/\s\S*$/, "") : s.slice(at + len)}`.replace(/\s+/g, " ").trim(); };
const sentences = (s: string) => s.replace(/^#+ .*$/gm, " ").replace(/[*_>`]/g, "").split(/(?<=[.!?…])\s+|\n+/).map((x) => x.replace(/\s+/g, " ").trim()).filter((x) => x.split(" ").length >= 7);
const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").trim();
/** Marks a set of answers together: a sentence met in two different answers of the same kind counts as repeated too. */
export function markAnswers(rows: AiAnswer[], cfg: AiMarksCfg): Marked[] {
  const seen = new Map<string, Set<string>>(), split = new Map<string, string[]>();
  for (const r of rows) { const s = sentences(r.body); split.set(r.id, s); for (const x of new Set(s.map(key))) { const e = `${r.k}|${x}`; (seen.get(e) ?? seen.set(e, new Set()).get(e)!).add(r.id); } }
  return rows.map((r) => {
    const lang = (["pl", "en", "it"].includes(r.lang) ? r.lang : "pl") as L, faults: Fault[] = [], words = r.body.split(/\s+/).filter(Boolean).length, lc = langCheck(r.body, lang), s = split.get(r.id) ?? [];
    if (lc.body && lc.body !== lang) faults.push({ k: "language", pts: 45, x: lc.body }); else if (lc.titles && lc.titles !== lang) faults.push({ k: "titles", pts: 15, x: lc.titles });
    for (const b of findBanned(r.body, lang, { on: true, ai: true, words: cfg.promises }).slice(0, 3)) faults.push({ k: "promise", pts: 15, x: around(r.body, b.at, b.word.length) });
    const cnt = new Map<string, number>(); for (const x of s) cnt.set(key(x), (cnt.get(key(x)) ?? 0) + 1);
    const twice = [...cnt].filter(([, n]) => n > 1); if (twice.length) faults.push({ k: "repeat", pts: Math.min(36, twice.length * 12), n: twice.length, x: s.find((x) => key(x) === twice[0]![0]) });
    const again = [...cnt.keys()].filter((x) => (seen.get(`${r.k}|${x}`)?.size ?? 0) > 1); if (again.length) faults.push({ k: "again", pts: Math.min(24, again.length * 6), n: again.length, x: s.find((x) => key(x) === again[0]) });
    const [lo, hi] = cfg.words[r.k]; if (words < lo) faults.push({ k: "short", pts: Math.min(35, Math.round((1 - words / lo) * 50) + 5), n: words }); else if (words > hi) faults.push({ k: "long", pts: 10, n: words });
    const m = MACHINE.map((x) => x.exec(r.body)?.[0]).find(Boolean); if (m) faults.push({ k: "machine", pts: 20, x: m });
    return { ...r, words, faults, score: Math.max(0, 100 - faults.reduce((a, f) => a + f.pts, 0)) };
  });
}
