import type { SpreadPos } from "../spreads";
import type { Lang } from "../tarot";

/**
 * N88 (26/12): what the cards do to each other on the table. Elemental dignities (E40), the cards beyond the spread (E33 the one that jumps out, E34 the one that explains
 * another, E35 the last of the deck), the significator (E39), the two paths compared (E45). Texts of House of Venus; the cards themselves come from tarot-read.ts.
 */
type T = Record<Lang, string>;
const s = (pl: string, en: string, it: string): T => ({ pl, en, it });
export type Tie = "same" | "friend" | "foe" | "none";
export type ExtraKind = "jump" | "clear" | "under";

/** Fire and Air feed each other, so do Water and Earth. Fire and Water quench each other, so do Air and Earth. The other two pairs leave each other alone. */
export function tieOf(a: string, b: string): Tie {
  if (a === b) return "same";
  const k = [a, b].sort().join("-");
  return k === "air-fire" || k === "earth-water" ? "friend" : k === "fire-water" || k === "air-earth" ? "foe" : "none";
}
/** The cards that touch: side by side, one above the other, or crossed. Never on a diagonal. */
export function neighbours(pos: Pick<SpreadPos, "x" | "y">[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) { const dx = Math.abs(pos[i]!.x - pos[j]!.x), dy = Math.abs(pos[i]!.y - pos[j]!.y); if ((dx <= 1.25 && dy <= 0.6) || (dx <= 0.55 && dy <= 1.25)) out.push([i, j]); }
  return out;
}

export const TIE = {
  strong: [
    s("Obok: {a}. Bliskie żywioły, więc ta karta mówi głośniej.", "Beside it: {a}. Kindred elements: this card speaks louder.", "Accanto: {a}. Elementi affini: questa carta parla più forte."),
    s("Dobre sąsiedztwo: {a}. Możesz jej ufać bardziej niż innym.", "Good company: {a}. You can trust this one more than the others.", "In buona compagnia: {a}. Dalle più peso che alle altre."),
    s("Wsparcie z boku: {a}. To, co mówi ta karta, ma tu więcej siły.", "Support from the side: {a}. What this card says has more strength here.", "Sostegno dai lati: {a}. Quello che dice qui ha più forza."),
  ],
  weak: [
    s("Obok: {a}. Żywioły się gaszą: czytaj tę kartę o pół tonu ciszej.", "Beside it: {a}. The elements quench each other: read this card half a tone lower.", "Accanto: {a}. Gli elementi si spengono: leggi questa carta mezzo tono più piano."),
    s("Trudne sąsiedztwo: {a}. Ta karta potrzebuje czasu, żeby było ją słychać.", "Uneasy company: {a}. This card needs time to make itself heard.", "Vicinanza difficile: {a}. A questa carta serve tempo per farsi sentire."),
    s("Z boku: {a}. Nic tu nie jest tak mocne, jak wygląda.", "At its side: {a}. Nothing here is as strong as it looks.", "Di lato: {a}. Qui niente è forte come sembra."),
  ],
  sum: {
    good: s("Karty w większości sobie sprzyjają: to, co dobre, dostaje wsparcie z boku.", "Most of the cards help each other: what is good gets support from the side.", "Le carte per lo più si aiutano: quello che c'è di buono riceve sostegno dai lati."),
    bad: s("Karty przeszkadzają sobie nawzajem: żadna nie działa pełną siłą, ani dobra, ani trudna.", "The cards get in each other's way: none acts at full strength, neither the good nor the hard ones.", "Le carte si disturbano a vicenda: nessuna agisce a piena forza, né le buone né le difficili."),
    both: s("Część kart się wspiera, część się gasi. Zaufaj tym, które mają dobre sąsiedztwo.", "Some cards support each other, some quench each other. Trust the ones in good company.", "Alcune carte si sostengono, altre si spengono. Dai più peso a quelle in buona compagnia."),
  },
} as const;

/** The card that explains another: brighter, darker or the same way as the one it is asked about. */
export const CLEAR = {
  up: s("{b} rozjaśnia kartę {a}: sprawa ma lepsze wyjście, niż było widać.", "{b} brightens {a}: there is a better way out than it seemed.", "{b} schiarisce {a}: c'è un'uscita migliore di quella che si vedeva."),
  down: s("{b} dopowiada to, o czym {a} milczała: tu trzeba więcej uwagi.", "{b} says what {a} kept quiet: more care is needed here.", "{b} dice quello che {a} taceva: qui serve più attenzione."),
  same: s("{b} potwierdza kartę {a} i mówi to samo innymi słowami.", "{b} confirms {a} and says the same thing in other words.", "{b} conferma {a} e dice la stessa cosa con altre parole."),
} as const;

export const EXTRA: Record<Exclude<ExtraKind, "clear">, { name: T; hint: T; bright: T; mixed: T; hard: T }> = {
  jump: {
    name: s("Karta, która wyskoczyła", "The card that jumped out", "La carta saltata fuori"), hint: s("Nie chciała czekać na swoją kolej.", "It did not want to wait for its turn.", "Non ha voluto aspettare il suo turno."),
    bright: s("Wyskoczyła z dobrą wiadomością: miej ją przed oczami, czytając resztę.", "It jumped out with good news: keep it before your eyes while you read the rest.", "È saltata fuori con una buona notizia: tienila davanti agli occhi mentre leggi il resto."),
    mixed: s("Wyskoczyła, bo pytanie ma jeszcze drugą stronę. Sprawdź, czy pytasz o to, o co naprawdę Ci chodzi.", "It jumped out because the question has another side. Check whether you are asking about what really matters to you.", "È saltata fuori perché la domanda ha un altro lato. Guarda se stai chiedendo quello che ti sta davvero a cuore."),
    hard: s("Wyskoczyła jak ktoś, kto łapie za rękaw: najpierw zajmij się tym, potem całą resztą.", "It jumped out like someone tugging at your sleeve: see to this first, then to all the rest.", "È saltata fuori come chi ti tira per la manica: prima occupati di questo, poi di tutto il resto."),
  },
  under: {
    name: s("Karta na spodzie talii", "The card at the bottom of the deck", "La carta in fondo al mazzo"), hint: s("Leżała pod wszystkimi: cichy ton całego czytania.", "It lay under all the others: the quiet tone of the whole reading.", "Stava sotto tutte le altre: il tono silenzioso di tutta la lettura."),
    bright: s("Pod spodem jest więcej oparcia, niż pokazały karty na stole.", "Underneath there is more support than the cards on the table showed.", "Sotto c'è più sostegno di quello che hanno mostrato le carte sul tavolo."),
    mixed: s("Pod spodem coś się jeszcze układa. Wróć do tego pytania za dwa, trzy tygodnie.", "Underneath something is still settling. Come back to this question in two or three weeks.", "Sotto qualcosa si sta ancora assestando. Torna a questa domanda fra due o tre settimane."),
    hard: s("Pod spodem leży zmęczenie albo obawa, o której rozkład nie powiedział wprost. Nazwij ją, a całość zelżeje.", "Underneath lies a tiredness or a worry the spread did not say outright. Name it and the whole will grow lighter.", "Sotto c'è una stanchezza o un timore che la stesa non ha detto apertamente. Dagli un nome e tutto diventa più leggero."),
  },
};

export const ME = {
  has: s("Najbliżej Twojej karty są: {a}. To one mówią wprost o Tobie, reszta o okolicznościach.", "The closest to your card are: {a}. These speak directly about you, the rest about the circumstances.", "Le più vicine alla tua carta sono: {a}. Queste parlano direttamente di te, le altre delle circostanze."),
  no: s("Żadna karta nie ma Twojego żywiołu: rozkład mówi bardziej o sytuacji i o innych ludziach niż o Tobie.", "No card shares your element: the spread speaks more about the situation and other people than about you.", "Nessuna carta ha il tuo elemento: la stesa parla più della situazione e degli altri che di te."),
} as const;

export const DUO = {
  at: [s("Za miesiąc", "In a month", "Fra un mese"), s("Za pół roku", "In six months", "Fra sei mesi"), s("Za rok", "In a year", "Fra un anno")],
  a: s("lżej jest na drodze «{a}».", "it is lighter on the path «{a}».", "è più leggera la strada «{a}»."),
  eq: s("obie drogi ważą tyle samo.", "both paths weigh the same.", "le due strade pesano uguale."),
  end: {
    clear: s("W sumie karty chętniej idą drogą «{a}». Decyzja i tak należy do Ciebie.", "All in all the cards go more willingly along «{a}». The decision is still yours.", "Nel complesso le carte vanno più volentieri per «{a}». La decisione resta comunque tua."),
    cross: s("Drogi zamieniają się miejscami: «{a}» jest łatwiejsza na początku, «{b}» wygrywa z czasem. Zapytaj siebie, na co masz siłę.", "The paths change places: «{a}» is easier at first, «{b}» wins with time. Ask yourself what you have strength for.", "Le strade si scambiano di posto: «{a}» è più facile all'inizio, «{b}» vince con il tempo. Chiediti per che cosa hai forza."),
    even: s("Karty nie wskazują zwyciężczyni: obie drogi są dobre albo obie wymagają tyle samo. Wybierz tę, o której chętniej opowiadasz.", "The cards name no winner: both paths are good, or both ask the same of you. Choose the one you like talking about.", "Le carte non indicano una vincitrice: le due strade sono buone, o chiedono lo stesso. Scegli quella di cui parli più volentieri."),
  },
} as const;

/** The sentences that open a reading and answer the question. */
export const SAY = {
  open: { one: { pl: "Na stole leży {a}.", en: "On the table lies {a}.", it: "La carta sul tavolo: {a}." }, many: { pl: "Rozkład zaczyna się od karty {a} i dochodzi do karty {b}.", en: "The spread starts from {a} and reaches {b}.", it: "La stesa parte da {a} e arriva a {b}." } },
  answer: {
    when: { pl: "Kiedy? Karty mówią: {time}.", en: "When? The cards say: {time}.", it: "Quando? Le carte dicono: {time}." },
    who: { pl: "Szukaj osoby, którą opisuje karta {c}: {t}", en: "Look for the person described by {c}: {t}", it: "Cerca la persona descritta da {c}: {t}" },
    how: { pl: "Klucz podaje karta {c}. {t}", en: "The key is given by {c}. {t}", it: "La chiave la dà {c}. {t}" },
    why: { pl: "Źródło pokazuje karta {c}. {t}", en: "The source is shown by {c}. {t}", it: "L'origine la mostra {c}. {t}" },
    what: { pl: "Najwyraźniej mówi karta {c}. {t}", en: "The clearest voice is {c}. {t}", it: "La voce più chiara è {c}. {t}" },
    yesno: { pl: "{y} {t}", en: "{y} {t}", it: "{y} {t}" },
  },
};

/** F19 (26/12): the whole reading in one sentence. {c} = the card that leads it, {h} = its heart. */
export const SHORT: Record<"high" | "mid" | "low" | "but" | "knot", Record<Lang, string>[]> = {
  // The card that leads is itself hard: under good cards it is the one thing to mind, under the others the knot.
  but: [{ pl: "Prawie wszystko Ci sprzyja. Jedna karta prosi o uwagę, «{c}»: {h}.", en: "Almost everything is with you. One card asks for care, «{c}»: {h}.", it: "Quasi tutto è dalla tua parte. Una carta sola chiede attenzione, «{c}»: {h}." }],
  knot: [{ pl: "Węzeł do rozwiązania to «{c}»: {h}.", en: "The knot to untie is «{c}»: {h}.", it: "Il nodo da sciogliere è «{c}»: {h}." }, { pl: "Zacznij od tego, co pokazuje «{c}»: {h}.", en: "Begin with what «{c}» shows: {h}.", it: "Comincia da quello che mostra «{c}»: {h}." }],
  high: [{ pl: "Droga jest otwarta, a prowadzi ją karta «{c}»: {h}.", en: "The way is open, and «{c}» leads it: {h}.", it: "La strada è aperta, e la guida «{c}»: {h}." }, { pl: "Karty są po Twojej stronie. Najmocniej mówi «{c}»: {h}.", en: "The cards are on your side. «{c}» speaks loudest: {h}.", it: "Le carte sono dalla tua parte. Parla più forte «{c}»: {h}." }],
  mid: [{ pl: "Jeszcze nic nie jest przesądzone. Trzymaj się karty «{c}»: {h}.", en: "Nothing is settled yet. Hold on to «{c}»: {h}.", it: "Non c'è ancora niente di deciso. Tieniti a «{c}»: {h}." }, { pl: "Trochę światła, trochę cienia. Klucz ma «{c}»: {h}.", en: "Some light, some shade. «{c}» holds the key: {h}.", it: "Un po' di luce, un po' d'ombra. La chiave ce l'ha «{c}»: {h}." }],
  low: [{ pl: "Teraz jest pod górę. «{c}» pokazuje, od czego zacząć: {h}.", en: "It is uphill just now. «{c}» shows where to begin: {h}.", it: "Adesso è in salita. «{c}» mostra da dove cominciare: {h}." }, { pl: "To czas, żeby zwolnić. Posłuchaj karty «{c}»: {h}.", en: "It is a time to slow down. Listen to «{c}»: {h}.", it: "È il momento di rallentare. Ascolta «{c}»: {h}." }],
};
