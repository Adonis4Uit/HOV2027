import "server-only";
// The library of the readings (D47): every sheet the readings, the reports and the AI speak with, in one list, whatever drawer it comes from.
import { type BrainGroup, brainSheets } from "./brain/fix";
import { classicBase, revWay } from "./brain/tarot-read";
import { matrixLore } from "./brain/matrix-read";
import { numberLore } from "./brain/number-read";
import { skyLore } from "./brain/sky-read";
import { styleLore } from "./brain/style-read";
import { ENERGY_DEFAULT, ENERGY_FIELDS } from "./energies";
import { finder } from "./find";
import { loreField, loreTitle, SECRETS, SK, SKY, type LoreKind } from "./lore-names";
import { minorName, minorSlug, RANKS, SUITS } from "./minor";
import { minorBase } from "./minor-server";
import { NUMBERS } from "./numbers";
import { ARCANA, type Lang } from "./tarot";

type T = Record<Lang, string>;
const l = (pl: string, en: string, it: string): T => ({ pl, en, it }), LANGS: Lang[] = ["pl", "en", "it"];
export const LIB_GROUPS = ["sky", "secret", "number", "matrix", "energy", "tarot", "table", "pairs", "book", "couture"] as const;
export type LibGroup = (typeof LIB_GROUPS)[number];
/** Names of the groups, for the dashboard. */
export const LIB_NAMES: Record<LibGroup, T> = {
  sky: l("Niebo: domy, znaki, gwiazdy", "Sky: houses, signs, stars", "Cielo: case, segni, stelle"), secret: l("Sekrety Wenus", "Secrets of Venus", "Segreti di Venere"), number: l("Liczby", "Numbers", "Numeri"), matrix: l("Arkana Matrycy", "Arcana of the Matrix", "Arcani della Matrice"), energy: l("Energie", "Energies", "Energie"), table: l("Tarot przy stole", "Tarot at the table", "Tarocchi al tavolo"), pairs: l("Pary Arkanów", "Pairs of Arcana", "Coppie di Arcani"), book: l("Biblioteka tarota", "Tarot library", "Biblioteca dei tarocchi"), tarot: l("Tarot klasyczny", "Classic tarot", "Tarocchi classici"), couture: l("Tarot Couture", "Couture tarot", "Tarocchi Couture"),
};
export type LibField = { k: string; label: string; base: T };
/** One sheet: its key in `site_content`, its name and its texts. */
export type LibSheet = { id: string; group: LibGroup; name: string; fields: LibField[] };
export type LibPatch = Record<string, unknown>;
const E: Record<string, T> = { plus: l("Światło", "Light", "Luce"), minus: l("Cień", "Shadow", "Ombra"), love: l("Miłość", "Love", "Amore"), money: l("Pieniądze", "Money", "Soldi"), body: l("Ciało", "Body", "Corpo"), crystal: l("Kryształ", "Crystal", "Cristallo"), aff: l("Afirmacja", "Affirmation", "Affermazione") };
const C: [string, T][] = [
  ["up", l("Prosta", "Upright", "Dritta")], ["rev", l("Odwrócona", "Reversed", "Rovesciata")], ["loveUp", l("Miłość, prosta", "Love, upright", "Amore, dritta")], ["loveRev", l("Miłość, odwrócona", "Love, reversed", "Amore, rovesciata")], ["workUp", l("Praca, prosta", "Work, upright", "Lavoro, dritta")], ["workRev", l("Praca, odwrócona", "Work, reversed", "Lavoro, rovesciata")],
  ["moneyUp", l("Pieniądze, prosta", "Money, upright", "Soldi, dritta")], ["moneyRev", l("Pieniądze, odwrócona", "Money, reversed", "Soldi, rovesciata")], ["self", l("Ja", "Myself", "Io")], ["tip", l("Rada karty", "Advice of the card", "Consiglio della carta")],
  ["revInner", l("Odwrócona: energia zatrzymana", "Reversed: energy held back", "Rovesciata: energia trattenuta")], ["revSlow", l("Odwrócona: ciszej", "Reversed: in a lower voice", "Rovesciata: a voce più bassa")],
];
const Q: Record<string, T> = { title: l("Nazwa House of Venus", "Name by House of Venus", "Nome di House of Venus"), essence: l("Istota", "Essence", "Essenza"), meaning: l("Znaczenie", "Meaning", "Significato"), style: l("Styl", "Style", "Stile"), shadow: l("Czego unikać", "What to avoid", "Che cosa evitare") };
const NUM = l("Liczba", "Number", "Numero"), LIFE = l("nazwa i styl", "name and style", "nome e stile");

let kept: Partial<Record<Lang, LibSheet[]>> = {};
/** All the sheets, in one language of the dashboard (built once per language). */
export function libSheets(L: Lang, signs: Record<string, string>): LibSheet[] {
  if (kept[L]) return kept[L];
  const out: LibSheet[] = [];
  const lore = (kind: LoreKind, group: LibGroup, src: Record<string, Record<string, T>>, ids: string[], name: (n: string) => string) => {
    for (const n of ids) if (src[n]) out.push({ id: `${kind}.${n}`, group, name: name(n), fields: Object.entries(src[n]).map(([k, base]) => ({ k, label: loreField(kind, k, L, signs), base })) });
  };
  lore("skylore", "sky", skyLore, [...new Set([...SKY, ...Object.keys(skyLore)])], (n) => loreTitle("skylore", n, L, signs));
  for (const k of Object.keys(SK)) lore("stylelore", "secret", styleLore, SECRETS[k]!, (n) => `${SK[k]![L]}: ${loreTitle("stylelore", n, L, signs)}`);
  const arc = (n: number) => { const a = ARCANA[n - 1]!; return `${a.numeral}. ${a.name[L]}`; };
  lore("numlore", "number", numberLore, Object.keys(numberLore), (n) => `${NUM[L]} ${n}`);
  for (const [n, x] of Object.entries(NUMBERS)) out.push({ id: `number.${n}`, group: "number", name: `${NUM[L]} ${n}: ${LIFE[L]}`, fields: (["title", "essence", "style"] as const).map((k) => ({ k, label: Q[k]![L], base: x[k] })) });
  lore("arclore", "matrix", matrixLore, ARCANA.map((a) => String(a.n)), (n) => arc(Number(n)));
  for (const a of ARCANA) out.push({ id: `energy.${a.n}`, group: "energy", name: arc(a.n), fields: ENERGY_FIELDS.map((k) => ({ k, label: E[k]![L], base: ENERGY_DEFAULT[String(a.n)]![k] })) });
  const minors = SUITS.flatMap((s) => RANKS.map((r) => ({ s, r })));
  for (let n = 1; n <= 78; n++) {
    const m = n > 22 ? minors[n - 23]! : null, one = Object.fromEntries(LANGS.map((g) => { const c = classicBase(n, g); return [g, { up: c.up, rev: c.rev, loveUp: c.love[0], loveRev: c.love[1], workUp: c.work[0], workRev: c.work[1], moneyUp: c.money[0], moneyRev: c.money[1], self: c.self, tip: c.tip, revInner: revWay(n, "inner", g), revSlow: revWay(n, "slow", g) } as Record<string, string>]; })) as Record<Lang, Record<string, string>>;
    // Minor cards have one text for love, work and money: the reversed one is the same field.
    out.push({ id: `classic.${n}`, group: "tarot", name: m ? minorName(m.s, m.r)[L] : arc(n), fields: C.filter(([k]) => one.en[k] && (!m || !/(love|work|money)Rev/.test(k))).map(([k, x]) => ({ k, label: m && /Up$/.test(k) ? x[L].split(",")[0]! : x[L], base: { pl: one.pl[k]!, en: one.en[k]!, it: one.it[k]! } })) });
  }
  const GR: Record<BrainGroup, LibGroup> = { table: "table", pairs: "pairs", number: "number", book: "book", matrix: "matrix" };
  for (const b of brainSheets()) out.push({ id: b.id, group: GR[b.group], name: b.name[L], fields: b.cells.map((c) => ({ k: c.k, label: c.label[L], base: c.base })) });
  for (const a of ARCANA) out.push({ id: `tarot.${a.n}`, group: "couture", name: arc(a.n), fields: (["title", "style", "shadow"] as const).map((k) => ({ k, label: Q[k]![L], base: a[k] })) });
  for (const { s, r } of minors) { const b = { pl: minorBase(s, r, "pl"), en: minorBase(s, r, "en"), it: minorBase(s, r, "it") }; out.push({ id: `tarot.${minorSlug(s, r)}`, group: "couture", name: minorName(s, r)[L], fields: (["meaning", "style", "shadow"] as const).map((k) => ({ k, label: Q[k]![L], base: { pl: b.pl[k], en: b.en[k], it: b.it[k] } })) }); }
  kept = { ...kept, [L]: out };
  return out;
}

/** The texts a sheet has now: what the dashboard changed over the original. */
export const libNow = (f: LibField, p: LibPatch | undefined, g: Lang) => { const x = (p?.[f.k] as Partial<T> | undefined)?.[g]; return (typeof x === "string" && x.trim()) || f.base[g]; };
export const libChanged = (s: LibSheet, p: LibPatch | undefined) => s.fields.filter((f) => LANGS.some((g) => { const x = (p?.[f.k] as Partial<T> | undefined)?.[g]; return typeof x === "string" && !!x.trim() && x.trim() !== f.base[g]; })).length;
export type LibHit = { sheet: LibSheet; patch: LibPatch; changed: number; /** Fields where the words are; empty = the name matches. */ in: string[] };
export function libFind(all: LibSheet[], patches: Record<string, LibPatch>, o: { q: string; group: string; only: boolean }): LibHit[] {
  const has = finder(o.q), out: LibHit[] = [];
  for (const s of all) {
    if (o.group && s.group !== o.group) continue;
    const patch = patches[s.id] ?? {}, changed = libChanged(s, patch);
    if (o.only && !changed) continue;
    if (!has) { out.push({ sheet: s, patch, changed, in: [] }); continue; }
    const inside = s.fields.filter((f) => LANGS.some((g) => has(libNow(f, patch, g)))).map((f) => f.k), named = has(`${s.name} ${s.fields.map((f) => f.label).join(" ")}`);
    if (named || inside.length) out.push({ sheet: s, patch, changed, in: has(s.name) ? [] : inside });
  }
  return has ? out.sort((a, b) => Number(!b.in.length) - Number(!a.in.length)) : out;
}
