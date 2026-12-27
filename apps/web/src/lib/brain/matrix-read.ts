import { getSettings } from "@/lib/settings";
import "server-only";
/**
 * The brain of the house, chapter 3: the Destiny Matrix (N67/N71, 25/12/2026). It composes a whole reading from the arcana of a
 * person, classic or Couture. No AI and no cost. Texts: matrix-lore.json (22 arcana × 9 fields, dashboard: site_content `arclore.<n>`),
 * the energies (lib/energies, Admin › Matrix › Energies), the house deck (lib/tarot) and the pairs of the tarot chapter.
 */
import { getTranslations } from "next-intl/server";
import { getEnergies } from "@/lib/energies";
import { MATRIX_ROLES, type MatrixFacts, type MatrixRole } from "@/lib/matrix-facts";
import { getOracleHelpers } from "@/lib/oracle";
import type { Sheet, SheetMain, SheetRow, SheetSection } from "@/lib/sheet";
import type { Lang } from "@/lib/tarot";
import { lorePatches } from "./lore";
import LORE from "./matrix-lore.json";
import { togetherIn } from "./tarot-lore";

type T = Record<Lang, string>;
export const matrixLore = LORE as unknown as Record<string, Record<string, T>>;
const CLASSIC: Record<MatrixRole, [string, string[]]> = {
  centre: ["is", ["plus", "minus", "body", "aff"]], personality: ["is", ["plus", "minus"]], talent: ["gift", ["plus"]], love: ["love", ["minus"]],
  money: ["money", ["gift"]], karma: ["lesson", ["minus"]], purpose: ["purpose", ["aff"]], year: ["year", []],
};
const COUTURE: Record<MatrixRole, [string, string[]]> = {
  centre: ["style", ["cut", "detail", "letgo"]], personality: ["style", ["detail"]], talent: ["cut", ["style"]], love: ["detail", ["crystal", "cut"]],
  money: ["cut", ["detail"]], karma: ["letgo", ["shade"]], purpose: ["style", ["crystal"]], year: ["style", ["cut", "letgo"]],
};

const int = (v: unknown, a: number, b: number) => (Number.isInteger(v) && (v as number) >= a && (v as number) <= b ? (v as number) : null);
export function cleanMatrix(v: unknown): MatrixFacts | null {
  const f = (v ?? {}) as Partial<MatrixFacts>, arc = (x: unknown) => int(x, 1, 22), a = {} as Record<MatrixRole, number>;
  for (const r of MATRIX_ROLES) { const n = arc(f.a?.[r]); if (!n) return null; a[r] = n; }
  const nums = (x: unknown, len: number) => (Array.isArray(x) && x.length === len ? x.map(arc) : []), family = nums(f.family, 4), line = nums(f.line, 8);
  if (family.length !== 4 || line.length !== 8 || [...family, ...line].some((n) => !n)) return null;
  const code = (Array.isArray(f.code) ? f.code : []).slice(0, 6).flatMap((c) => (Array.isArray(c) && arc(c[0]) && int(c[1], 2, 22) ? [[c[0], c[1]] as [number, number]] : []));
  const months = (Array.isArray(f.months) ? f.months : []).slice(0, 12).flatMap((m) => (Array.isArray(m) && int(m[0], 2020, 2100) && int(m[1], 1, 12) && arc(m[2]) ? [[m[0], m[1], m[2]] as [number, number, number]] : []));
  return { a, family: family as MatrixFacts["family"], line: line as number[], code, months, age: int(f.age, 0, 130) ?? 0 };
}

export async function readMatrix(f: MatrixFacts, couture: boolean, lang: Lang): Promise<Sheet> {
  const at = { locale: lang };
  const [{ arcanum }, energies, say, r, adv, patch, together, { features }] = await Promise.all([getOracleHelpers(), getEnergies(), getTranslations({ ...at, namespace: "SheetSay" }), getTranslations({ ...at, namespace: "SheetSay.arc" }), getTranslations({ ...at, namespace: "MatrixPro.energy" }), lorePatches("arclore"), togetherIn(lang), getSettings()]);
  const side = couture ? "couture" : "classic", plan = couture ? COUTURE : CLASSIC, img = (n: number) => { const i = arcanum(n).image; return typeof i === "string" ? i : i.src; };
  const name = (n: number) => arcanum(n)[couture && features.fashionClassicNames === false ? "title" : "full"][lang];
  const g = (n: number, k: string): string => {
    const e = energies[n]!;
    if (k === "style") return arcanum(n).style[lang];
    if (k === "shade") return arcanum(n).shadow[lang];
    if (k === "plus" || k === "minus" || k === "love" || k === "money" || k === "body" || k === "aff" || k === "crystal") return e[k][lang].replace(/^./, (c) => c.toUpperCase());
    return patch[n]?.[k]?.[lang]?.trim() || matrixLore[String(n)]?.[k]?.[lang] || "";
  };
  const low = (x: string) => x.replace(/^./, (c) => c.toLowerCase());
  const said = new Set<string>();
  const main: SheetMain[] = MATRIX_ROLES.map((role) => {
    const n = f.a[role], [want, more] = plan[role], free = (k: string) => !said.has(`${n}.${k}`);
    // An arcanum met before answers with something not said yet; only when nothing is left it says that it returns.
    const first = [want, ...(couture ? ["style", "cut", "detail"] : more)].find(free), again = !first;
    const parts = more.filter((k) => k !== first && free(k)).map((k) => ({ k, label: say(`part.${k}` as "part.light"), text: g(n, k) })).filter((p) => p.text), text = again ? say("againArc", { n: name(n) }) : g(n, first!);
    [first ?? want, ...more].forEach((k) => said.add(`${n}.${k}`));
    return { k: role, label: r(`${role}.t`), hint: r(`${role}.${couture ? "s" : "d"}`), n, title: name(n), kw: arcanum(n).keywords[lang].join(", "), text, parts, img: img(n), ...(couture ? { swatch: [...arcanum(n).palette] } : {}) };
  });
  const pair = (a: MatrixRole, b: MatrixRole): SheetRow[] => { const [x, y] = [f.a[a], f.a[b]].sort((p, q) => p - q) as [number, number], text = together.pairs[`${x}-${y}`]; return text ? [{ label: `${name(f.a[a])} + ${name(f.a[b])}`, note: `${r(`${a}.t`)} + ${r(`${b}.t`)}`, text }] : []; };
  const pairs = ([["centre", "personality"], ["centre", "talent"], ["centre", "karma"], ["love", "money"], ["talent", "karma"], ["personality", "purpose"], ["centre", "year"], ["love", "centre"], ["money", "centre"]] as [MatrixRole, MatrixRole][]).flatMap(([a, b]) => pair(a, b)).filter((p, i, a) => a.findIndex((q) => q.text === p.text) === i).slice(0, 4);
  const month = new Intl.DateTimeFormat(lang, { month: "long", year: "numeric" });
  const sections = ([
    ...(couture ? [] : [{ k: "pairs", kind: "pairs", title: say("sec.pairsArc"), rows: pairs }]),
    ...(couture ? [] : [{ k: "name", kind: "rows", title: say("sec.family"), lead: say("sec.familyLead"), rows: f.family.map((n, i) => ({ label: `${r(`fam.${i}` as "fam.0")}: ${n}. ${name(n)}`, text: g(n, "family") })).filter((x, i, a) => a.findIndex((q) => q.text === x.text) === i) }]),
    { k: "line", kind: "line", title: say(`sec.age.${side}`), lead: say(`sec.ageLead.${side}`), rows: f.line.map((n, i) => ({ n, label: say("ages", { a: i * 10, b: i * 10 + 9 }), text: `${name(n)}. ${couture ? g(n, "cut") : g(n, "plus")}`, ...(couture ? { swatch: [...arcanum(n).palette] } : { note: `${say("part.minus")}: ${energies[n]!.minus[lang]}` }), now: f.age % 80 >= i * 10 && f.age % 80 < i * 10 + 10 })) },
    { k: "months", kind: "months", title: say(`sec.months.${side}`), lead: say(`sec.monthsLeadArc.${side}`), rows: f.months.map(([y, m, n], i) => ({ n, label: month.format(new Date(Date.UTC(y, m - 1, 15))), text: couture ? g(n, "detail") : `${name(n)}. ${adv(`${n}.advice` as "1.advice")}`, now: i === 0, ...(couture ? { swatch: [...arcanum(n).palette] } : {}) })) },
  ] as SheetSection[]).filter((s) => s.rows.length > 0);
  const c = f.a.centre, top = f.code[0];
  const steps = couture ? [say("stepOut", { x: low(g(f.a.karma, "letgo")) }), say("stepIn", { x: low(g(f.a.year, "detail")) })] : [...new Set([c, f.a.karma, f.a.year].map((n) => adv(`${n}.advice` as "1.advice")))];
  return {
    about: "matrix", couture, subject: `${say("matrix")}: ${MATRIX_ROLES.map((x) => `${r(`${x}.t`)} ${f.a[x]} ${name(f.a[x])}`).join(", ")}`,
    open: say(`openArc.${side}`, { n: name(c), kw: arcanum(c).keywords[lang].join(", ") }), master: null, main, sections,
    most: top ? `${say("code", { list: f.code.slice(0, 3).map(([n, t]) => `${name(n)} (${t})`).join(", ") })} ${couture ? g(top[0], "style") : g(top[0], "gift")}` : say("codeNone"), steps,
  };
}
