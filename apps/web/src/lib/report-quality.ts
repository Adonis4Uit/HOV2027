/**
 * Idea 54: an automatic mark (0–100) for every report the house writes, so that the weak ones are found without reading them all.
 * Pure functions on the text: length asked, language, titles, a real ending, repetitions, how personal it is, left-over machine phrases.
 * It does not judge the meaning: it says where to look first.
 */
import { langCheck, type GenLang } from "./gen-text";

export type QKey = "length" | "language" | "titles" | "ending" | "repeats" | "personal" | "clean";
export type QPart = { k: QKey; pts: number; of: number; /** Numbers for the sentence shown under a weak part. */ v: Record<string, string | number> };
export type Quality = { score: number; words: number; parts: QPart[]; weak: QPart[] };
export const Q_MAX: Record<QKey, number> = { length: 24, language: 20, titles: 16, ending: 10, repeats: 15, personal: 10, clean: 5 };
export const Q_MIN = 70;

/** Phrases a machine leaves behind, in the three languages: about itself, and the padding every reader recognises. */
const SLIP = [
  /\bas an ai\b/i, /\blanguage model\b/i, /\bi (?:cannot|can't) (?:provide|access)\b/i, /\bcome (?:modello|intelligenza artificiale|ia)\b/i, /\bmodello linguistico\b/i, /\bjako (?:ai|model|sztuczna inteligencja)\b/i, /\bmodel językowy\b/i,
  /\[(?:name|nome|imię|insert|inserisci|wstaw)[^\]]*\]/i, /\blorem ipsum\b/i, /\bundefined\b|\bNaN\b|\[object/,
];
const PAD = [/\bin conclusion\b/gi, /\bin conclusione\b/gi, /\bpodsumowując\b/gi, /\btapestry of\b/gi, /\bdelve\b/gi, /\bit is important to note\b/gi, /\bè importante (?:notare|ricordare) che\b/gi, /\bwarto (?:zauważyć|pamiętać), że\b/gi, /\bnon è (?:solo|soltanto) [^.]{2,50}, (?:ma|è)\b/gi, /\bto nie tylko [^.]{2,50}, (?:ale|lecz)\b/gi, /\bis not (?:just|only) [^.]{2,50}, (?:but|it)\b/gi];

const wordsOf = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}'’\s-]/gu, " ").split(/\s+/).filter(Boolean);
const r = Math.round;

export function reportQuality(body: string, o: { lang: string; /** Words asked (min, max), already multiplied by the house length. */ words: [number, number]; /** Titles asked in the product. */ sections: number; name?: string | null }): Quality {
  const text = (body ?? "").trim(), lines = text.split("\n").map((l) => l.trim()).filter(Boolean), heads = lines.filter((l) => l.startsWith("## ")), prose = lines.filter((l) => !l.startsWith("## ") && !l.startsWith("![")), all = wordsOf(prose.join(" ")), n = all.length, parts: QPart[] = [];
  const add = (k: QKey, share: number, v: QPart["v"] = {}) => parts.push({ k, of: Q_MAX[k], pts: r(Q_MAX[k] * Math.max(0, Math.min(1, share))), v });

  // Length: full from the minimum asked (a tenth less is forgiven); far beyond the maximum it loses a little.
  const [lo, hi] = o.words, low = lo * 0.9;
  add("length", n >= low ? (n > hi * 1.5 ? 0.8 : 1) : Math.max(0, (n / low - 0.35) / 0.65), { n, lo, hi });

  const lc = langCheck(text, (["pl", "en", "it"].includes(o.lang) ? o.lang : "en") as GenLang);
  add("language", lc.body && lc.body !== o.lang ? 0 : lc.ok ? 1 : 0.4, { body: lc.body ?? o.lang, titles: lc.titles ?? o.lang, want: o.lang });

  // Titles: as many as asked, each with something under it.
  const sect: number[] = []; let cur = -1; for (const l of lines) { if (l.startsWith("## ")) { sect.push(0); cur++; } else if (cur >= 0) sect[cur]! += wordsOf(l).length; }
  const want = Math.max(1, o.sections || Math.max(3, r(lo / 350))), thin = sect.filter((x) => x < 30).length;
  add("titles", Math.min(1, heads.length / want) * (heads.length ? 1 - 0.6 * (thin / heads.length) : 0), { n: heads.length, want, thin });

  const last = prose.at(-1) ?? "";
  add("ending", /[.!?…»”"')♀✨]$/.test(last) ? 1 : 0, {});

  // Repetitions: sentences written twice, and groups of six words that come back.
  const sent = prose.join(" ").split(/(?<=[.!?…])\s+/).map((x) => wordsOf(x).join(" ")).filter((x) => x.split(" ").length >= 6), twice = sent.length - new Set(sent).size;
  const seen = new Set<string>(); let back = 0; for (let i = 0; i + 6 <= n; i++) { const g = all.slice(i, i + 6).join(" "); if (seen.has(g)) back++; else seen.add(g); }
  const share = n > 6 ? back / (n - 5) : 0;
  add("repeats", 1 - Math.max(0, share - 0.015) * 9 - twice * 0.12, { twice, share: r(share * 100) });

  // Personal: it speaks to someone, uses the numbers of her chart, and her name when she gave it.
  const low1 = ` ${text.toLowerCase()} `, name = (o.name ?? "").trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  const you = (low1.match(o.lang === "pl" ? /\b(?:ty|ciebie|tobie|tobą|cię|ci|twój|twoja|twoje|twojej|twoich|twoim|twoją|jesteś|masz)(?![\p{L}])/gu : o.lang === "it" ? /\b(?:tu|te|ti|tuo|tua|tuoi|tue|sei|hai)(?![\p{L}])/gu : /\b(?:you|your|yours)\b/g) ?? []).length;
  const digits = (text.match(/\b\d{1,2}\b/g) ?? []).length, named = !name || name.length < 2 || low1.includes(name.slice(0, Math.max(3, name.length - 2)));
  add("personal", Math.min(1, (n ? you / n : 0) / 0.02) * 0.6 + (digits >= 3 ? 0.2 : 0) + (named ? 0.2 : 0), { you, named: named ? 1 : 0 });

  const slips = SLIP.filter((x) => x.test(text)).length, pads = PAD.reduce((a, x) => a + (text.match(x) ?? []).length, 0);
  add("clean", slips ? 0 : 1 - Math.max(0, pads - 1) * 0.25, { slips, pads });

  let score = parts.reduce((a, p) => a + p.pts, 0);
  // Three things no reader forgives: the wrong language, a text that stops half-way, the machine speaking of itself.
  if (parts[1]!.pts === 0) score = Math.min(score, 35);
  if (n < lo * 0.45) score = Math.min(score, 45);
  if (slips) score = Math.min(score, 55);
  return { score, words: n, parts, weak: parts.filter((p) => p.pts < p.of * 0.75).sort((a, b) => a.pts / a.of - b.pts / b.of) };
}
