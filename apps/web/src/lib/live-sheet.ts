/**
 * N94: a reading given at the live table, cut into its parts again: the text kept in the account («## Place: Card») together with the cards that lay on the table.
 * Used on the summary at the end of the table, on the page of the reading and in its PDF. No imports besides types.
 */
import type { LivePast } from "./live";

export type SheetFace = { n: number; name: string; img: string };
export type SheetPart = { kind: "round" | "quote" | "card" | "text"; title: string; place?: string; name?: string; rev?: boolean; img?: string; /** Which card of the row. */ p?: number; paras: string[]; /** The answer: shown apart. */ last?: boolean };
export type SheetRound = { cards: { p: number; n: number; rev: boolean; name: string; img: string }[]; parts: SheetPart[]; q?: string };

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/\s+/g, " ").trim();
/** What is written in `subject.table`; null when the reading was not given at a table. */
export function tableOf(v: unknown): LivePast[] | null {
  if (!Array.isArray(v)) return null;
  const out = v.filter((x) => x && Array.isArray((x as LivePast).cards)) as LivePast[];
  return out.length && out.some((x) => x.cards.length) ? out : null;
}
export function sheetOf(body: string, table: LivePast[], face: (deck: string | undefined, n: number) => SheetFace | undefined): SheetRound[] {
  const rounds: SheetRound[] = table.map((x) => ({ q: x.q, parts: [], cards: [...x.cards].sort((a, b) => a.p - b.p).map((c) => { const f = face(x.deck, c.c); return { p: c.p, n: c.c, rev: !!c.r, name: f?.name ?? "", img: f?.img ?? "" }; }) }));
  let i = -1, part: SheetPart | null = null; const used = new Set<string>(), at = () => rounds[Math.min(Math.max(i, 0), rounds.length - 1)]!;
  for (const raw of body.replace(/\r/g, "").split(/\n{2,}|\n(?=#{1,2} )/)) {
    const b = raw.trim(); if (!b) continue;
    if (/^# /.test(b)) { i += 1; part = null; if (rounds.length > 1) at().parts.push({ kind: "round", title: b.slice(2).trim(), paras: [] }); continue; }
    if (/^> /.test(b)) { at().parts.push({ kind: "quote", title: b.replace(/^> ?/gm, "").trim(), paras: [] }); part = null; continue; }
    if (/^## /.test(b)) {
      const [first, ...rest] = b.split("\n"), title = first!.slice(3).trim(), h = fold(title), k = Math.max(i, 0), c = at().cards.filter((x) => x.name && !used.has(`${k}.${x.p}`) && h.includes(fold(x.name))).sort((a, z) => z.name.length - a.name.length)[0];
      if (c) { used.add(`${k}.${c.p}`); const cut = title.indexOf(": "); part = { kind: "card", title, place: cut > 0 ? title.slice(0, cut) : "", name: cut > 0 ? title.slice(cut + 2) : title, rev: c.rev, img: c.img, p: c.p, paras: [] }; }
      else part = { kind: "text", title, paras: [] };
      at().parts.push(part); if (rest.length) part.paras.push(rest.join("\n").trim()); continue;
    }
    if (!part) { part = { kind: "text", title: "", paras: [] }; at().parts.push(part); }
    part.paras.push(b);
  }
  // The closing answer of every question is shown apart.
  for (const x of rounds) { const l = x.parts.at(-1); if (l?.kind === "text" && l.title && l.paras.length) l.last = true; }
  return rounds;
}
/** The same thing for the PDF (lib/pdf/markdown-pdf): each card with its picture. */
export function sheetPdf(rounds: SheetRound[]): string {
  return rounds.flatMap((r) => r.parts.flatMap((x) => {
    if (x.kind === "round") return [`## ${x.title}`]; if (x.kind === "quote") return [`^ ${x.title.replace(/\n/g, " ")}`];
    if (x.kind === "card") return [[x.img ? `@img ${x.img}` : "", x.place ? `@k ${x.place}` : "", `@t ${x.name}`, (x.paras[0] ?? "").replace(/\n+/g, " ")].filter(Boolean).join("\n"), ...x.paras.slice(1)];
    return [...(x.title ? [`## ${x.title}`] : []), ...x.paras];
  })).join("\n\n");
}
