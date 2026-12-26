import type { Lang } from "../tarot";
import { CORE, KEEP, WHOLE as W, type WholeTopic } from "./tarot-whole";

/**
 * N91 (26/12): puts the chapters of lib/brain/tarot-whole.ts together for one spread. Always the same words for the same cards, places and subject; two spreads
 * are never told in the same way. No AI. Every card gives its core sentence once only, in the chapter where it matters most.
 */
export type Chapter = { k: string; title: string; text: string[] };
type C = { n: number; rev: boolean; name: string; tone: number; element: string; at: string };
const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");

export function tellWhole(o: { cards: C[]; topic: WholeTopic; lang: Lang; ally: number | null; obstacle: number | null; asked: string | null; time: string; sum: number; /** Only the Minor Arcana were in the deck: their number says nothing. */ daily?: boolean }): Chapter[] {
  const { cards: cs, topic, lang: l } = o, n = cs.length, told = new Set<number>(), out: Chapter[] = [];
  const seed = cs.reduce((a, c, i) => a + c.n * (i + 1), 0), core = (c: C) => (CORE[String(c.n)]?.[c.rev ? 1 : 0] ?? CORE["1"]![0])[l];
  const mood = (v: number) => (v > 0.3 ? "high" : v < -0.12 ? "low" : "mid"), tone = cs.reduce((a, c) => a + c.tone, 0) / n, m = mood(tone);
  const say = (k: keyof typeof W.say, c?: C, more: Record<string, string> = {}) => { const x = W.say[k] as unknown as Record<Lang, string>; if (c) told.add(cs.indexOf(c)); return fill(x[l], { a: c?.name ?? "", e: c ? core(c) : "", ...more }); };
  const free = (at: string, skip: (number | null)[] = []) => cs.filter((c, i) => c.at === at && !told.has(i) && !skip.includes(i)).slice(0, 2);
  const add = (k: string, text: (string | false | null | undefined)[]) => { const t = text.filter((x): x is string => !!x); if (t.length) out.push({ k, title: W.title[k]![l], text: t }); };
  // The obstacle and the advice are where the spread puts them; without such a place, the darkest card and the brightest.
  const blockAt = cs.findIndex((c) => c.at === "block"), block = blockAt >= 0 ? blockAt : o.obstacle, lead = cs.findIndex((c) => c.at === "advice"), ally = o.ally === block ? null : o.ally;

  const majors = cs.filter((c) => c.n <= 22).length;
  if (n === 1) add("heart", [say("one", cs[0]), W.mood[topic][m][l]]);
  else {
    const rest = cs.map((c, i) => ({ c, i })).filter(({ c, i }) => i !== block && i !== ally && i !== lead && i !== n - 1 && c.at !== "other"), heavy = (rest.some(({ c }) => c.n <= 22) ? rest.filter(({ c }) => c.n <= 22) : rest).sort((a, b) => Math.abs(b.c.tone) - Math.abs(a.c.tone))[0]?.c;
    add("heart", [W.mood[topic][m][l], n > 3 && heavy && say("weight", heavy), n > 3 && (majors / n >= 0.5 ? say("major") : majors <= 1 && !o.daily ? say("minor") : "")]);
  }
  if (n > 1) {
    const all = (at: string) => cs.filter((c) => c.at === at), past = free("past", [block, ally, lead]), now = free("now", [block, ally, lead]), me = free("self", [block, ally, lead]), d = all("past").length && all("now").length ? all("now")[0]!.tone - all("past")[0]!.tone : null;
    add("story", [...past.map((c, i) => say(i ? "past2" : "past", c)), ...now.map((c, i) => say(i ? "now2" : "now", c)), d !== null && W.say.bridge[d > 0.35 ? "up" : d < -0.35 ? "down" : "same"][l], ...me.map((c, i) => say(i ? "self2" : "self", c))]);
    const other = free("other", [block, ally, lead]); if (other.length) add("people", [...other.map((c, i) => say(i ? "other2" : "other", c)), W.say.otherEnd[l]]);
  }
  if (n >= 3) {
    const b = block !== null ? cs[block]! : null, a = ally !== null ? cs[ally]! : null, had = (i: number | null) => i !== null && told.has(i);
    add("forces", [a ? `${had(ally) ? say("allyAgain", a) : say("ally", a)} ${W.help[a.element as "fire"][l]}` : say("noally"), b ? `${had(block) ? say("blockAgain", b) : say("block", b)} ${W.hold[b.element as "fire"][l]}` : say("noblock"), a && b && say("fight", undefined, { a: a.name, b: b.name })]);
  }
  const count: Record<string, number> = {}; for (const c of cs) count[c.element] = (count[c.element] ?? 0) + 1;
  add(topic, [W.element[topic][Object.entries(count).sort((x, y) => y[1] - x[1])[0]![0] as "fire"][l]]);
  if (n >= 3) {
    const half = Math.floor(n / 2), av = (x: C[]) => x.reduce((s, c) => s + c.tone, 0) / x.length, d = av(cs.slice(-half)) - av(cs.slice(0, half)), v = ["1", "2"][seed % 2]!;
    const arc = d > 0.4 ? "up" : d < -0.4 ? "down" : cs.every((c) => c.tone > 0) ? "good" : cs.every((c) => c.tone < 0.05) ? "hard" : "sway", next = free("future", [lead]), end = cs[n - 1]!;
    add("road", [W.arc[arc][v]![l], ...next.map((c, i) => say(i ? "future2" : "future", c)), !told.has(n - 1) && lead !== n - 1 && say("last", end), topic !== "style" && o.time && say("time", undefined, { t: o.time })]);
  }
  add("do", [lead >= 0 && !told.has(lead) && n > 1 && say("advice", cs[lead]), W.do[topic][m][l], topic !== "style" && o.asked && W.ask[o.asked]?.[l], say("keepIt", undefined, { k: KEEP[String(o.sum)]![l] })]);
  return out;
}
