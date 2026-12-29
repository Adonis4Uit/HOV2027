/**
 * The phone and tablet menu (hamburger, below 1280 px): its entries with sub-menus, its look, its opening effects and
 * the blocks around the entries. Edited in Admin › Menus › Phone menu (settings key `mobile_menu`). No server imports
 * here: the menu itself and the dashboard editor both use it. The computer menu is `nav` (lib/site-structure.ts).
 */
import type { IconName } from "@/components/icons/Icon";
import { HEADER_FONTS, fontOf } from "./header-style";
import type { L, Label } from "./site-structure";
import { VENUS_GROUPS, VENUS_MAIN } from "./venus-world";

export type MMItem = {
  id: string; href: string; key?: string; label?: Label; icon?: IconName; iconUrl?: string; visible: boolean; shopOnly?: boolean;
  /** Sub-menu open the first time a visitor sees it. */ start?: boolean;
  /** Own size (px) and colour; empty = like the others. */ size?: number; color?: string;
  children?: MMItem[];
};

/** Opening of the whole menu. «fade» is how the menu always opened. */
export const MM_OPEN = ["fade", "curtain", "slide", "iris", "unfold", "mist"] as const;
/** Opening of a sub-menu. */
export const MM_SUB = ["ease", "cascade", "fold", "side", "bloom"] as const;
/** What the symbol at the left does when its entry opens. */
export const MM_ICON = ["none", "spin", "flip", "pulse", "swing", "glow"] as const;
export const MM_BLOCKS = ["prefs", "installTop", "search", "tree", "account", "hovapp", "extra", "navChoice", "install", "footnote"] as const;
export const MM_BG = ["theme", "noir", "plum", "blush"] as const;
export type MMOpen = (typeof MM_OPEN)[number];
export type MMSub = (typeof MM_SUB)[number];
export type MMIcon = (typeof MM_ICON)[number];
export type MMBlock = (typeof MM_BLOCKS)[number];

export type MMText = { font: string; size: number; weight: number; tracking: number; upper: boolean; italic: boolean; color: string };
export type MobileMenuCfg = {
  /** «tree» = own entries with sub-menus; «classic» = the entries of the computer menu one after the other, then the categories. */
  mode: "tree" | "classic";
  tree: MMItem[];
  /** Effects switched on: with more than one, each opening takes the next. */
  open: MMOpen[]; openMs: number;
  sub: MMSub[]; subMs: number;
  icon: MMIcon; iconMs: number;
  /** Opening one entry closes the others. */
  single: boolean;
  /** Find the sub-menus as each visitor left them. */
  remember: boolean;
  main: MMText; child: MMText;
  /** Space above and below each entry (px). */
  padMain: number; padChild: number;
  padX: number;
  columns: 1 | 2;
  align: "left" | "center";
  icons: boolean; childIcons: boolean; iconSize: number; iconShape: "circle" | "square" | "none";
  numerals: boolean; lines: boolean; arrow: "chevron" | "plus";
  bg: (typeof MM_BG)[number];
  blocks: { id: MMBlock; on: boolean }[];
  /** Own small line at the very bottom (empty = the site's). */
  footnote: Label;
};

const l = (pl: string, en: string, it: string): Label => ({ pl, en, it });
const c = (href: string, icon: IconName, label: Label, extra: Partial<MMItem> = {}): MMItem => ({ id: href.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home", href, icon, label, visible: true, ...extra });
const m = (id: string, href: string, icon: IconName, label: Label, children: MMItem[], extra: Partial<MMItem> = {}): MMItem => ({ id, href, icon, label, visible: true, children, ...extra });

/** Venus and dressing first, then the shop, then the sky (owner's request, 23/12/2026). */
export const MM_TREE_DEFAULT: MMItem[] = [
  // The whole world of Venus (lib/venus-world.ts): her main pages, then sub-menus that open inside (Venus Lab, play, sky, account).
  m("venus", "/venus", "venus", l("Wenus", "Venus", "Venere"), [
    ...VENUS_MAIN.map((x) => c(x.href, x.icon, x.label)),
    ...VENUS_GROUPS.map((g) => m(g.id, g.href, g.icon, g.label, g.items.map((x) => c(x.href, x.icon, x.label, x.shopOnly ? { shopOnly: true } : {})))),
  ], { start: true }),
  m("style", "/looks", "heart", l("Styl i kolory", "Style and colours", "Stile e colori"), [
    c("/start", "star", l("Od czego zacząć?", "Where do I begin?", "Da dove comincio?")),
    c("/looks", "atelier", l("Stylizacje", "Looks", "I look")),
    c("/shop/colours", "eye", l("Kolory na Tobie", "Colours on you", "I colori su di te"), { shopOnly: true }),
    c("/wardrobe", "shop", l("Szafa Wenus", "The Venus wardrobe", "Il guardaroba di Venere")),
    c("/fitting", "camera", l("Przymierzalnia 3D", "3D fitting room", "Camerino 3D")),
    c("/scanner", "search", l("Skaner", "Scanner", "Scanner")),
    c("/date-night", "moon", l("Na randkę", "Date night", "Per l'appuntamento")),
    c("/care", "drops", l("Pielęgnacja tkanin", "Fabric care", "Cura dei tessuti")),
    c("/care/stains", "water", l("Pierwsza pomoc na plamy", "First aid for stains", "Pronto soccorso macchie")),
  ]),
  m("shop", "/shop", "shop", l("Butik", "Shop", "Shop"), [
    c("/shop", "shop", l("Wszystkie rzeczy", "All pieces", "Tutti i capi")),
    c("/drops", "drops", l("Dropy", "Drops", "Drop")),
    c("/gifts", "gift", l("Znajdź prezent", "Find a gift", "Trova un regalo")),
    c("/gifts/voucher", "tarot", l("Bon z kartą", "Voucher with a card", "Buono con una carta")),
    c("/for-you", "gift", l("Podaruj stronę", "Give a page", "Regala una pagina")),
    c("/auctions", "chart", l("Aukcje", "Auctions", "Aste")),
    c("/trade-in", "bag", l("Oddaj rzecz", "Trade in", "Dai indietro un capo")),
    c("/shop/month", "star", l("Rzecz miesiąca", "The piece of the month", "Il capo del mese"), { shopOnly: true }),
    c("/shop/sold", "sold", l("Już sprzedane", "Already sold", "Già venduti")),
  ], { shopOnly: true }),
  m("astrology", "/astrology", "star", l("Astrologia", "Astrology", "Astrologia"), [
    c("/astrology", "star", l("Niebo dziś", "The sky today", "Il cielo di oggi")),
    c("/horoscope", "moon", l("Horoskop miesiąca", "Horoscope of the month", "Oroscopo del mese")),
    c("/astrology/planets", "sun", l("Planety", "The planets", "I pianeti")),
    c("/astrology/houses", "globe", l("Domy", "The houses", "Le case")),
    c("/astrology/calendar", "star", l("Najlepsze dni", "Best days", "Giorni migliori")),
    c("/astrology/together", "heart", l("We dwoje", "The two of you", "In due")),
    c("/astrology/tonight", "moon", l("Co widać dziś wieczorem", "Tonight's sky", "Il cielo di stasera")),
    c("/astrology/jupiter", "star", l("Twój Jowisz w tym roku", "Your Jupiter this year", "Il tuo Giove quest'anno")),
    c("/astrology/sun-rising", "sun", l("Słońce i Ascendent", "Sun and Ascendant", "Sole e Ascendente")),
    c("/astrology/chart", "star", l("Karta urodzenia", "Birth chart", "Carta natale")),
    c("/astrology/chart/couture", "venus", l("Karta Couture", "Chart Couture", "Carta Couture")),
    c("/astrology/ruler", "ascendant", l("Twoja planeta przewodnia", "Your ruling planet", "Il tuo pianeta guida")),
    c("/astrology/hour", "clock", l("Nie znam godziny urodzenia", "I do not know my time of birth", "Non so a che ora sono nato")),
    c("/astrology/degree", "sun", l("Stopień Twojego Słońca", "The degree of your Sun", "Il grado del tuo Sole")),
    c("/astrology/moons", "moon", l("Kto Cię uspokaja, a kto rozpala", "Who calms you, who sets you alight", "Chi ti calma e chi ti accende")),
    c("/astrology/retrograde", "star", l("Planety retrogradne", "Planets in retrograde", "I pianeti retrogradi")),
    c("/astrology/month", "sun", l("Twój miesiąc na jednej stronie", "Your month on one page", "Il tuo mese in una pagina")),
    c("/astrology/evening", "moon", l("Strona na wieczór", "The page of the evening", "La pagina della sera")),
    c("/astrology/generations", "users", l("Niebo pokoleń", "The skies of the generations", "I cieli delle generazioni")),
    c("/astrology/home-away", "star", l("Planety w domu i w podróży", "Planets at home and away", "Pianeti a casa e in viaggio")),
    c("/astrology/year-house", "sun", l("Dom Twojego roku", "The house of your year", "La casa del tuo anno")),
    c("/astrology/moon-return", "moon", l("Powrót Twojego Księżyca", "Your lunar return", "Il tuo ritorno lunare")),
    c("/astrology/world", "globe", l("Twoja mapa świata", "Your map of the world", "La tua mappa del mondo")),
    c("/astrology/hours", "venus", l("Godziny planet", "The hours of the planets", "Le ore dei pianeti")),
    c("/astrology/empty-houses", "globe", l("Puste domy", "The empty houses", "Le case vuote")),
    c("/astrology/sidereal", "venus", l("Wenus syderyczna (Indie)", "Sidereal Venus (India)", "Venere siderale (India)")),
    c("/astrology/diary", "journal", l("Dziennik tranzytów", "The diary of transits", "Il diario dei transiti")),
    c("/astrology/moon", "moon", l("Twój Księżyc", "Your Moon", "La tua Luna")),
    c("/astrology/returns", "venus", l("Powroty Wenus i Saturna", "Venus and Saturn return", "I ritorni di Venere e Saturno")),
    c("/astrology/mars", "star", l("Twój Mars", "Your Mars", "Il tuo Marte")),
    c("/astrology/mercury", "journal", l("Twój Merkury", "Your Mercury", "Il tuo Mercurio")),
    c("/astrology/life-line", "star", l("Linia Twojego życia", "The line of your life", "La linea della tua vita")),
    c("/astrology/one-line", "moon", l("Niebo w jednym zdaniu", "The sky in one line", "Il cielo in una riga")),
    c("/astrology/lilith", "moon", l("Lilith i Chiron", "Lilith and Chiron", "Lilith e Chirone")),
    c("/astrology/star-map", "star", l("Mapa gwiazd", "Star map", "Mappa delle stelle")),
    c("/astrology/chinese", "star", l("Chiński zodiak", "Chinese zodiac", "Zodiaco cinese")),
    c("/astrology/flower", "gift", l("Kwiat miesiąca", "Flower of the month", "Il fiore del mese")),
    c("/astrology/pet", "heart", l("Horoskop zwierzaka", "The chart of your pet", "Il tema del tuo animale")),
    c("/astrology/glossary", "journal", l("Słowniczek", "Glossary", "Glossario")),
  ]),
  m("matrix", "/matrix", "matrix", l("Matryca", "Matrix", "Matrice"), [
    c("/matrix", "matrix", l("Twoja matryca", "Your matrix", "La tua matrice")),
    c("/matrix/couture", "matrix", l("Matryca Couture", "Matrix Couture", "Matrice Couture")),
    c("/matrix/five", "matrix", l("Matryca w pięciu zdaniach", "The matrix in five sentences", "La matrice in cinque frasi")),
    c("/consultations", "matrix", l("Stylistka i konsultacje", "Stylist and consultations", "Stilista e consulenze")),
    c("/matrix/complete", "matrix", l("Pełna Matryca", "The whole Matrix", "La Matrice completa")),
    c("/matrix/programs", "matrix", l("Programy Matrycy", "The programs of the Matrix", "I programmi della Matrice")),
    c("/matrix/year-code", "matrix", l("Kod Twojego roku", "The code of your year", "Il codice del tuo anno")),
    c("/matrix/style", "matrix", l("Styl Twojego arkanum", "The style of your arcanum", "Lo stile del tuo arcano")),
    c("/matrix/letter", "matrix", l("List od Twojego arkanu", "A letter from your arcanum", "La lettera del tuo arcano")),
    c("/matrix/aloud", "matrix", l("Matryca, która mówi", "The Matrix that speaks", "La Matrice che parla")),
    c("/matrix/plain", "matrix", l("Portret charakteru, bez magii", "A portrait of character, without magic", "Un ritratto del carattere, senza magia")),
    c("/matrix/people", "matrix", l("Rozpoznaj arkan w ludziach", "Recognise an arcanum in people", "Riconoscere un arcano nelle persone")),
    c("/matrix/wear", "matrix", l("Matryca na wieszaku", "The Matrix on a hanger", "La Matrice sulla gruccia")),
    c("/matrix/project", "matrix", l("Matryca projektu", "The Matrix of a project", "La Matrice di un progetto")),
    c("/matrix/three", "matrix", l("Trzy języki jednej osoby", "Three languages of one person", "Tre lingue della stessa persona")),
    c("/matrix/days", "matrix", l("Dwadzieścia dwa dni z Matrycą", "Twenty-two days with the Matrix", "Ventidue giorni con la Matrice")),
    c("/matrix/deep", "matrix", l("Matryca do głębi", "The Matrix in depth", "La Matrice fino in fondo")),
    c("/matrix#months", "star", l("Dwanaście miesięcy przed Tobą", "The twelve months ahead", "I dodici mesi davanti a te")),
    c("/matrix/energy", "sun", l("Energie 1–22", "Energies 1–22", "Energie 1–22")),
  ]),
  m("numerology", "/numerology", "numerology", l("Numerologia", "Numerology", "Numerologia"), [
    c("/numerology", "numerology", l("Twoje liczby", "Your numbers", "I tuoi numeri")),
    c("/numerology/couture", "numerology", l("Numerologia Couture", "Numerology Couture", "Numerologia Couture")),
    c("/numerology/nine", "numerology", l("Wstęga dziewięciu lat", "The ribbon of nine years", "Il nastro dei nove anni")),
    c("/numerology/hour", "numerology", l("Godzina urodzenia w liczbach", "The hour of birth, in numbers", "L'ora di nascita, in numeri")),
    c("/numerology/missing", "numerology", l("Brakująca liczba do noszenia", "The missing number, to wear", "Il numero che manca, da indossare")),
    c("/numerology/agenda", "numerology", l("Agenda Twojego roku", "The agenda of your year", "L'agenda del tuo anno")),
    c("/numerology/two", "numerology", l("Dwoje, dwanaście miesięcy", "Two people, twelve months", "In due, dodici mesi")),
    c("/numerology/past", "numerology", l("Lata, które się rymują", "Years that rhyme", "Anni che fanno rima")),
    c("/numerology/week", "numerology", l("Tydzień w liczbach", "The week in numbers", "La settimana in numeri")),
    c("/numerology/dreams", "numerology", l("Liczba ze snu", "A number from a dream", "Un numero visto in sogno")),
    c("/numerology/family", "numerology", l("Liczby rodziny", "The numbers of a family", "I numeri della famiglia")),
    c("/numerology/baby", "numerology", l("Imię dla dziecka", "A name for a baby", "Un nome per chi nasce")),
    c("/numerology/chart", "numerology", l("Karta liczb", "The number chart", "La carta dei numeri")),
    c("/numerology/course", "journal", l("Kurs w siedmiu lekcjach", "Course in seven lessons", "Corso in sette lezioni")),
    c("/numerology/diary", "star", l("Liczby, które za Tobą chodzą", "The numbers that follow you", "I numeri che ti seguono")),
    c("/numerology/day-when", "star", l("Liczba dnia, w którym…", "The number of the day when…", "Il numero del giorno in cui…")),
    c("/tarot/answers", "tarot", l("Moja talia odpowiedzi", "My deck of answers", "Il mio mazzo delle risposte")),
    c("/tarot/images", "eye", l("Wybierz oczami", "Choose with your eyes", "Scegli con gli occhi")),
    c("/matrix/family", "matrix", l("Matryca rodziny", "The family matrix", "La matrice di famiglia")),
    c("/numerology/home", "numerology", l("Liczba Twojego domu", "The number of your home", "Il numero della tua casa")),
    c("/numbers", "search", l("Znaczenie liczb", "Meaning of numbers", "Significato dei numeri")),
  ]),
  m("tarot", "/tarot", "tarot", l("Tarot", "Tarot", "Tarocchi"), [
    c("/tarot", "tarot", l("Czytelnia tarota", "The reading room", "La sala di lettura")),
    c("/tarot/couture", "tarot", l("Tarot Couture", "Tarot Couture", "Tarot Couture")),
    c("/tarot/library", "journal", l("Biblioteka tarota", "Tarot library", "Biblioteca dei tarocchi")),
    c("/tarot/live", "users", l("Stół na żywo", "The live table", "Il tavolo dal vivo")),
    c("/tarot/season", "star", l("Rozkład na porę roku", "The spread of the season", "La stesa della stagione")),
    c("/tarot/after", "journal", l("Sprawdziło się?", "Did it come true?", "Com'è andata?")),
    c("/tarot/buy", "bag", l("Kupić czy nie?", "Buy it or not?", "Lo compro o no?")),
    c("/tarot/year", "star", l("Dwanaście kart, dwanaście miesięcy", "Twelve cards, twelve months", "Dodici carte, dodici mesi")),
    c("/tarot/court", "users", l("Dwory to ludzie", "Courts are people", "Le corti sono persone")),
    c("/tarot/notebook", "journal", l("Mój zeszyt kart", "My card notebook", "Il mio quaderno delle carte")),
    c("/tarot/match", "tarot", l("Talia podobna do Ciebie", "The deck that resembles you", "Il mazzo che ti somiglia")),
    c("/tarot/desk-card", "tarot", l("Karta na biurko", "A card for your desk", "La carta da scrivania")),
    c("/tarot/week", "tarot", l("Rozkład tygodnia", "The spread of the week", "La stesa della settimana")),
    c("/tarot/ages", "tarot", l("Jedna karta, trzy epoki", "One card, three ages", "Una carta, tre epoche")),
    c("/tarot/pairs", "tarot", l("Pary kart", "Pairs of cards", "Le coppie di carte")),
    c("/tarot/decks", "tarot", l("Talie", "The decks", "I mazzi")),
    c("/tarot/memories", "tarot", l("Karta i fotografia", "A card, a photograph", "Una carta, una fotografia")),
    c("/tarot/fool", "journal", l("Dwadzieścia jeden pytań Głupca", "The Fool's twenty-one questions", "Le ventuno domande del Matto")),
    c("/my-book", "reading", l("Moja książka", "My book", "Il mio libro")),
    c("/tarot/you", "star", l("Twoje karty", "Your cards", "Le tue carte")),
  ]),
  m("readings", "/readings", "reading", l("Odczyty", "Readings", "Letture"), [
    c("/readings", "reading", l("Pogłębione odczyty", "In-depth readings", "Letture approfondite")),
    c("/reports", "journal", l("Raporty HOV", "HOV reports", "Report di HOV")),
    c("/calculators", "calculator", l("Kalkulatory", "Calculators", "Calcolatori")),
  ]),
  m("house", "/about", "atelier", l("House of Venus", "House of Venus", "House of Venus"), [
    c("/about", "heart", l("O nas", "About us", "Chi siamo")),
    c("/about/manifesto", "venus", l("Manifest", "The manifesto", "Il manifesto")),
    c("/atelier", "atelier", l("Atelier", "Atelier", "Atelier")),
    c("/journal", "journal", l("Journal", "Journal", "Journal")),
    c("/journal/paths", "arrow", l("Ścieżki czytania", "Reading paths", "Percorsi di lettura")),
    c("/journal/words", "reading", l("Dlaczego to słowo", "Why this word", "Il perché di una parola")),
    c("/journal/houses", "atelier", l("Dziesięć domów, dziesięć historii", "Ten houses, ten stories", "Dieci case, dieci storie")),
    c("/journal/letters", "mail", l("Listy klientek", "Letters from clients", "Le lettere delle clienti")),
    c("/journal/labels", "search", l("Słownik metek", "The dictionary of labels", "Il dizionario delle etichette")),
    c("/journal/ask", "edit", l("Zapytaj redakcję", "Ask the editors", "Chiedi alla redazione")),
    c("/journal/loved", "heart", l("Zapisane przez inne", "Saved by the others", "Salvati dalle altre")),
    c("/journal/vintage", "search", l("Vintage blisko Ciebie", "Vintage near you", "Vintage vicino a te")),
    c("/zine", "reading", l("Zin", "Zine", "Zine")),
    c("/social", "social", l("Social", "Social", "Social")),
    c("/salon", "users", l("Salon", "The salon", "Salotto")),
    c("/salon/question", "star", l("Pytanie tygodnia", "The question of the week", "La domanda della settimana")),
    c("/salon/books", "journal", l("Klub książki Wenus", "The Venus book club", "Il club del libro di Venere")),
    c("/help", "mail", l("Pomoc", "Help", "Aiuto")),
  ]),
  m("extra", "/extra", "plus", l("Extra", "Extra", "Extra"), []),
];

export const MM_DEFAULT: MobileMenuCfg = {
  mode: "tree",
  tree: MM_TREE_DEFAULT,
  open: ["fade"], openMs: 500,
  sub: ["cascade"], subMs: 420,
  icon: "spin", iconMs: 700,
  single: true, remember: false,
  main: { font: "bodoni", size: 30, weight: 400, tracking: 0, upper: false, italic: false, color: "" },
  child: { font: "site", size: 14, weight: 400, tracking: 0.01, upper: false, italic: false, color: "" },
  padMain: 13, padChild: 10, padX: 24,
  columns: 1, align: "left",
  icons: true, childIcons: true, iconSize: 42, iconShape: "circle",
  numerals: false, lines: true, arrow: "chevron",
  bg: "theme",
  blocks: MM_BLOCKS.map((id) => ({ id, on: id !== "extra" })),
  footnote: {},
};

const num = (v: unknown, d: number, lo: number, hi: number) => (v !== null && v !== "" && Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : d);
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const one = <T,>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
const some = <T,>(v: unknown, list: readonly T[], d: T[]): T[] => { const x = Array.isArray(v) ? list.filter((k) => v.includes(k)) : []; return x.length ? x : d; };
const colour = (v: unknown) => (typeof v === "string" && /^#[0-9a-f]{3,8}$/i.test(v.trim()) ? v.trim() : "");
const label = (v: unknown): Label => { const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>, r: Label = {}; for (const k of ["pl", "en", "it"] as L[]) if (typeof o[k] === "string" && (o[k] as string).trim()) r[k] = (o[k] as string).slice(0, 120); return r; };
const obj = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>;

function item(v: unknown, depth: number, seen: Set<string>): MMItem | null {
  const o = obj(v), href = typeof o.href === "string" ? o.href.trim().slice(0, 300) : "";
  if (!/^(\/(?!\/)|https:\/\/|#)/.test(href)) return null;
  let id = (typeof o.id === "string" && o.id.replace(/[^\w-]/g, "").slice(0, 60)) || "item";
  while (seen.has(`${depth}:${id}`)) id += "x";
  seen.add(`${depth}:${id}`);
  // Three levels: an entry, its sub-menu, and a sub-menu inside it. `world` (saved in place of the children) = the whole world of Venus, always up to date.
  const kids = depth === 0 && o.world === true ? MM_TREE_DEFAULT[0]!.children! : depth < 2 && Array.isArray(o.children) ? (o.children.slice(0, 40).map((x) => item(x, depth + 1, seen)).filter(Boolean) as MMItem[]) : [];
  return {
    id, href, label: label(o.label), visible: o.visible !== false,
    ...(typeof o.key === "string" ? { key: o.key.slice(0, 40) } : {}), ...(typeof o.icon === "string" ? { icon: o.icon.slice(0, 30) as IconName } : {}),
    ...(typeof o.iconUrl === "string" && /^(https:\/\/|\/)[^\s"'<>()]+$/.test(o.iconUrl) ? { iconUrl: o.iconUrl } : {}),
    ...(o.shopOnly === true ? { shopOnly: true } : {}), ...(o.start === true ? { start: true } : {}),
    ...(o.size ? { size: num(o.size, 0, 9, 60) } : {}), ...(colour(o.color) ? { color: colour(o.color) } : {}),
    ...(kids.length ? { children: kids } : {}),
  };
}
const text = (v: unknown, d: MMText): MMText => { const o = obj(v); return { font: HEADER_FONTS.some((f) => f.id === o.font) ? (o.font as string) : d.font, size: num(o.size, d.size, 9, 60), weight: num(o.weight, d.weight, 100, 900), tracking: num(o.tracking, d.tracking, -0.05, 0.6), upper: bool(o.upper, d.upper), italic: bool(o.italic, d.italic), color: colour(o.color) }; };

export function normalizeMobileMenu(v: unknown): MobileMenuCfg {
  const o = obj(v), D = MM_DEFAULT, seen = new Set<string>();
  const tree = Array.isArray(o.tree) ? (o.tree.slice(0, 40).map((x) => item(x, 0, seen)).filter(Boolean) as MMItem[]) : [];
  const given = Array.isArray(o.blocks) ? o.blocks.map(obj).filter((b, i, a) => (MM_BLOCKS as readonly unknown[]).includes(b.id) && a.findIndex((x) => x.id === b.id) === i) : [];
  // The entries can never be switched off: a menu without entries would lock visitors out.
  const blocks = [...given.map((b) => ({ id: b.id as MMBlock, on: b.id === "tree" || b.on !== false })), ...D.blocks.filter((b) => !given.some((g) => g.id === b.id))];
  return {
    mode: one(o.mode, ["tree", "classic"] as const, D.mode), tree: tree.length ? tree : D.tree,
    open: some(o.open, MM_OPEN, D.open), openMs: num(o.openMs, D.openMs, 150, 1500),
    sub: some(o.sub, MM_SUB, D.sub), subMs: num(o.subMs, D.subMs, 150, 1500),
    icon: one(o.icon, MM_ICON, D.icon), iconMs: num(o.iconMs, D.iconMs, 150, 2000),
    single: bool(o.single, D.single), remember: bool(o.remember, D.remember),
    main: text(o.main, D.main), child: text(o.child, D.child),
    padMain: num(o.padMain, D.padMain, 4, 32), padChild: num(o.padChild, D.padChild, 4, 28), padX: num(o.padX, D.padX, 10, 48),
    columns: Number(o.columns) === 2 ? 2 : 1, align: one(o.align, ["left", "center"] as const, D.align),
    icons: bool(o.icons, D.icons), childIcons: bool(o.childIcons, D.childIcons), iconSize: num(o.iconSize, D.iconSize, 24, 64), iconShape: one(o.iconShape, ["circle", "square", "none"] as const, D.iconShape),
    numerals: bool(o.numerals, D.numerals), lines: bool(o.lines, D.lines), arrow: one(o.arrow, ["chevron", "plus"] as const, D.arrow),
    bg: one(o.bg, MM_BG, D.bg), blocks, footnote: label(o.footnote),
  };
}

/** The entries as shown: labels in one language, hidden and switched-off pages left out. */
export type MMRow = { id: string; href: string; label: string; icon?: IconName; iconUrl?: string; start?: boolean; size?: number; color?: string; children: MMRow[] };
export function resolveTree(tree: MMItem[], locale: string, allowed: (x: MMItem) => boolean, tr?: (k: string) => string): MMRow[] {
  const name = (x: MMItem) => x.label?.[locale as L]?.trim() || (x.key && tr ? tr(x.key) : "") || x.label?.en || x.label?.pl || x.href;
  const row = (x: MMItem): MMRow => ({ id: x.id, href: x.href, label: name(x), icon: x.icon, iconUrl: x.iconUrl, start: x.start, size: x.size, color: x.color, children: tidy(x.children ?? []) });
  /** Entries to draw at one level. A group without anything left inside disappears; with a single thing left it becomes that thing. */
  const tidy = (list: MMItem[]): MMRow[] => list.filter((x) => x.visible !== false && ((x.children?.length ?? 0) > 0 ? shopOk(x) : allowed(x))).flatMap((x) => { const r = row(x); if (!x.children?.length) return [r]; if (!r.children.some((k) => k.href === r.href) && allowed(x) && r.children.length) r.children = [{ ...r, id: `${r.id}-own`, size: undefined, color: undefined, children: [] }, ...r.children]; return r.children.length > 1 ? [r] : r.children; });
  const shopOk = (x: MMItem) => allowed({ ...x, href: "/" });
  return tree.filter((x) => x.visible !== false && allowed(x)).map(row).map((r) => {
    // Only its own page inside: no sub-menu needed. Otherwise the entry's page is always in its sub-menu.
    if (r.children.length === 1 && r.children[0]!.href === r.href) return { ...r, children: [] };
    if (r.children.length && !r.children.some((k) => k.href === r.href)) return { ...r, children: [{ ...r, id: `${r.id}-own`, size: undefined, color: undefined, children: [] }, ...r.children] };
    return r;
  });
}

/** Stylesheet of the chosen fonts (null when only the site's own are used). */
export function mobileMenuFonts(s: MobileMenuCfg): string | null {
  const fams = [...new Set([s.main.font, s.child.font])].map((id) => fontOf(id).google).filter(Boolean);
  return fams.length ? `/api/gfonts/css?${fams.map((f) => `family=${f}`).join("&")}&display=swap` : null;
}
const txt = (p: string, t: MMText): Record<string, string> => ({
  [`--${p}-f`]: fontOf(t.font).family, [`--${p}-s`]: `${t.size}px`, [`--${p}-w`]: String(t.weight), [`--${p}-t`]: `${t.tracking}em`,
  [`--${p}-u`]: t.upper ? "uppercase" : "none", [`--${p}-i`]: t.italic ? "italic" : "normal", [`--${p}-c`]: t.color || (p === "mc" ? "color-mix(in srgb,currentColor 72%,transparent)" : "inherit"),
});
/** CSS variables read by the `.hov-mt` rules in globals.css. */
export const mobileMenuVars = (s: MobileMenuCfg): Record<string, string> => ({
  ...txt("mm", s.main), ...txt("mc", s.child), "--mm-py": `${s.padMain}px`, "--mc-py": `${s.padChild}px`, "--mm-px": `${s.padX}px`,
  "--mm-ic": `${s.iconSize}px`, "--mm-open": `${s.openMs}ms`, "--mm-sub": `${s.subMs}ms`, "--mm-icon": `${s.iconMs}ms`,
});
