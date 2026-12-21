/**
 * Tidy text written by an AI and check its language. Pure functions with no imports: the site (to show old reports)
 * and the Edge Functions (hov-gen, hov-ai) import this same file, so the rules stay in one place.
 */

export type GenLang = "pl" | "en" | "it";

/** Common short words of each language: enough to tell Polish, English and Italian apart in a long text. */
const STOP: Record<GenLang, string[]> = {
  pl: "i w na z że się nie to jest do jak co ale o od po dla przez jego jej twój twoja twoje ty ciebie tobie jesteś są który która które także oraz już tylko może bardzo tak też gdy kiedy ten ta te tym tej więc lub czy bez przy pod nad między".split(" "),
  en: "the and of to in is you your that it for with as on are be this by or not but from at an which have has can will more one all their they what when so if into its also than only very".split(" "),
  it: "il lo la i gli le di che e è un una per con non sei sono del della dei delle nel nella al alla tuo tua tuoi tue ti te si ma come anche più questo questa quando se o tra fra già solo molto così".split(" "),
};

/** How much of the text reads as each language (0–1 share of its words that are common words of that language). */
export function langScores(text: string): Record<GenLang, number> {
  const words = text.toLowerCase().replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter(Boolean);
  const out = { pl: 0, en: 0, it: 0 } as Record<GenLang, number>;
  if (!words.length) return out;
  for (const l of Object.keys(STOP) as GenLang[]) {
    const set = new Set(STOP[l]);
    out[l] = words.filter((w) => set.has(w)).length / words.length;
  }
  return out;
}

/** The language a text is mostly written in, or null when it is too short to tell. */
export function langOf(text: string): GenLang | null {
  if (text.trim().split(/\s+/).length < 12) return null;
  const s = langScores(text);
  const best = (Object.keys(s) as GenLang[]).sort((a, b) => s[b] - s[a])[0]!;
  return s[best] >= 0.04 ? best : null;
}

/**
 * Is the whole text in `lang`? The body and, apart, the section titles (a model once wrote Polish titles over an
 * English text). Short titles are judged together, so one borrowed word does not fail a report.
 */
export function langCheck(text: string, lang: GenLang): { ok: boolean; body: GenLang | null; titles: GenLang | null } {
  const titles = text.split("\n").filter((l) => l.startsWith("## ")).map((l) => l.slice(3)).join(". ");
  const body = text.split("\n").filter((l) => !l.startsWith("## ")).join("\n");
  const b = langOf(body);
  const heads = text.split("\n").filter((l) => l.startsWith("## "));
  // Titles are short: Polish letters give Polish away; otherwise the common words decide (at least 5 words).
  const pol = heads.filter((h) => /[ąćęłńśźż]/i.test(h)).length;
  let tl: GenLang | null = null;
  if (heads.length && pol / heads.length >= 0.3) tl = "pl";
  else if (titles.split(/\s+/).length >= 5) {
    const sc = langScores(titles);
    const best = (Object.keys(sc) as GenLang[]).sort((a, b) => sc[b] - sc[a])[0]!;
    tl = sc[best] >= 0.08 ? best : null;
  }
  return { ok: (b === null || b === lang) && (tl === null || tl === lang), body: b, titles: tl };
}

const PREAMBLE = /^(certainly|sure|of course|absolutely|here is|here's|here are|below is|okay|ok,|oto|poniżej|oczywiście|jasne|ecco|certo|certamente|naturalmente|di seguito)\b/i;
const TRAILER = /^(\(?\s*(word count|words|liczba słów|słów|numero di parole|parole)\s*[:：]?\s*~?\d+.*\)?|i hope (this|you)|let me know|daj znać|fammi sapere|spero che)/i;
const EMOJI = /[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{200D}]/gu;

/**
 * Plain report text: sections start with "## Title", nothing else from markdown. Removes code fences, think blocks,
 * HTML, emojis, lines of stray symbols (a lone "#", "---", "***"), chatty openings and closings, empty sections.
 */
export function cleanReport(raw: string): string {
  let s = String(raw ?? "").replace(/\r/g, "");
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/<\/?[a-z][^>]*>/gi, "");
  s = s.replace(/^```[\w-]*\s*$/gm, "");
  s = s.replace(EMOJI, "");
  const lines = s.split("\n").map((l) => l.replace(/\s+$/, ""));
  const out: string[] = [];
  for (let line of lines) {
    const tr = line.trim();
    // Lines of only symbols: a lone "#", rulers, stray bullets.
    if (/^[#*_\-=~`>|•·.\s]+$/.test(tr) && tr.length) continue;
    // Any heading level, or a line in bold alone, becomes "## Title".
    const h = tr.match(/^#{1,6}\s*(.+?)\s*#*$/) ?? tr.match(/^\*\*(.{2,90}?)\*\*:?$/) ?? tr.match(/^__(.{2,90}?)__:?$/);
    if (h) {
      const title = h[1]!.replace(/[*_`#]/g, "").replace(/[:：]\s*$/, "").trim();
      if (title) out.push(`## ${title}`);
      continue;
    }
    line = line.replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1").replace(/(^|\s)\*(\S[^*]*\S|\S)\*(?=\s|[.,;:!?]|$)/g, "$1$2").replace(/`([^`]+)`/g, "$1");
    line = line.replace(/^(\s*)[*+]\s+/, "$1– ").replace(/^\s*>\s?/, "");
    out.push(line);
  }
  // Drop chatty lines before the first section and after the last paragraph.
  while (out.length && (out[0]!.trim() === "" || (PREAMBLE.test(out[0]!.trim()) && out[0]!.trim().length < 200 && out.some((l) => l.startsWith("## "))))) out.shift();
  while (out.length && (out[out.length - 1]!.trim() === "" || TRAILER.test(out[out.length - 1]!.trim()))) out.pop();
  // A heading with nothing under it (followed by another heading or the end) goes.
  const done: string[] = [];
  for (let i = 0; i < out.length; i++) {
    const l = out[i]!;
    if (l.startsWith("## ")) {
      let j = i + 1;
      while (j < out.length && !out[j]!.trim()) j++;
      if (j >= out.length || out[j]!.startsWith("## ")) continue;
    }
    done.push(l);
  }
  return done.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** The first JSON object or array in an AI answer (for helpers that fill in forms), or null. */
export function jsonOf<T = unknown>(raw: string): T | null {
  const s = String(raw ?? "").replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/```(?:json)?/gi, "");
  const a = s.search(/[[{]/);
  if (a < 0) return null;
  const open = s[a]!;
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let str = false;
  for (let i = a; i < s.length; i++) {
    const c = s[i]!;
    if (str) {
      if (c === "\\") i++;
      else if (c === '"') str = false;
      continue;
    }
    if (c === '"') str = true;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) {
      try {
        return JSON.parse(s.slice(a, i + 1)) as T;
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** A short single-line value for a form field: no quotes, no markdown, no label before it, cut to `max`. */
export function cleanField(raw: string, max = 200): string {
  return cleanReport(raw).replace(/^##\s*/gm, "").replace(/^[\w\s]{1,24}:\s+/, "").replace(/^["'«»„”]+|["'«»„”]+$/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}

/**
 * Some models now and then write Italian with no apostrophes at all («nell ardore», «l anima»). When an Italian text has
 * not a single apostrophe, the sure elisions are put back (article / preposition + space + vowel); «un amico» stays.
 */
export function fixElision(text: string, lang: string) {
  if (lang !== "it" || /['’]/.test(text)) return text;
  return text.replace(/(^|[\s(«"–-])(nell|dell|all|dall|sull|coll|quest|quell|bell|sant|tutt|anch|com|l|c|d|v|n|m|t|s)\s(?=[aeiouàèéìòùAEIOUÀÈÉÌÒÙh])/gi, (_, p: string, w: string) => `${p}${w}’`);
}
