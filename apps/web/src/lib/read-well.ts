// G18 · Does it read well? Plain rules, no AI, for Polish, English and Italian: sentences too long, words repeated too close, paragraphs like walls, the same beginning again and again, small slips.
export type RwLang = "pl" | "en" | "it";
export type RwIssue = { k: "long" | "repeat" | "twice" | "wall" | "start" | "space" | "mark" | "caps" | "brand" | "link"; /** The passage, to find it in the text. */ at: string; w?: string; n?: number };
const STOP: Record<RwLang, string> = {
  pl: "który która które których którym jest jako przez tylko także między albo oraz jeśli kiedy żeby bardzo można twoja twoje twój twojej swoje swoją swój jego jej ich się nie tak ten tego temu przed przy tym więc niż jednak gdy pod nad już może będzie były była było masz mają",
  en: "that this with from your have they them their there when what which will would could should about into than then just more most very only some such been being were also over after before each other these those while where because",
  it: "della delle degli dello dalla dalle dagli nella nelle negli nello sulla sulle sugli questo questa questi queste quello quella quelli quelle come quando perché anche ancora sono essere hanno dove cosa ogni molto tutto tutti tutte tutta sempre senza dopo prima però oppure loro tuoi tuoi",
};
const LONG = { pl: 24, en: 28, it: 30 } as const;
/** Same word in another ending: the first letters decide (Polish and Italian change the end of the word). */
const stem = (w: string, l: RwLang) => { const n = l === "en" ? w.replace(/(ing|ed|es|s)$/, "") : w.slice(0, Math.max(5, w.length - (l === "pl" ? 3 : 2))); return n.length >= 4 ? n : w; };
export const plainOf = (md: string) => md.replace(/```[\s\S]*?```/g, " ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/^:::.*$/gm, " ").replace(/^[ \t]*(?:#{1,6}|>|[*-]|\d+[.)])[ \t]+/gm, "").replace(/[*_`]/g, "");
export function sentencesOf(p: string): string[] { return (p.replace(/\s+/g, " ").match(/[^.!?…]+(?:[.!?…]+["”»)]*|$)/g) ?? []).map((s) => s.trim()).filter(Boolean); }
const wordsOf = (s: string) => s.toLowerCase().match(/[\p{L}][\p{L}'’-]*/gu) ?? [];

export function readWell(md: string, l: RwLang): { issues: RwIssue[]; words: number; avg: number } {
  const out: RwIssue[] = [], stop = new Set(STOP[l].split(" ")), paras = plainOf(md).split(/\n{2,}|\n(?=\s*$)/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean); let words = 0, sents = 0;
  const recent: { s: string; w: string; i: number; at: string }[] = [], told = new Set<string>();
  for (const p of paras) {
    const list = sentencesOf(p), n = wordsOf(p).length; if (n > 130) out.push({ k: "wall", at: list[0]!.slice(0, 90), n });
    let same = 1, last = "";
    for (const s of list) {
      const w = wordsOf(s); sents++; if (w.length > LONG[l]) out.push({ k: "long", at: s, n: w.length });
      const first = w[0] ?? ""; same = first && first === last ? same + 1 : 1; last = first; if (same === 3) out.push({ k: "start", at: s, w: first });
      w.forEach((x, j) => { words++; if (j && w[j - 1] === x && x.length > 1 && !/^(bla|ha|no|tak|very|più|piano)$/.test(x)) out.push({ k: "twice", at: s, w: x }); if (x.length < 5 || stop.has(x)) return; const r = stem(x, l); recent.push({ s: r, w: x, i: words, at: s }); const near = recent.filter((y) => y.s === r && words - y.i <= 55); if (near.length === 3 && !told.has(r)) { told.add(r); out.push({ k: "repeat", at: s, w: x, n: near.length }); } });
    }
  }
  const raw = md.replace(/\]\([^)]*\)/g, "]()").replace(/https?:\S+/g, "");
  const line = (i: number) => raw.slice(Math.max(0, raw.lastIndexOf("\n", i) + 1), raw.indexOf("\n", i) < 0 ? undefined : raw.indexOf("\n", i)).trim().slice(0, 120);
  for (const m of raw.matchAll(/\S {2,}\S|\s[,.;:!?](?=\s|$)|[,;](?=\p{L})/gu)) { if (out.filter((x) => x.k === "space").length < 6) out.push({ k: "space", at: line(m.index) }); }
  if ((raw.match(/\*\*/g)?.length ?? 0) % 2) out.push({ k: "mark", at: line(raw.lastIndexOf("**")), w: "**" });
  for (const [a, b] of [["„", "”"], ["“", "”"], ["«", "»"], ["(", ")"]] as const) { const x = raw.split(a).length - 1, y = raw.split(b).length - 1; if (l === "pl" ? a !== "“" && x !== y : a !== "„" && x !== y) out.push({ k: "mark", at: line(Math.max(0, raw.lastIndexOf(x > y ? a : b))), w: a + b }); }
  for (const m of raw.matchAll(/(?:\p{Lu}{4,}[ ,]+){2,}\p{Lu}{4,}/gu)) out.push({ k: "caps", at: m[0].slice(0, 100) });
  for (const m of raw.matchAll(l === "pl" ? /\b(nasz(?:ego|ym|emu)? dom(?:u|em|owi)?)\b/giu : l === "it" ? /\b(la nostra (?:casa|maison)|nella nostra (?:casa|maison)|la maison)\b/giu : /\b(our (?:house|maison)|the maison)\b/giu)) out.push({ k: "brand", at: line(m.index), w: m[0] });
  for (const m of md.matchAll(/\[([^\]]*)\]\((\s*|#)\)/g)) out.push({ k: "link", at: m[0], w: m[1] });
  return { issues: out, words, avg: sents ? Math.round((words / sents) * 10) / 10 : 0 };
}
