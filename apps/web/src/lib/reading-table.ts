"use client";
/**
 * The astrologer's table (E19) and the card before the consultation (E22): what is known about the person of a reading, already composed by the house brain.
 * The date, the hour and the city stay in this browser: only numbers, arcana, signs and degrees travel (`/api/sheet`, `/api/tarot-read`).
 */
import type { BornCity } from "./born";
import { matrixFacts } from "./matrix-facts";
import { numberFacts } from "./number-facts";
import type { Sheet, SheetAbout } from "./sheet";
import type { Reading } from "./brain/tarot-read";
import type { Lang } from "./tarot";

export type Person = { name: string; date: string; time: string; city: BornCity | null };
export type Block = { k: string; label: string; title: string; text: string; img?: string; swatch?: string[]; /** What goes into the sheet, in the house Markdown. */ md: string };
export type Group = { k: string; title: string; blocks: Block[] };

const head = (label: string, title: string) => `## ${label}${title ? `: ${title}` : ""}`;
const md = (h: string, text: string, parts: { label: string; text: string }[] = []) => [h, text, ...parts.filter((p) => p.text).map((p) => `**${p.label}.** ${p.text}`)].filter(Boolean).join("\n\n");
const post = async <A,>(url: string, body: unknown): Promise<A> => { const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(String(r.status)); return (await r.json()) as A; };

export async function tableSheet(about: SheetAbout, p: Person, couture: boolean, lang: Lang): Promise<Sheet> {
  const facts = about === "number" ? numberFacts(p.date, p.name) : about === "matrix" ? matrixFacts(p.date) : (await (await import("./sky-facts")).skyChart({ date: p.date, time: p.time, city: p.city })).facts;
  return post<Sheet>("/api/sheet", { about, room: couture ? "couture" : "classic", lang, facts });
}
export function sheetGroups(s: Sheet, words: { main: string; brief: string; open: string; most: string; steps: string }): Group[] {
  const name = (m: Sheet["main"][number]) => (m.sign ? `${m.title}, ${m.n}°` : `${m.n}, ${m.title}`);
  return [
    { k: "open", title: words.brief, blocks: [{ k: "open", label: words.open, title: "", text: s.open, md: s.open }, ...(s.most ? [{ k: "most", label: words.most, title: "", text: s.most, md: md(head(words.most, ""), s.most) }] : []), ...(s.steps.length ? [{ k: "steps", label: words.steps, title: "", text: s.steps.join(" "), md: [head(words.steps, ""), s.steps.map((x) => `- ${x}`).join("\n")].join("\n\n") }] : [])] },
    { k: "main", title: words.main, blocks: s.main.map((m) => ({ k: m.k, label: m.label, title: name(m), text: m.text, img: m.img, swatch: m.swatch, md: md(head(m.label, name(m)), m.text, m.parts) })) },
    ...s.sections.map((x) => ({ k: x.k, title: x.title, blocks: x.rows.map((r, i) => ({ k: `${x.k}${i}`, label: r.label, title: r.n ? String(r.n) : "", text: r.text, swatch: r.swatch, md: md(head(r.label, ""), [r.text, x.kind === "line" ? "" : (r.note ?? "")].filter(Boolean).join(" ")) })) })),
  ].filter((g) => g.blocks.some((b) => b.text)).map((g) => ({ ...g, blocks: g.blocks.filter((b) => b.text) }));
}
export type Laid = { room: "classic" | "couture"; spread: string; cards: { n: number; rev: boolean }[]; q: string; names?: [string, string] };
export const tableCards = (l: Laid, lang: Lang) => post<Reading>("/api/tarot-read", { ...l, lang, topic: "general" });
export function cardGroups(r: Reading, words: { cards: string; whole: string; answer: string; ties: string; steps: string }): Group[] {
  const say = (c: Reading["cards"][number]) => [c.text, c.here].filter(Boolean).join(" ");
  const whole = [r.open && { k: "open", label: words.whole, title: r.spread.name, text: r.open, md: md(head(r.spread.name, ""), r.open) }, r.answer && { k: "answer", label: words.answer, title: "", text: r.answer.text, md: md(head(words.answer, ""), r.answer.text) },
    r.tiesText && { k: "ties", label: words.ties, title: "", text: r.tiesText, md: md(head(words.ties, ""), r.tiesText) }, ...r.crossings.map((x, i) => ({ k: `x${i}`, label: words.ties, title: "", text: x.text, md: x.text })),
    r.synthesis && { k: "synthesis", label: r.synthesis.name, title: "", text: r.synthesis.text, img: r.synthesis.img, md: md(head(r.synthesis.name, ""), r.synthesis.text) }, r.steps.length && { k: "steps", label: words.steps, title: "", text: r.steps.join(" "), md: [head(words.steps, ""), r.steps.map((x) => `- ${x}`).join("\n")].join("\n\n") }].filter(Boolean) as Block[];
  return [{ k: "cards", title: words.cards, blocks: r.cards.map((c, i) => ({ k: `c${i}`, label: c.pos, title: c.name, text: say(c), img: c.img, md: md(head(c.pos, c.name), say(c), c.tip ? [{ label: words.steps, text: c.tip }] : []) })) }, { k: "whole", title: words.whole, blocks: whole }].filter((g) => g.blocks.length);
}
