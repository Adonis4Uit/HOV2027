import "server-only";
/**
 * The brain of the house, chapter 2: numerology (N67/N71, 25/12/2026). It composes a whole reading from the numbers of a person,
 * classic (life, love, work, money) or Couture (cut, fabric, colour, scent). No AI and no cost.
 * Texts: number-lore.json (12 numbers × 21 fields, 45 pairs, 18 lessons of the name), changed in the dashboard with site_content
 * `numlore.<n>`; sentences that join them: messages SheetSay (Admin › Texts); the four periods: messages LifePeaks.
 */
import { getTranslations } from "next-intl/server";
import { getOracleHelpers } from "@/lib/oracle";
import type { Lang } from "@/lib/tarot";
import { baseNumber, NUMBER_ROLES, type NumberFacts, type NumberRole } from "@/lib/number-facts";
import type { Sheet, SheetMain, SheetSection } from "@/lib/sheet";
import { lorePatches } from "./lore";
import { brainFix } from "./fix";
import LORE from "./number-lore.json";

type T = Record<Lang, string>;
const N = LORE.n as unknown as Record<string, Record<string, T>>, PAIRS = LORE.pairs as unknown as Record<string, T>, LACK = LORE.lack as unknown as Record<string, T>;
export const NUMBERS_ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33];
export const numberLore = N;
/** Four tints of each number, for the swatches of Couture. */
export const NUMBER_TINTS: Record<number, string[]> = {
  1: ["#B3262B", "#C98A2B", "#F7F3EA", "#2A2624"], 2: ["#CFCDCB", "#F0BFA2", "#BFD0DE", "#EFE8DF"], 3: ["#F0C23C", "#EF7C62", "#2FA7A3", "#F5E9D6"], 4: ["#1F2A44", "#1F4A38", "#6B4A33", "#8C8A84"],
  5: ["#DE7A2C", "#8A8358", "#86B7DC", "#EFE3CC"], 6: ["#D98CA0", "#F2EBDD", "#9DAF93", "#B36B45"], 7: ["#5B3F78", "#1D2540", "#7C7B80", "#55613F"], 8: ["#17151A", "#6B1F33", "#C3A05A", "#46301F"],
  9: ["#9E1B32", "#5C2A4D", "#A98842", "#D9764A"], 11: ["#C4C7CC", "#B7A6D3", "#F4F3EE", "#2F62D9"], 22: ["#3A3C40", "#C9B08A", "#B45F3F", "#1E4433"], 33: ["#C98389", "#F3E9D6", "#5FB3B1", "#C9A046"],
};
const CREW = [[1, 5, 7], [2, 4, 8], [3, 6, 9]];

/** Which field of the number answers each role, and what is added under it. */
const CLASSIC: Record<NumberRole, [string, string[]]> = { lifePath: ["is", ["light", "shadow", "love", "work", "money", "rest"]], expression: ["make", ["light", "work"]], soulUrge: ["soul", ["love"]], personality: ["mask", ["shadow"]], birthday: ["gift", []], personalYear: ["year", ["step"]] };
const COUTURE: Record<NumberRole, [string, string[]]> = { lifePath: ["cut", ["fabric", "colour", "detail", "scent", "letgo"]], expression: ["cut", ["fabric"]], soulUrge: ["fabric", ["scent"]], personality: ["colour", ["detail"]], birthday: ["detail", []], personalYear: ["look", ["colour"]] };

const good = (n: unknown): n is number => typeof n === "number" && !!N[String(n)];
/** Only real numbers come in: whatever else the browser sends is dropped. */
export function cleanFacts(b: unknown): NumberFacts | null {
  const x = (b ?? {}) as Partial<NumberFacts>, n: NumberFacts["n"] = {};
  for (const r of NUMBER_ROLES) if (good(x.n?.[r])) n[r] = r === "personalYear" ? baseNumber(x.n![r]!) : x.n![r]!;
  if (!n.lifePath) return null;
  const nine = (a: unknown) => (Array.isArray(a) ? [...new Set(a.map(Number))].filter((v) => v >= 1 && v <= 9).slice(0, 9) : []), age = Math.max(0, Math.min(120, Number(x.age) || 0));
  return { n, lack: nine(x.lack), plenty: nine(x.plenty), age,
    peaks: (Array.isArray(x.peaks) ? x.peaks.slice(0, 4) : []).filter((p) => good(p?.n) && Number.isInteger(p.test) && p.test >= 0 && p.test <= 8).map((p) => ({ n: p.n, test: p.test, from: Number(p.from) || 0, to: p.to === null ? null : Number(p.to) || 0 })),
    months: (Array.isArray(x.months) ? x.months.slice(0, 12) : []).filter((m) => Array.isArray(m) && m[1] >= 1 && m[1] <= 12 && m[2] >= 1 && m[2] <= 9).map((m) => [Number(m[0]), Number(m[1]), Number(m[2])]) };
}

export async function readNumbers(f: NumberFacts, couture: boolean, lang: Lang): Promise<Sheet> {
  await brainFix();
  const at = { locale: lang };
  const [{ meaning }, tp, say, t, patch] = await Promise.all([getOracleHelpers(), getTranslations({ ...at, namespace: "LifePeaks" }), getTranslations({ ...at, namespace: "SheetSay" }), getTranslations({ ...at, namespace: "Numerology" }), lorePatches("numlore")]);
  const own = (n: number, k: string) => patch[n]?.[k]?.[lang]?.trim() || N[String(n)]?.[k]?.[lang], g = (n: number, k: string) => own(n, k) ?? own(baseNumber(n), k) ?? "";
  const side = couture ? "couture" : "classic", plan = couture ? COUTURE : CLASSIC, name = (n: number) => meaning(n).title[lang].replace(/\s*\([^)]*\)$/, "");
  const life = f.n.lifePath!, roles = NUMBER_ROLES.filter((r) => f.n[r]), role = (r: NumberRole) => t(`numbers.${r}.title`);
  // The same number in two places: what was already said is not said again.
  const said = new Set<string>(), main: SheetMain[] = roles.map((r) => {
    const n = f.n[r]!, [want, more] = plan[r], free = (k: string) => !said.has(`${n}.${k}`) && !!g(n, k);
    // A number met before answers with something not said yet; only when nothing is left it says that it returns.
    const first = [want, ...(couture ? ["look", "cut", "detail", "fabric"] : more)].find(free), again = !first;
    const text = again ? say("again", { n }) : g(n, first!), parts = more.filter((k) => k !== first && free(k)).map((k) => ({ k, label: say(`part.${k}` as "part.light"), text: g(n, k) })).filter((p) => p.text);
    [first ?? want, ...more].forEach((k) => said.add(`${n}.${k}`));
    return { k: r, label: role(r), hint: t(`numbers.${r}.hint`), n, title: name(n), kw: g(n, "kw"), text, parts, ...(couture ? { swatch: NUMBER_TINTS[n] } : {}) };
  });
  const pair = (a: NumberRole, b: NumberRole) => { const na = f.n[a], nb = f.n[b]; if (!na || !nb) return []; const [x, y] = [baseNumber(na), baseNumber(nb)].sort((p, q) => p - q); return [{ label: `${na} + ${nb}`, note: `${role(a)} + ${role(b)}`, text: PAIRS[`${x}-${y}`]![lang] }]; };
  const pairs = [...pair("lifePath", "expression"), ...pair("soulUrge", "personality"), ...pair("lifePath", "birthday"), ...pair("lifePath", "personalYear")].filter((p, i, a) => a.findIndex((q) => q.text === p.text) === i).slice(0, 4);
  const core = roles.filter((r) => r !== "personalYear").map((r) => baseNumber(f.n[r]!)), sums = CREW.map((c) => core.filter((n) => c.includes(n)).length), top = Math.max(...sums), most = sums.filter((s) => s === top).length === 1 ? sums.indexOf(top) : 3;
  const year = f.n.personalYear ?? 1, month = new Intl.DateTimeFormat(lang, { month: "long", year: "numeric" });
  const sections: SheetSection[] = [
    ...(couture ? [] : [{ k: "pairs", kind: "pairs" as const, title: say("sec.pairs"), rows: pairs }]),
    ...(couture ? [] : [{ k: "name", kind: "rows" as const, title: say("sec.name"), lead: say("sec.nameLead"), rows: [...f.lack.map((n) => ({ n, label: say("lack", { n }), text: LACK[`m${n}`]![lang] })), ...f.plenty.map((n) => ({ n, label: say("plenty", { n }), text: LACK[`r${n}`]![lang] }))] }]),
    { k: "line", kind: "line", title: say(`sec.line.${side}`), lead: say(`sec.lineLead.${side}`), rows: f.peaks.map((p) => ({ n: p.n, label: p.to === null ? say("after", { a: p.from }) : say("ages", { a: p.from, b: p.to }), text: tp(`${couture ? "look" : "peak"}.${baseNumber(p.n)}` as "look.1"), ...(couture ? { swatch: NUMBER_TINTS[p.n] } : { note: `${say("test")} ${tp(`trial.${p.test}` as "trial.1")}` }), now: f.age >= p.from && (p.to === null || f.age <= p.to) })) },
    { k: "months", kind: "months", title: say(`sec.months.${side}`), lead: say(`sec.monthsLead.${side}`), rows: f.months.map(([y, m, n], i) => ({ n, label: month.format(new Date(Date.UTC(y, m - 1, 15))), text: g(n, couture ? "detail" : "step"), now: i === 0, ...(couture ? { swatch: NUMBER_TINTS[n] } : {}) })) },
  ].filter((s) => s.rows.length > 0) as SheetSection[];
  const low = (x: string) => x.replace(/^./, (c) => c.toLowerCase());
  const steps = couture ? [say("stepOut", { x: low(g(life, "letgo")) }), g(year, "look")] : [...new Set([g(year, "step"), g(life, "step"), ...NUMBER_ROLES.flatMap((r) => (f.n[r] ? [g(f.n[r]!, "step")] : []))])].slice(0, 3);
  const c = baseNumber(life), venus = 5 - Math.min(Math.abs(c - 6), 9 - Math.abs(c - 6));
  return {
    about: "number", couture, subject: `${say("number")}: ${roles.map((r) => `${role(r)} ${f.n[r]}`).join(", ")}`,
    open: say(`open.${side}`, { n: life, kw: g(life, "kw") }), main, sections, most: say(`most.${side}.${most}` as "most.classic.0"), steps,
    master: life > 9 ? say("master", { n: life, b: c }) : null, ...(couture ? { venus: { n: venus, text: t(`resonance.${venus}` as "resonance.1") } } : {}),
  };
}
