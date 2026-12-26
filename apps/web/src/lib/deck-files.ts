import { SUIT, SUITS, type Suit } from "./minor";
import { ARCANA } from "./tarot";

/** E9 (26/12/2026): a deck from a ZIP. Reads the pictures in the browser and recognises each card from its name. Card numbers: 1–22 majors (22 = the Fool), then cups, wands, pentacles, swords. */
export type DeckPic = { name: string; blob: Blob };
const PIC = /\.(jpe?g|png|webp)$/i;
/** The pictures of a ZIP, opened in the browser: nothing leaves the computer. */
export async function zipPictures(file: Blob): Promise<DeckPic[]> {
  const b = new Uint8Array(await file.arrayBuffer()), v = new DataView(b.buffer), out: DeckPic[] = []; let e = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 66_000); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("zip");
  let at = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n > 0 && at + 46 <= b.length && v.getUint32(at, true) === 0x02014b50 && out.length < 400; n--) {
    const how = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), nl = v.getUint16(at + 28, true), xl = v.getUint16(at + 30, true), cl = v.getUint16(at + 32, true), off = v.getUint32(at + 42, true), name = new TextDecoder().decode(b.subarray(at + 46, at + 46 + nl));
    at += 46 + nl + xl + cl;
    if (!PIC.test(name) || /(^|\/)(__MACOSX|\.)/.test(name)) continue;
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), raw = b.slice(start, start + size), type = /png$/i.test(name) ? "image/png" : /webp$/i.test(name) ? "image/webp" : "image/jpeg";
    if (how === 0) out.push({ name, blob: new Blob([raw], { type }) });
    else if (how === 8) out.push({ name, blob: new Blob([await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()], { type }) });
  }
  return out;
}

export const plain = (s: string) => s.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const SUIT_WORDS: Record<Suit, string> = { cups: "cups cup chalices chalice hearts kielichy kielichow kielich puchary pucharow coppe coppa", wands: "wands wand rods rod staves staffs clubs batons bulawy bulaw bulawa rozdzki rozdzek laski kije bastoni bastone", pentacles: "pentacles pentacle coins coin disks disk discs diamonds denary denarow denar monety monet pentakle denari denaro pentacoli", swords: "swords sword spades miecze mieczy miecz spade spada" };
const RANK_WORDS = ["ace as asso", "two dwojka dwa due", "three trojka trzy tre", "four czworka cztery quattro", "five piatka piec cinque", "six szostka szesc sei", "seven siodemka siedem sette", "eight osemka osiem otto", "nine dziewiatka dziewiec nove", "ten dziesiatka dziesiec dieci", "page knave valet jack princess paz giermek fante", "knight prince rycerz cavaliere cavallo", "queen krolowa regina", "king krol re"];
const ROMAN = ["", "i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii", "xiii", "xiv", "xv", "xvi", "xvii", "xviii", "xix", "xx", "xxi"];
/** Other names a major may carry in a file. «death», «sun»… come from the names of the site. */
const MAJOR_MORE: Record<number, string> = { 1: "magus|juggler|bagatto|mago", 2: "priestess|papess|papessa|sacerdotessa|kaplanka", 3: "empress|imperatrice|cesarzowa", 4: "emperor|imperatore|cesarz", 5: "hierophant|pope|papa|kaplan|papiez", 6: "lover|lovers|innamorati|amanti|kochankowie", 7: "chariot|carro|rydwan", 8: "justice|giustizia|sprawiedliwosc", 9: "hermit|eremita|pustelnik", 10: "wheel|fortune|ruota|kolo", 11: "strength|force|forza|moc|sila", 12: "hanged|appeso|wisielec", 13: "death|morte|smierc", 14: "temperance|temperanza|umiarkowanie", 15: "devil|diavolo|diabel", 16: "tower|torre|wieza", 17: "star|stars|stella|stelle|gwiazda", 18: "moon|luna|ksiezyc", 19: "sun|sole|slonce", 20: "judgement|judgment|giudizio|sad", 21: "world|mondo|swiat|universe", 22: "fool|matto|folle|glupiec" };
const MAJOR_TAG = /^(major|majors|maj|m|trump|trumps|arcana|arcano|arcani|arcanum|arkana|arkan|wielkie|maggiori|maggiore|ma|ar)$/;
export type DeckRule = { /** What the pure numbers 22–77 mean. */ suits: Suit[]; /** Number 8 is Strength (English decks) or Justice (Marseille). */ eight: "strength" | "justice" };
export const RULE: DeckRule = { suits: ["wands", "cups", "swords", "pentacles"], eight: "strength" };
export const cardNo = (s: Suit, r: number) => 22 + SUITS.indexOf(s) * 14 + r;
const major = (k: number, r: DeckRule) => (k === 0 ? 22 : r.eight === "strength" && k === 8 ? 11 : r.eight === "strength" && k === 11 ? 8 : k);
let byName: [string, number][] | null = null;
const names = () => (byName ??= [...ARCANA.flatMap((a) => [a.name.pl, a.name.en, a.name.it].map((x): [string, number] => [plain(x).replace(/^(the|il|lo|la|l|gli|i) /, ""), a.n])), ...Object.entries(MAJOR_MORE).flatMap(([n, w]) => w.split("|").map((x): [string, number] => [x, Number(n)]))].sort((a, b) => b[0].length - a[0].length));

/** The card a file name speaks of: 1–78, «back», «cover», or null when it cannot be told. `sure` is false when only a bare number said it. */
export function cardOf(path: string, rule: DeckRule = RULE): { card: number | "back" | "cover"; sure: boolean } | null {
  const file = plain(path.replace(PIC, "").split("/").pop()!.replace(/([a-z])(\d)/gi, "$1 $2").replace(/(\d)([a-z])/gi, "$1 $2")), dir = plain(path.split("/").slice(0, -1).join(" ")), w = file.split(" "), has = (list: string, x: string[]) => x.some((t) => list.split(" ").includes(t));
  if (/\b(back|backs|rewers|koszulka|retro|dorso|verso)\b/.test(file)) return { card: "back", sure: true };
  if (/\b(cover|okladka|copertina|box)\b/.test(file)) return { card: "cover", sure: true };
  const num = w.map(Number).find((n) => Number.isInteger(n) && n >= 0 && n <= 78), roman = w.map((x) => ROMAN.indexOf(x)).find((x) => x > 0);
  const letter = w.length <= 3 ? SUITS.find((s) => w.includes(s[0]!)) ?? (w.includes("d") ? "pentacles" : undefined) : undefined, suit = SUITS.find((s) => has(SUIT_WORDS[s], w)) ?? SUITS.find((s) => has(SUIT_WORDS[s], dir.split(" "))), s = suit ?? (num !== undefined && num >= 1 && num <= 14 ? letter : undefined);
  if (s) { const i = RANK_WORDS.findIndex((x) => has(x, w)); if (i >= 0) return { card: cardNo(s, i + 1), sure: true }; const r = num ?? roman; if (r !== undefined && r >= 1 && r <= 14) return { card: cardNo(s, r), sure: true }; }
  const said = names().find(([x]) => ` ${file} `.includes(` ${x} `)); if (said && !s) return { card: said[1], sure: true };
  const k = num ?? roman; if (k === undefined) return null;
  if (w.some((x) => MAJOR_TAG.test(x)) || /major|arcana|arkana|maggiori|wielkie/.test(dir)) return k <= 21 ? { card: major(k, rule), sure: true } : k === 22 ? { card: 22, sure: true } : null;
  if (k <= 21) return { card: major(k, rule), sure: false };
  return k <= 77 ? { card: cardNo(rule.suits[Math.floor((k - 22) / 14)]!, ((k - 22) % 14) + 1), sure: false } : null;
}
/** Every picture to its box; two pictures for one card, or an unreadable name, stay aside to be placed by hand. */
export function sortDeck(pics: DeckPic[], rule: DeckRule = RULE) {
  const cards = new Map<number | "back" | "cover", DeckPic>(), aside: DeckPic[] = [], weak = new Set<number | "back" | "cover">();
  for (const [p, c] of pics.map((p) => [p, cardOf(p.name, rule)] as const).sort((a, b) => Number(b[1]?.sure ?? false) - Number(a[1]?.sure ?? false))) { if (!c || cards.has(c.card)) aside.push(p); else { cards.set(c.card, p); if (!c.sure) weak.add(c.card); } }
  return { cards, aside, weak };
}
export const suitName = (s: Suit) => SUIT[s].name;
