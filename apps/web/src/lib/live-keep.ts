/** H2 (N102): what to keep of a reading once the table is closed: three sentences of the text itself and one small gesture. Nothing is written by a machine: the sentences are chosen, the gesture comes from the family of the cards. */
import type { SheetRound } from "./live-sheet";
import type { Lang } from "./tarot";

type T3 = Record<Lang, string>; const t = (pl: string, en: string, it: string): T3 => ({ pl, en, it });
export type Family = "major" | "cups" | "wands" | "pentacles" | "swords";
const family = (n: number): Family => (n <= 22 ? "major" : n <= 36 ? "cups" : n <= 50 ? "wands" : n <= 64 ? "pentacles" : "swords");
export const GESTURES: Record<Family, T3[]> = {
  major: [
    t("Zapisz jedno zdanie z tego czytania na kartce i połóż ją tam, gdzie rano sięgasz po klucze.", "Write one sentence of this reading on a piece of paper and leave it where you reach for your keys in the morning.", "Scrivi una frase di questa lettura su un foglietto e lascialo dove la mattina prendi le chiavi."),
    t("Przez tydzień nie opowiadaj o tej sprawie nikomu. Sprawdź, co myślisz, gdy nikt nie komentuje.", "For a week, don't tell anybody about this matter. See what you think when nobody comments.", "Per una settimana non parlarne con nessuno. Guarda che cosa pensi quando nessuno commenta."),
    t("Zrób dziś jedną rzecz do samego końca, nawet małą. Potem usiądź i nic nie zaczynaj.", "Finish one thing today, right to the end, even a small one. Then sit down and start nothing.", "Oggi finisci una cosa fino in fondo, anche piccola. Poi siediti e non cominciare altro."),
  ],
  cups: [
    t("Napisz do osoby, o której była mowa, dwa zdania bez żadnej prośby.", "Send two sentences to the person you spoke about, asking for nothing.", "Manda due frasi alla persona di cui si è parlato, senza chiedere niente."),
    t("Dziś wieczorem wypij coś ciepłego bez telefonu i zapytaj siebie, co czujesz, zanim zapytasz, co robić.", "Tonight have something warm to drink without your phone, and ask what you feel before asking what to do.", "Stasera bevi qualcosa di caldo senza telefono e chiediti che cosa senti, prima di chiederti che cosa fare."),
    t("Załóż coś miękkiego w kolorze, który lubisz tylko Ty.", "Wear something soft, in a colour that only you like.", "Metti qualcosa di morbido, in un colore che piace solo a te."),
  ],
  wands: [
    t("Zrób pierwszy krok jeszcze dziś, ale taki, który zajmie dziesięć minut.", "Take the first step today, but one that lasts ten minutes.", "Fai il primo passo oggi, ma uno che duri dieci minuti."),
    t("Wyjdź na szybki spacer. Decyzję podejmij dopiero po powrocie.", "Go for a brisk walk. Decide only when you are back.", "Esci a camminare a passo svelto. Decidi solo al ritorno."),
    t("Załóż jedną rzecz, w której dobrze się poruszasz, i zacznij od najtrudniejszego telefonu.", "Wear one thing you move well in, and start with the hardest phone call.", "Metti un capo in cui ti muovi bene e comincia dalla telefonata più difficile."),
  ],
  pentacles: [
    t("Policz: ile to kosztuje, ile zajmie i kto może pomóc. Trzy liczby na jednej kartce.", "Count it: what it costs, how long it takes, who can help. Three lines on one page.", "Fai i conti: quanto costa, quanto dura, chi può aiutare. Tre righe su un foglio."),
    t("Uporządkuj jedną szufladę. Ręce często znajdują odpowiedź wcześniej niż głowa.", "Tidy one drawer. Hands often find the answer before the head does.", "Metti in ordine un cassetto. Spesso le mani trovano la risposta prima della testa."),
    t("Zapisz w kalendarzu jedną datę i trzymaj się jej jak umowy.", "Put one date in your calendar and treat it like a contract.", "Segna una data in calendario e trattala come un contratto."),
  ],
  swords: [
    t("Zapisz to, czego nie mówisz głośno. Nie wysyłaj. Przeczytaj jutro.", "Write down what you are not saying out loud. Don't send it. Read it tomorrow.", "Scrivi quello che non dici ad alta voce. Non mandarlo. Rileggilo domani."),
    t("Zadaj jedno proste pytanie osobie, która zna odpowiedź, zamiast dalej zgadywać.", "Ask one plain question to whoever knows the answer, instead of guessing on.", "Fai una domanda semplice a chi conosce la risposta, invece di continuare a immaginare."),
    t("Dziś wieczorem żadnych rozmów o tej sprawie po dziewiątej. Sen też jest decyzją.", "Tonight, no talk about this after nine. Sleep is a decision too.", "Stasera niente discorsi su questa cosa dopo le nove. Anche dormire è una decisione."),
  ],
};

const cut = (s: string) => s.replace(/\*\*|__|\[|\]\([^)]*\)/g, "").replace(/\s+/g, " ").split(/(?<=[.!…])\s+(?=[\p{Lu}„«"“])/u).map((x) => x.trim()).filter((x) => x.length >= 38 && x.length <= 210 && !/\?["”»]?$/.test(x) && /[.!…]["”»]?$/.test(x));
/** One sentence of the answer, one of what the cards say together, one of the card with most words; always as they were written. */
export function threeOf(rounds: SheetRound[]): string[] {
  const parts = rounds.flatMap((r) => r.parts).filter((p) => p.paras.length), last = parts.filter((p) => p.last), cards = parts.filter((p) => p.kind === "card"), text = parts.filter((p) => p.kind === "text" && !p.last), out: string[] = [];
  const take = (ps: typeof parts, from: "first" | "last") => { for (const p of ps) { const s = cut(p.paras.join(" ")), x = (from === "last" ? [...s].reverse() : s).find((y) => !out.includes(y)); if (x) { out.push(x); return; } } };
  take([...cards].sort((a, b) => b.paras.join("").length - a.paras.join("").length), "first"); take(text, "first"); take([...last].reverse(), "last");
  for (let i = 0; out.length < 3 && i < 4; i++) take([...last, ...text, ...cards], i % 2 ? "last" : "first");
  return out.slice(0, 3);
}
/** The gesture belongs to the family met most often; which of the three depends on the cards, so the same reading always gives the same one. */
export function gestureOf(rounds: SheetRound[]): T3 | null {
  const cards = rounds.at(-1)?.cards ?? []; if (!cards.length) return null;
  const n = new Map<Family, number>(); for (const c of cards) { const f = family(c.n); n.set(f, (n.get(f) ?? 0) + (f === "major" ? 0.8 : 1)); }
  const f = [...n].sort((a, b) => b[1] - a[1])[0]![0], list = GESTURES[f]; return list[cards.reduce((s, c) => s + c.n + (c.rev ? 1 : 0), 0) % list.length]!;
}
