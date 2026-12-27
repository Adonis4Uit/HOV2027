/** N96 (G1): a reading of the live table as a film: the cards turn over one by one and the words come in the order they were said. No imports besides types. */
import type { SheetRound } from "./live-sheet";

/** What the database keeps of the conversation: side (h client, g second person, r reader), card, round, words, second, mark. */
export type FilmLine = { s: "h" | "g" | "r"; c?: number; r?: number; b: string; at: number; m?: string };
export type FilmScene = { k: "open" | "turn" | "say" | "ask" | "end"; round: number; /** Which card. */ p?: number; text?: string; place?: string; name?: string; /** When it begins, and how long it lasts (seconds). */ at: number; for: number };
const reading = (s: string) => Math.min(26, 2.2 + s.length / 15);

export function filmOf(rounds: SheetRound[], raw: unknown, turned: (number | undefined)[][]): FilmScene[] {
  const lines = (Array.isArray(raw) ? raw : []).filter((x) => x && typeof (x as FilmLine).b === "string") as FilmLine[], out: Omit<FilmScene, "at">[] = [];
  rounds.forEach((r, i) => {
    const place = new Map(r.parts.filter((x) => x.kind === "card").map((x) => [x.p, x])), title = r.q || r.parts.find((x) => x.kind === "quote")?.title;
    out.push({ k: "open", round: i, text: title, for: title ? reading(title) : 1.6 });
    const own = lines.filter((x) => (x.r ?? 0) === i), label = (p: number) => ({ p, place: place.get(p)?.place, name: place.get(p)?.name ?? r.cards.find((c) => c.p === p)?.name });
    if (own.some((x) => x.s === "r")) {
      // As it happened: every card when it was turned, every line when it was written.
      const all = [...r.cards.map((c, n) => ({ at: turned[i]?.[n] ?? 0, n: n - 100, x: { k: "turn" as const, round: i, ...label(c.p), for: 1.7 } })), ...own.map((l, n) => ({ at: l.at, n, x: { k: l.s === "r" ? ("say" as const) : ("ask" as const), round: i, text: l.b, ...(l.c !== undefined && l.c < 100 ? label(l.c) : {}), for: reading(l.b) } }))];
      all.sort((a, b) => a.at - b.at || a.n - b.n).forEach((e) => out.push(e.x));
    } else {
      // Older readings kept only the text: card, then its words.
      for (const x of r.parts) {
        if (x.kind === "card") { out.push({ k: "turn", round: i, p: x.p, place: x.place, name: x.name, for: 1.7 }); x.paras.forEach((t) => out.push({ k: "say", round: i, p: x.p, place: x.place, name: x.name, text: t, for: reading(t) })); }
        else if (x.kind === "text") x.paras.forEach((t, n) => out.push({ k: x.last ? "end" : "say", round: i, text: t, name: n ? undefined : x.title || undefined, for: reading(t) }));
      }
    }
  });
  let at = 0; return out.map((x) => { const y = { ...x, at }; at += x.for; return y; });
}
export const filmLength = (f: FilmScene[]) => { const l = f.at(-1); return l ? l.at + l.for : 0; };
