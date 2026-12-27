/**
 * N95: texts ready to be sent, built for this very reading: from the card, the place it has, the question, the cards beside it. No AI: our own words, put together.
 * Used only by whoever reads at the live table (the sheet of the card and the writing at full screen).
 */
import type { Reading } from "@/components/tarot-room/kit";
import type { About } from "@/lib/live-phrases";

type G = "pl" | "en" | "it";
export type CardSheetData = {
  kw: string[]; /** Its heart in a few words: upright, reversed. */ core: [string, string] | null; up: string; rev: string; /** Reversed: turned inwards, in a lower voice. */ ways: [string, string];
  love: [string, string]; work: [string, string]; money: [string, string]; self: string; tip: string; keep: string; element: "water" | "fire" | "earth" | "air" | null; bright: number; signs: { name: string; text: string }[];
};
export type IdeaKind = "brief" | "asked" | "beside" | "step" | "gentle" | "open" | "whole" | "one" | "again" | "pair" | "story" | "answer" | "answerStep" | "steps" | "time" | "keep";
export type Idea = { k: IdeaKind; text: string; /** The title of a chapter, or the two cards. */ of?: string };
type S = Record<G, string>;
const s = (pl: string, en: string, it: string): S => ({ pl, en, it });

const REV = s("w odwróceniu", "reversed", "al rovescio");
const BRIEF: S[] = [
  s("Na miejscu „{place}” leży {card}: {core}.", "In the place “{place}” lies {card}: {core}.", "Nel posto «{place}» c'è {card}: {core}."),
  s("{card}, miejsce „{place}”. W kilku słowach: {core}.", "{card}, in the place “{place}”. In a few words: {core}.", "{card}, nel posto «{place}». In poche parole: {core}."),
  s("Popatrzmy na „{place}”. Tu leży {card}, a jej sedno to {core}.", "Let us look at “{place}”. Here lies {card}, and at its heart there is {core}.", "Guardiamo «{place}». Qui c'è {card}, e al centro c'è {core}."),
];
const BACK: S[] = [
  s("Wróćmy do Twojego pytania.", "Let us go back to your question.", "Torniamo alla tua domanda."),
  s("Pytasz: „{q}”. Ta karta mówi tak:", "You ask: “{q}”. This card says:", "Chiedi: «{q}». Questa carta dice così:"),
];
const ON: Partial<Record<About, S>> = { love: s("Spójrzmy na miłość.", "Let us look at love.", "Guardiamo l'amore."), family: s("Spójrzmy na bliskich.", "Let us look at the people close to you.", "Guardiamo le persone vicine."), work: s("Spójrzmy na pracę.", "Let us look at work.", "Guardiamo il lavoro."), money: s("Spójrzmy na pieniądze.", "Let us look at money.", "Guardiamo i soldi."), self: s("Spójrzmy na Ciebie.", "Let us look at you.", "Guardiamo te.") };
const STEP: S[] = [
  s("Mały krok na początek.", "One small step to begin with.", "Un piccolo passo per cominciare."),
  s("Co możesz z tym zrobić już teraz?", "What can you do with it right now?", "Che cosa puoi farne già adesso?"),
];
const GENTLE: S[] = [
  s("Ta karta często budzi więcej lęku, niż na to zasługuje. Nie zapowiada nieszczęścia.", "This card often frightens more than it deserves. It does not announce a misfortune.", "Questa carta spaventa spesso più di quanto meriti. Non annuncia una disgrazia."),
  s("Wiem, że ten obraz może zaniepokoić. Mówi jednak o zmianie, nie o karze.", "I know this picture can be unsettling. It speaks of a change, though, not of a punishment.", "So che questa immagine può inquietare. Parla però di un cambiamento, non di una punizione."),
];
const OPEN: S[] = [
  s("Zanim powiem więcej: co przychodzi Ci do głowy, gdy na nią patrzysz?", "Before I say more: what came to your mind the moment you saw it?", "Prima di dirti altro: che cosa ti è venuto in mente appena l'hai vista?"),
  s("Czy jest w Twoim życiu coś, co tu rozpoznajesz?", "Is there something in your life that you recognise here?", "C'è qualcosa della tua vita che riconosci qui?"),
  s("Gdyby ta karta była osobą, kim by dla Ciebie była?", "If this card were a person, who would it be for you?", "Se questa carta fosse una persona, chi sarebbe per te?"),
];
const CLOSE = s("Pierwszy krok może być mały.", "The first step can be a small one.", "Il primo passo può essere piccolo.");

const fill = (x: string, v: Record<string, string>) => x.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");
const plain = (x: string) => x.replace(/^#+\s*/gm, "").replace(/\*\*/g, "").replace(/[ \t]+/g, " ").trim();
/** Pieces one after the other, without saying a sentence twice. */
export const join = (...a: (string | null | undefined | false)[]) => { const out: string[] = []; for (const x of a) { const p = plain(x || ""); if (p && !out.some((o) => o.includes(p) || p.includes(o))) out.push(p); } return out.join(" "); };
const pick = <A,>(a: A[], seed: number) => a[((seed % a.length) + a.length) % a.length]!;

/** For one card. `seed` turns the same content into other sentences («another version»). */
export function cardIdeas(o: { lang: G; card: string; rev: boolean; place: string; q: string; about: About | null; /** What the place adds. */ here: string; near: string; pairs: { a: string; b: string; text: string }[]; hard: boolean; d: CardSheetData; seed: number }): Idea[] {
  const { d, lang: g } = o, r = o.rev ? 1 : 0, mean = o.rev ? d.rev : d.up, core = d.core?.[r], card = `${o.card}${o.rev ? `, ${REV[g]}` : ""}`, topic = o.about === "love" || o.about === "family" ? d.love[r] : o.about === "work" ? d.work[r] : o.about === "money" ? d.money[r] : o.about === "self" ? d.self : "";
  const brief = core ? join(fill(pick(BRIEF, o.seed)[g], { place: o.place, card, core }), o.here) : join(`${card}. ${mean}`, o.here), short = o.q.length > 0 && o.q.length <= 90, back = o.q ? pick(short ? BACK : BACK.slice(0, 1), o.seed)[g] : (o.about && ON[o.about]?.[g]) || "", asked = topic || mean, step = join(pick(STEP, o.seed)[g], d.tip);
  const out: Idea[] = [{ k: "brief", text: brief }, { k: "asked", text: join(fill(back, { q: o.q }), asked, topic ? "" : o.here) }];
  if (o.near || o.pairs[0]) out.push({ k: "beside", text: join(o.near, ...o.pairs.slice(0, 2).map((p) => `${p.a} + ${p.b}: ${p.text}`)) });
  if (d.tip) out.push({ k: "step", text: join(core ? `${card}: ${core}.` : mean, step, d.keep) });
  if (o.hard && !o.rev) out.push({ k: "gentle", text: join(pick(GENTLE, o.seed)[g], mean, d.keep) });
  if (o.rev) out.push({ k: "gentle", text: join(`${card}.`, d.ways[o.seed % 2]!, d.tip) });
  out.push({ k: "open", text: pick(OPEN, o.seed)[g] }, { k: "whole", text: [brief, join(mean, topic), step].map(plain).filter(Boolean).join("\n\n") });
  return out.filter((x) => x.text);
}

/** For the cards together. */
export function togetherIdeas(r: Reading): Idea[] {
  const pairs = r.pairs.slice(0, 4), out: Idea[] = [{ k: "one", text: plain(r.short?.text ?? "") }, { k: "again", text: join(r.tiesText, ...r.crossings.slice(0, 3).map((x) => x.text)) }, ...pairs.map((p) => ({ k: "pair" as const, of: `${p.a} + ${p.b}`, text: plain(p.text) })), ...r.whole.map((c) => ({ k: "story" as const, of: c.title, text: c.text.map(plain).join("\n\n") }))];
  return out.filter((x, i) => x.text && out.findIndex((y) => y.text === x.text) === i);
}
/** For the final answer. */
/** «This or that?» cannot be answered with «rather yes». */
const twoWays = (q: string) => /\s(o|oppure|or|czy|albo|lub)\s/i.test(q) && !/\b(s[iì] o no|yes or no|tak czy nie)\b/i.test(q);
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
export function finalIdeas(r: Reading, g: G, keep: string, q = ""): Idea[] {
  const short = plain(r.short?.text ?? ""), a = (twoWays(q) && short) || plain(r.answer?.text ?? "") || short, steps = r.steps.map(plain).filter(Boolean), out: Idea[] = [{ k: "answer", text: a }, { k: "answerStep", text: [join(a, r.synthesis?.text), steps[0] ? join(CLOSE[g], steps[0]) : ""].filter(Boolean).join("\n\n") }, { k: "steps", text: steps.map((x, i) => `${i + 1}. ${x}`).join("\n") }, { k: "time", text: cap(plain(r.time ?? "")).replace(/([^.!?])$/, "$1.") }, { k: "keep", text: plain(keep) }];
  return out.filter((x, i) => x.text && out.findIndex((y) => y.text === x.text) === i);
}
