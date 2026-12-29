import "server-only";
import { createPublicClient } from "../supabase/public";
import { ARCANA, type Lang } from "../tarot";
import { minorName, SUITS } from "./minor-kit";
import ARCS from "./arc-style.json";
import LORE from "./number-lore.json";
import { matrixDeep } from "./matrix-deep";
import { matrixMore } from "./matrix-points";
import { numberDeep } from "./number-deep";
import X from "./tarot-cross.json";
import { HISTORY, SYMBOLS, WORDS } from "./tarot-lore";
import { ROAD } from "./tarot-fool";
import { PLACE } from "./tarot-place";
import { SCHOOLS } from "./tarot-schools";
import { SIGNS } from "./tarot-signs";
import { SITUATIONS } from "./tarot-situations";
import { ASK_THEMES } from "./ask-help";
import { CLEAR, DUO, EXTRA, ME, SAY, SHORT, TIE } from "./tarot-ties";
import { CORE, KEEP, WHOLE } from "./tarot-whole";
import { FOLLOW, FOLLOW_SUIT, HOME, TWO } from "./tarot-you";

/**
 * N88 (26/12), E2 and E17: every sentence of the brain can be corrected. The chapters of cards, numbers, arcana and sky already had their drawer; here are the others
 * (places of a spread, pairs, elements, ranks, table, library). Each is a sheet `brain.<id>` in `site_content`, shown in Admin › Library of the readings.
 * The texts live in objects {pl,en,it}: the corrections are written over them, the originals are kept aside, so whoever reads the object reads the corrected text.
 */
type T = Record<Lang, string>;
const L: Lang[] = ["pl", "en", "it"], t = (pl: string, en: string, it: string): T => ({ pl, en, it });
export type BrainGroup = "table" | "pairs" | "number" | "book" | "matrix";
type Cell = { k: string; label: T; ref: T; base: T };
export type BrainSheet = { id: string; group: BrainGroup; name: T; cells: Cell[] };
const is3 = (x: unknown): x is T => !!x && typeof x === "object" && typeof (x as T).pl === "string" && typeof (x as T).en === "string" && typeof (x as T).it === "string";
const words = (s: string): T => t(s, s, s);

/** Every text under a node, with its path. */
function walk(x: unknown, path: string[], out: [string[], T][] = []) {
  if (is3(x)) out.push([path, x]);
  else if (Array.isArray(x)) x.forEach((v, i) => walk(v, [...path, String(i + 1)], out));
  else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) walk(v, [...path, k], out);
  return out;
}
const TONE = [t("jasna karta", "bright card", "carta luminosa"), t("karta pośrednia", "card in between", "carta intermedia"), t("trudna karta", "hard card", "carta difficile")];
const PLACES: Record<string, T> = {
  past: t("Miejsce: przeszłość", "Place: the past", "Posto: il passato"), now: t("Miejsce: teraz", "Place: now", "Posto: adesso"), block: t("Miejsce: przeszkoda", "Place: the obstacle", "Posto: l'ostacolo"), advice: t("Miejsce: rada", "Place: the advice", "Posto: il consiglio"),
  future: t("Miejsce: przyszłość", "Place: the future", "Posto: il futuro"), other: t("Miejsce: inni ludzie", "Place: other people", "Posto: le altre persone"), self: t("Miejsce: ja", "Place: myself", "Posto: io"),
};
const N = LORE as unknown as { pairs: Record<string, T>; lack: Record<string, T> };
const C = X as unknown as Record<string, unknown> & { pairs: Record<string, T> };

const DEEP_NAME: Record<string, T> = {
  mi: t("Pieniądze: jak przychodzą", "Money: how it comes", "Soldi: come arrivano"), mo: t("Pieniądze: gdzie uciekają", "Money: where it leaks", "Soldi: dove se ne vanno"), md: t("Pieniądze: krok", "Money: a step", "Soldi: un passo"),
  li: t("Miłość: czego szukasz", "Love: what you look for", "Amore: che cosa cerchi"), lo: t("Miłość: co zamyka", "Love: what closes", "Amore: che cosa chiude"), ld: t("Miłość: gest", "Love: a gesture", "Amore: un gesto"), pd: t("Cel: krok", "Purpose: a step", "Scopo: un passo"),
  ro: t("Praca: rola", "Work: the role", "Lavoro: il ruolo"), pa: t("Praca: rytm", "Work: the pace", "Lavoro: il ritmo"), bo: t("Praca: szef", "Work: the boss", "Lavoro: il capo"), wa: t("Czego chce", "What it wants", "Che cosa vuole"), fe: t("Czego się boi", "What it fears", "Che cosa teme"),
  kn: t("Węzeł", "The knot", "Il nodo"), un: t("Jak się rozwiązuje", "How it comes undone", "Come si scioglie"), mn: t("Miesiąc", "The month", "Il mese"), dy: t("Dzień", "The day", "Il giorno"), cy: t("Rok pary", "The year of a couple", "L'anno della coppia"), q: t("Pytanie", "The question", "La domanda"), sl: t("Znak światła", "Sign of light", "Segno di luce"), ss: t("Znak cienia", "Sign of shadow", "Segno d'ombra"),
};
const NUM_NAME: Record<string, T> = {
  day: t("Tydzień: dzień po dniu", "The week: day by day", "La settimana: giorno per giorno"), again: t("Liczba, która się powtarza", "A number that repeats", "Un numero che si ripete"), voice: t("Jak brzmi imię", "How a name sounds", "Come suona un nome"), elem: t("Żywioły liczb", "The elements of the numbers", "Gli elementi dei numeri"), esky: t("Żywioły: liczby i niebo", "Elements: numbers and sky", "Elementi: numeri e cielo"),
  past: t("Lata, które minęły", "The years behind", "Gli anni passati"), two: t("Miesiąc we dwoje: czego kto chce", "A month for two: what each wants", "Un mese in due: che cosa vuole ognuno"), tune: t("Miesiąc we dwoje: ton", "A month for two: the tone", "Un mese in due: il tono"),
  mat: t("Liczba dojrzałości", "Maturity number", "Numero della maturità"), phase: t("Wiek i dojrzałość", "Age and maturity", "Età e maturità"), debt: t("Liczby-zadania 13, 14, 16, 19", "The task numbers 13, 14, 16, 19", "I numeri compito 13, 14, 16, 19"), master: t("Liczby mistrzowskie", "Master numbers", "Numeri maestri"),
  first: t("Pierwsza litera imienia", "First letter of the name", "Prima lettera del nome"), vow: t("Pierwsza samogłoska", "First vowel", "Prima vocale"), work: t("Praca według liczby", "Work by number", "Lavoro secondo il numero"), cash: t("Pieniądze według liczby", "Money by number", "Soldi secondo il numero"), baby: t("Imię dla dziecka", "A name for a child", "Un nome per chi nasce"), fam: t("Liczby rodziny", "Numbers of the family", "Numeri della famiglia"),
  dream: t("Liczby w snach", "Numbers in dreams", "Numeri nei sogni"), form: t("Gdzie widać liczbę we śnie", "Where the number is seen in a dream", "Dove si vede il numero nel sogno"), link: t("Sen i Twoja data", "The dream and your date", "Il sogno e la tua data"), talk: t("Jak liczby rozmawiają", "How the numbers talk", "Come si parlano i numeri"), chief: t("Kto rozkazuje", "Who is in command", "Chi comanda"),
  sys: t("Pitagoras i Chaldejczycy", "Pythagoras and the Chaldeans", "Pitagora e Caldei"), cmp: t("Liczby złożone 10–52", "Compound numbers 10–52", "Numeri composti 10–52"), theme: t("Wspólne tematy trzech języków", "Themes shared by the three languages", "Temi comuni ai tre linguaggi"),
};

let all: BrainSheet[] | null = null;
export function brainSheets(): BrainSheet[] {
  if (all) return all;
  const out: BrainSheet[] = [], add = (id: string, group: BrainGroup, name: T, list: [string[], T][], label?: (p: string[]) => T) => { if (list.length) out.push({ id: `brain.${id}`, group, name, cells: list.map(([p, ref]) => ({ k: p.join("-"), label: label?.(p) ?? words(p.join(" · ")), ref, base: { ...ref } })) }); };
  for (const [p, rows] of Object.entries(PLACE)) add(`place-${p}`, "table", PLACES[p] ?? words(p), walk(rows, []), ([a, b]) => { const x = TONE[Number(a) - 1]!; return t(`${x.pl}, ${b}`, `${x.en}, ${b}`, `${x.it}, ${b}`); });
  add("elements", "table", t("Żywioły na stole", "The elements on the table", "Gli elementi sul tavolo"), [...walk(C.element, ["element"]), ...walk(C.mix, ["mix"]), ...walk(C.fabric, ["fabric"])]);
  add("ranks", "table", t("Liczby i dwór", "Numbers and court", "Numeri e corte"), [...walk(C.rank, ["rank"]), ...walk(C.court, ["court"]), ...walk(C.courtMany, ["court", "many"])]);
  add("mood", "table", t("Ton czytania", "The tone of the reading", "Il tono della lettura"), [...walk(C.tone, ["tone"]), ...walk(C.yes, ["yes"]), ...walk(C.major, ["major"]), ...walk(C.rev, ["reversed"])]);
  add("frame", "table", t("Początek i odpowiedź", "Opening and answer", "Apertura e risposta"), walk(SAY, []));
  // N90 (F18, F19): the questions proposed at the table, and the first layer of the reading.
  add("ask", "table", t("Pytania, które podpowiadamy", "The questions we suggest", "Le domande che proponiamo"), walk(ASK_THEMES.map((x) => x.ask.map((y) => y[1])), []), ([a, b]) => { const x = ASK_THEMES[Number(a) - 1]!; return words(`${x.id.replace("c-", "Couture: ")}, ${b}`); });
  add("short", "table", t("Czytanie w jednym zdaniu", "The reading in one sentence", "La lettura in una frase"), walk(SHORT, []), ([a, b]) => { const x: Record<string, T> = { high: t("jasny rozkład", "bright spread", "stesa luminosa"), mid: t("rozkład pośredni", "spread in between", "stesa intermedia"), low: t("trudny rozkład", "hard spread", "stesa difficile"), but: t("jasny rozkład, trudna karta", "bright spread, hard card", "stesa luminosa, carta difficile"), knot: t("trudna karta prowadzi", "a hard card leads", "guida una carta difficile") }; const y = x[a!]!; return t(`${y.pl}, ${b}`, `${y.en}, ${b}`, `${y.it}, ${b}`); });
  add("ties", "table", t("Karty, które sobie pomagają", "Cards that help each other", "Carte che si aiutano"), walk(TIE, []));
  add("extra", "table", t("Karty poza rozkładem", "Cards beyond the spread", "Carte oltre la stesa"), [...walk(EXTRA, []), ...walk(CLEAR, ["clear"]), ...walk(ME, ["me"])]);
  add("duo", "table", t("Dwie drogi w czasie", "Two paths in time", "Due strade nel tempo"), walk(DUO, []));
  // N91: the whole spread told in chapters.
  const WL: Record<string, T> = { general: t("Ogólnie", "In general", "In generale"), love: t("Miłość", "Love", "Amore"), work: t("Praca", "Work", "Lavoro"), money: t("Pieniądze", "Money", "Soldi"), self: t("O osobie", "The person", "La persona"), style: t("Styl", "Style", "Stile"), high: t("jasny rozkład", "bright spread", "stesa luminosa"), mid: t("rozkład pośredni", "spread in between", "stesa intermedia"), low: t("trudny rozkład", "hard spread", "stesa difficile"), fire: t("Ogień", "Fire", "Fuoco"), water: t("Woda", "Water", "Acqua"), air: t("Powietrze", "Air", "Aria"), earth: t("Ziemia", "Earth", "Terra"), up: t("coraz jaśniej", "growing brighter", "sempre più chiara"), down: t("coraz trudniej", "growing harder", "sempre più difficile"), good: t("dobrze do końca", "good throughout", "buona fino in fondo"), hard: t("trudno do końca", "hard throughout", "difficile fino in fondo"), sway: t("falami", "in waves", "a onde"), yesno: t("Czy…?", "Will it…?", "Sì o no?"), when: t("Kiedy?", "When?", "Quando?"), who: t("Kto?", "Who?", "Chi?"), how: t("Jak?", "How?", "Come?"), why: t("Dlaczego?", "Why?", "Perché?"), what: t("Co?", "What?", "Che cosa?") };
  const WW = (p: string[]) => { const x = p.map((k) => WL[k] ?? words(k)), j = (g: Lang) => x.map((y) => y[g]).join(", "); return t(j("pl"), j("en"), j("it")); };
  const CH: Record<string, T> = { mood: t("O co chodzi", "What it is about", "Di che cosa si tratta"), element: t("Przewaga żywiołu", "The prevailing element", "L'elemento che prevale"), arc: t("Kierunek", "The direction", "La direzione"), do: t("Co zrobić", "What to do", "Che cosa fare"), hold: t("Co hamuje", "What holds back", "Che cosa frena"), help: t("Co pomaga", "What helps", "Che cosa aiuta"), ask: t("Według pytania", "By the question", "Secondo la domanda"), say: t("Zdania, które łączą", "The sentences that join", "Le frasi che uniscono"), title: t("Tytuły", "Titles", "Titoli") };
  for (const [k, name] of Object.entries(CH)) add(`whole-${k}`, "table", t(`Cały rozkład: ${name.pl}`, `The whole spread: ${name.en}`, `Tutta la stesa: ${name.it}`), walk((WHOLE as unknown as Record<string, unknown>)[k], []), WW);
  add("whole-core", "table", t("Cały rozkład: sedno każdej karty", "The whole spread: the heart of each card", "Tutta la stesa: il cuore di ogni carta"), walk(CORE, []), ([a, b]) => { const x = b === "1" ? t("prosta", "upright", "dritta") : t("odwrócona", "reversed", "rovesciata"), w = Number(a) <= 22 ? ARCANA[Number(a) - 1]!.name : minorName(SUITS[Math.floor((Number(a) - 23) / 14)]!, ((Number(a) - 23) % 14) + 1); return t(`${w.pl}: ${x.pl}`, `${w.en}: ${x.en}`, `${w.it}: ${x.it}`); });
  add("whole-keep", "table", t("Cały rozkład: zdanie do zabrania", "The whole spread: the sentence to take away", "Tutta la stesa: la frase da portare con te"), walk(KEEP, []), ([a]) => ARCANA[Number(a) - 1]!.name);
  const nm = (n: number) => ARCANA[n - 1]!.name;
  for (let a = 1; a < 22; a++) add(`pairs-${a}`, "pairs", nm(a), Object.entries(C.pairs).filter(([k]) => Number(k.split("-")[0]) === a).map(([k, v]) => [[k], v]), ([k]) => { const b = nm(Number(k!.split("-")[1])); return t(`+ ${b.pl}`, `+ ${b.en}`, `+ ${b.it}`); });
  for (let a = 1; a <= 9; a++) add(`numpairs-${a}`, "number", t(`Liczba ${a} z innymi`, `Number ${a} with the others`, `Il ${a} con gli altri numeri`), Object.entries(N.pairs).filter(([k]) => Number(k.split("-")[0]) === a).map(([k, v]) => [[k], v]), ([k]) => words(k!.replace("-", " + ")));
  add("lack", "number", t("Liczby, których brakuje albo jest za dużo", "Numbers missing or repeated", "Numeri che mancano o si ripetono"), walk(N.lack, []), ([k]) => (k![0] === "m" ? t(`Brak ${k!.slice(1)}`, `No ${k!.slice(1)}`, `Manca il ${k!.slice(1)}`) : t(`Dużo ${k!.slice(1)}`, `Many ${k!.slice(1)}`, `Tanti ${k!.slice(1)}`)));
  const book = (id: string, name: T, rows: object[]) => add(id, "book", name, walk(rows, []));
  book("symbols", t("Symbole na kartach", "Symbols on the cards", "Simboli sulle carte"), SYMBOLS); book("history", t("Historia tarota", "History of tarot", "Storia dei tarocchi"), HISTORY); book("glossary", t("Słownik tarota", "Tarot glossary", "Glossario dei tarocchi"), WORDS);
  // N88 (E38–E57): the pages around the cards.
  const part = (x: string | undefined) => ({ m: t("Marsylia", "Marseilles", "Marsiglia"), e: t("Talia angielska 1909", "English deck of 1909", "Mazzo inglese del 1909"), name: t("Sytuacja", "Situation", "Situazione"), look: t("Inne słowa do szukania", "Other words to search", "Altre parole per la ricerca"), do: t("Co zrobić", "What to do", "Che cosa fare") })[x ?? ""] ?? words(x ?? ""), with3 = (a: T, b: T) => t(`${a.pl}: ${b.pl}`, `${a.en}: ${b.en}`, `${a.it}: ${b.it}`), arc = (n: string | undefined) => (Number(n) >= 1 && Number(n) <= 22 ? nm(Number(n)) : words(n ?? ""));
  add("signs", "book", t("Małe znaki na kartach", "Small signs on the cards", "Piccoli segni sulle carte"), walk(SIGNS, []), ([a, b]) => with3(SIGNS[Number(a) - 1]!.name, b === "name" ? t("nazwa", "name", "nome") : t("tekst", "text", "testo")));
  add("schools", "book", t("Trzy szkoły", "Three schools", "Tre scuole"), walk(SCHOOLS, []), ([a, b]) => with3(arc(a), part(b)));
  add("situations", "book", t("Słownik sytuacji", "Dictionary of situations", "Dizionario delle situazioni"), walk(SITUATIONS, []), ([a, b, c]) => with3(SITUATIONS[Number(a) - 1]!.name, b === "cards" ? t(`karta ${c}`, `card ${c}`, `carta ${c}`) : part(b)));
  add("fool", "book", t("Pytania Głupca", "Questions of the Fool", "Domande del Matto"), walk(ROAD, []), ([a, b]) => with3(arc(a), [t("scena", "scene", "scena"), t("pytanie", "question", "domanda"), t("podpowiedź", "hint", "spunto")][Number(b) - 1]!));
  add("you", "book", t("Twoje karty", "Your cards", "Le tue carte"), [...walk(TWO, ["two"]), ...walk(HOME, ["home"])]);
  add("follow", "book", t("Karta, która wraca", "The card that keeps coming back", "La carta che ti insegue"), [...walk(FOLLOW, ["card"]), ...walk(FOLLOW_SUIT, ["suit"])], ([a, b, c]) => with3(a === "card" ? arc(b) : words(b!), c === "1" ? t("dlaczego", "why", "perché") : t("co zrobić", "what to do", "che cosa fare")));
  // N89 (E59–E100): the Matrix and the numbers to the bottom.
  for (let n = 1; n <= 22; n++) add(`deep-${n}`, "matrix", nm(n), walk(matrixDeep.arc[n], []), ([a, b]) => (b ? with3(DEEP_NAME[a!] ?? words(a!), words(b)) : (DEEP_NAME[a!] ?? words(a!))));
  const MORE_NAME: Record<string, T> = { fav: t("Miesiąc: czemu sprzyja", "Month: what it favours", "Mese: che cosa favorisce"), wait: t("Miesiąc: co może poczekać", "Month: what can wait", "Mese: che cosa rimandare"), win: t("Projekt: na czym zarabia", "Project: how it earns", "Progetto: come guadagna"), risk: t("Projekt: co go męczy", "Project: what wears it out", "Progetto: che cosa lo consuma"), move: t("Projekt: jeden ruch", "Project: one move", "Progetto: una mossa") };
  for (const [k, name] of Object.entries(MORE_NAME)) add(`more-${k}`, "matrix", name, Object.entries(matrixMore).map(([n, v]) => [[n], v[k]!]), ([n]) => nm(Number(n)));
  add("deep-say", "matrix", t("Zdania, które łączą", "The sentences that join", "Le frasi che uniscono"), walk(matrixDeep.say, []));
  add("deep-days", "matrix", t("Dwadzieścia dwa dni", "Twenty-two days", "Ventidue giorni"), walk(matrixDeep.days, []), ([a, b]) => with3(t(`Dzień ${a}`, `Day ${a}`, `Giorno ${a}`), b === "t" ? t("tytuł", "title", "titolo") : t("zadanie", "task", "compito")));
  // N103: the style of the arcana, the codes of the years and the programs.
  const STY = ARCS as unknown as { arc: Record<string, object>; year: Record<string, object>; prog: { k: number[]; n: T }[] }, STYLE_NAME: Record<string, T> = {
    w: t("Trzy słowa", "Three words", "Tre parole"), l: t("Myśl stylu", "The idea of the style", "L'idea dello stile"), p: t("Kolor", "Colour", "Colore"), pat: t("Wzory", "Patterns", "Fantasie"), fab: t("Tkaniny", "Fabrics", "Tessuti"), clo: t("Ubrania", "Clothes", "Capi"), jew: t("Biżuteria", "Jewellery", "Gioielli"),
    bag: t("Torebki", "Bags", "Borse"), sho: t("Buty", "Shoes", "Scarpe"), wat: t("Zegarek", "Watch", "Orologio"), mak: t("Makijaż", "Make-up", "Trucco"), hai: t("Włosy", "Hair", "Capelli"), yes: t("Nosić", "To wear", "Da indossare"), no: t("Unikać", "To avoid", "Da evitare"), top: t("Dziesięć rzeczy", "Ten pieces", "Dieci capi"), o: t("Okazja", "Occasion", "Occasione"),
  };
  for (let n = 1; n <= 22; n++) add(`style-${n}`, "matrix", with3(t("Styl", "Style", "Stile"), nm(n)), walk(STY.arc[n], []), ([a, b]) => (b ? with3(STYLE_NAME[a!] ?? words(a!), words(b)) : (STYLE_NAME[a!] ?? words(a!))));
  add("style-year", "matrix", t("Kod roku", "The code of the year", "Il codice dell'anno"), walk(STY.year, []), ([a, b]) => with3(nm(Number(a)), b === "a" ? t("co się dzieje", "what happens", "che cosa succede") : t("co zostaje", "what it leaves", "che cosa lascia")));
  add("style-prog", "matrix", t("Programy Matrycy", "The programs of the Matrix", "I programmi della Matrice"), walk(STY.prog, []), ([a, b]) => with3(words(STY.prog[Number(a) - 1]!.k.join("-")), ({ n: t("nazwa", "name", "nome"), p: t("w świetle", "in the light", "in luce"), m: t("w cieniu", "in the shadow", "in ombra") } as Record<string, T>)[b!] ?? words(b!)));
  for (const [k, name] of Object.entries(NUM_NAME)) add(`num-${k}`, "number", name, walk(numberDeep[k], []));
  return (all = out);
}

let at = 0, going: Promise<void> | null = null;
/** Writes the corrections of the dashboard over the texts. Asked for before every reading; it looks at the database at most three times a minute. */
export function brainFix(now = false): Promise<void> {
  if (!now && Date.now() - at < 20_000) return Promise.resolve();
  return (going ??= (async () => {
    try {
      const { data, error } = await createPublicClient().from("site_content").select("key, value").like("key", "brain.%");
      if (error) return;
      const p = new Map((data ?? []).map((r) => [String(r.key), (r.value ?? {}) as Record<string, Partial<T>>]));
      for (const s of brainSheets()) { const x = p.get(s.id); for (const c of s.cells) for (const g of L) c.ref[g] = x?.[c.k]?.[g]?.trim() || c.base[g]; }
      at = Date.now();
    } catch { at = Date.now() - 10_000; } finally { going = null; }
  })());
}
