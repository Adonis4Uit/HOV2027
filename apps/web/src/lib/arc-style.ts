import "server-only";
/** The style of the 22 arcana in one language, with the corrections of the dashboard (Library of the readings) and the pictures of Admin › Images. */
import { ARC_PARTS, type ArcOut, arcPic, arcSlot, FACES, MATTER, OCC, type Program, type StyleCfg, type YearText } from "./arc-cfg";
import DATA from "./brain/arc-style.json";
import { brainFix } from "./brain/fix";
import LORE from "./brain/matrix-lore.json";
import { getEnergies } from "./energies";
import { getOracle } from "./oracle";
import { getMediaOverrides } from "./site-media";
import { createClient } from "./supabase/server";
import type { Lang } from "./tarot";

type T = Record<Lang, string>;
type Arc = Record<"w" | "l" | "pat" | "fab" | "clo" | "jew" | "bag" | "sho" | "wat" | "mak" | "hai", T> & { p: ({ hex: string } & T)[]; yes: T[]; no: T[]; top: T[]; o: T[] };
export const arcStyle = DATA as unknown as { arc: Record<string, Arc>; year: Record<string, { a: T; o: T }>; prog: { k: number[]; n: T; b: Program["b"]; p: T; m: T }[] };
const dot = (s: string) => (/[.!?…]$/.test(s) ? s : `${s}.`), up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The own pictures of the arcana only («arc.3.office» → address). */
export async function arcMedia(): Promise<Record<string, string>> { const o = await getMediaOverrides(); return Object.fromEntries(Object.entries(o).filter(([k]) => k.startsWith("arc."))); }

export async function arcOut(n: number, lang: Lang, cfg: StyleCfg, full = false): Promise<ArcOut> {
  await brainFix();
  const [own, oracle, en] = await Promise.all([arcMedia(), getOracle(), getEnergies()]), a = arcStyle.arc[n]!, c = oracle.arcana[n - 1]!, pic = (k: string) => arcPic(n, k, own), open = (i: number, max: number) => full || i < max;
  return {
    n, name: c.name[lang], title: c.title[lang], words: up(a.w[lang]), line: a.l[lang], look: pic("look"), board: pic("board"), palette: a.p.map((x) => ({ hex: x.hex, name: x[lang] })),
    matter: MATTER.map((k) => ({ k, t: up(dot(a[k][lang])) })), yes: a.yes.map((x) => up(x[lang])), no: a.no.map((x) => up(x[lang])),
    top: a.top.map((x, i) => (open(i, cfg.free.top) ? { t: up(x[lang]), img: pic(`top${i + 1}`) } : { t: "", img: null })),
    occ: OCC.map((k, i) => (open(i, cfg.free.occ) ? { k, t: up(dot(a.o[i]![lang])), img: pic(k) } : { k, t: "", img: null })),
    makeup: a.mak[lang], hair: open(2, cfg.free.faces) ? a.hai[lang] : "", faces: FACES.map((k, i) => ({ k, img: open(i, cfg.free.faces) ? pic(k) : null })), plus: en[n]!.plus[lang], minus: en[n]!.minus[lang], full,
  };
}
/** The general look of every arcanum, for the wall. */
export async function arcWall(lang: Lang) { await brainFix(); const [own, o] = await Promise.all([arcMedia(), getOracle()]); return o.arcana.map((c) => ({ n: c.n, name: c.name[lang], words: up(arcStyle.arc[c.n]!.w[lang]), img: arcPic(c.n, "look", own), hex: arcStyle.arc[c.n]!.p.map((x) => x.hex) })); }

export async function yearTexts(lang: Lang): Promise<Record<number, YearText>> {
  await brainFix();
  const o = await getOracle(), L = LORE as unknown as Record<string, { lesson: T }>;
  return Object.fromEntries(o.arcana.map((c) => [c.n, { a: arcStyle.year[c.n]!.a[lang], o: arcStyle.year[c.n]!.o[lang], why: up(dot(L[c.n]!.lesson[lang])), name: c.name[lang] }]));
}
/** The programs: the texts only with the pack, or those that are given (`open`: their keys, «9-12-3»). */
export async function programs(lang: Lang, full: boolean, open: string[] = []): Promise<Program[]> {
  await brainFix();
  return arcStyle.prog.map((x) => (full || open.includes(x.k.join("-")) ? { k: x.k, b: x.b, n: x.n[lang], p: x.p[lang], m: x.m[lang] } : { k: x.k, b: x.b, n: x.n[lang], p: "", m: "", shut: true }));
}
/** Has this person the whole Matrix? Asked to the database, which also knows the team and the free mode. */
export async function hasPack(): Promise<boolean> { try { const sb = await createClient(), { data, error } = await sb.rpc("matrix_pack" as never); return !error && (data as unknown) === true; } catch { return false; } }

/** Slots of Admin › Images. */
export const ARC_SLOTS = Array.from({ length: 22 }, (_, i) => i + 1).flatMap((a) => ARC_PARTS.map((p) => ({ key: arcSlot(a, p), a, p })));
