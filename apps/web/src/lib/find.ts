/**
 * One way of searching for every search box of the site (24/12/2026): accents and capitals do not count, the words can be in any
 * order, and the root of a word is enough: «spedizione» also finds «spedizioni», «wysyłka» also «wysyłki», «returns» also «return».
 * What was typed is looked for anywhere; the root only at the start of a word, so «borsa» does not find «rimborso».
 */
const ESC = /[.*+?^${}()|[\]\\]/g;

/** For comparing: small letters, no accents, only letters and numbers with one space between the words. */
export const flatText = (s: string) => ` ${s.normalize("NFD").replace(/\p{M}/gu, "").replace(/[łŁ]/g, "l").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

const root = (w: string) => (/\d/.test(w) || w.length < 5 ? w : w.slice(0, w.length > 6 ? -2 : -1));

/** The words typed, ready to compare. */
export const findWords = (q: string) => [...new Set(flatText(q).split(" ").filter(Boolean))];

/** Every word is in the text (null = nothing typed: everything passes). */
export function finder(q: string): ((text: string) => boolean) | null {
  const words = findWords(q);
  if (!words.length) return null;
  const roots = words.map((w) => ` ${root(w)}`);
  return (text) => {
    const t = flatText(text);
    return words.every((w, i) => (w.length > 2 ? t.includes(w) || t.includes(roots[i]!) : t.includes(` ${w}`)));
  };
}

/** The pieces of a text, with the words found apart: [text, found]. */
export function findParts(text: string, q: string): [string, boolean][] {
  const words = findWords(q).filter((w) => w.length > 1);
  if (!words.length) return [[text, false]];
  const src = text.normalize("NFC");
  // Letter by letter, so the folded text keeps the length of the original one.
  const same = src.replace(/[\s\S]/g, (c) => (c === "ł" || c === "Ł" ? "l" : (c.normalize("NFD")[0] ?? c).toLowerCase().slice(0, 1) || c));
  const re = new RegExp(words.map((w) => `(?<!\\p{L})${root(w).replace(ESC, "\\$&")}\\p{L}{0,3}|${w.replace(ESC, "\\$&")}`).join("|"), "gu");
  const out: [string, boolean][] = [];
  let at = 0;
  for (const m of same.matchAll(re)) {
    if (m.index > at) out.push([src.slice(at, m.index), false]);
    at = m.index + m[0].length;
    out.push([src.slice(m.index, at), true]);
  }
  if (at < src.length) out.push([src.slice(at), false]);
  return out;
}
