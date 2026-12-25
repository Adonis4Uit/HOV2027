/**
 * Searching with a sentence (D60, switch «sentenceSearch»): «vestito verde per una cena, taglia 38, sotto 500 zł» becomes kind, colour,
 * occasion, size and price. Works out of the box in Polish, English and Italian, in the browser, with no AI and nothing sent anywhere.
 * What is not understood stays a normal word. Every part keeps the words it came from, so the visitor can take it away.
 */
import type { Occasion } from "./catalog";
import type { Fabric } from "./fabrics";
import { flatText } from "./find";

export type Part = { k: "kind" | "colour" | "fabric" | "occ" | "size" | "max" | "min" | "sale" | "fresh"; v: string; words: string; money?: "PLN" | "EUR" };
type Rule = [RegExp, string];
const w = (s: string) => new RegExp(` (?:${s})(?= )`, "u");
// Written the way flatText leaves them: small letters, no accents, l for ł.
const KIND: Rule[] = [
  [w("abit(?:o|i|ino|ini)|vestit(?:o|ino|ini)|sukien\\p{L}*|sukni\\p{L}*|dress(?:es)?|gowns?"), "dresses"], [w("cappott\\p{L}*|soprabit\\p{L}*|giaccon\\p{L}*|plaszcz\\p{L}*|(?:over)?coats?|trench"), "coats"],
  [w("giacc(?:a|he)|blazer\\p{L}*|tailleur|marynar\\p{L}*|zakiet\\p{L}*|garnitur\\p{L}*|jackets?|suits?"), "tailoring"], [w("camici\\p{L}*|blus(?:a|e|y|ka|ki|ke)|bluzk\\p{L}*|koszul\\p{L}*|shirts?|blouses?|tops?|magli(?:a|etta|ette)"), "tops"],
  [w("maglion\\p{L}*|cardigan\\p{L}*|swet(?:er|ry|ra|rem|erek)|sweaters?|jumpers?|knitwear"), "knitwear"], [w("gonn(?:a|e|ellina)|spodnic\\p{L}*|skirts?"), "skirts"], [w("pantalon\\p{L}*|spodni\\p{L}*|spodnie|trousers|pants"), "trousers"],
  [w("scarp(?:a|e)|stival\\p{L}*|but(?:y|ow|ami)|szpilk\\p{L}*|shoes?|boots?|heels"), "shoes"], [w("bors(?:a|e|etta|ette)|toreb\\p{L}*|torb(?:a|e|y)|(?:hand)?bags?"), "bags"], [w("gioiell\\p{L}*|orecchin\\p{L}*|collan(?:a|e)|bizuteri\\p{L}*|kolczyk\\p{L}*|naszyjnik\\p{L}*|jewel\\p{L}*|earrings?|necklaces?"), "jewellery"],
  [w("accessor\\p{L}*|sciarp(?:a|e)|foulard|cintur(?:a|e)|akcesori\\p{L}*|dodatk\\p{L}*|szal(?:e|ik|iki)?|chust(?:a|ka|ki|ke|y)|pas(?:ek|ki)|scar(?:f|ves)|belts?"), "accessories"],
];
const COLOUR: Rule[] = [
  [w("ner[oaie]|nerissim[oa]|czarn\\p{L}*|black"), "#111114"], [w("bianc\\p{L}*|bial\\p{L}*|white"), "#F7F6F2"], [w("avorio|kosc sloniow\\p{L}*|ivory|ecru"), "#F1E9D6"], [w("panna|crema|krem\\p{L}*|cream"), "#EFE3C8"], [w("cammello|wielblad\\p{L}*|camel"), "#B8885A"],
  [w("beige|bez(?:ow\\p{L}*)?|sabbia"), "#D8C4A6"], [w("marron\\p{L}*|braz(?:ow\\p{L}*)?|brown|cognac"), "#6B4430"], [w("dorat[oaie]|oro|zlot\\p{L}*|gold(?:en)?"), "#C9A24B"], [w("argent[oaie]|argentat[oaie]|srebrn\\p{L}*|silver"), "#C4C6CC"], [w("grigi\\p{L}*|szar\\p{L}*|gr[ea]y"), "#8C8D91"],
  [w("rosa antico|pudrow\\p{L}*|dusty rose"), "#C99A9E"], [w("rosa|rozow\\p{L}*|pink"), "#E7A3B6"], [w("lilla|liliow\\p{L}*|lilac"), "#C3A6D4"], [w("viola|fiolet\\p{L}*|violet|purple"), "#6B3F8E"], [w("prugna|sliwkow\\p{L}*|plum"), "#5E2A4A"], [w("bordeaux|bordo(?:w\\p{L}*)?|burgundy|vinaccia"), "#6E1F2B"],
  [w("ross[oaie]|czerwon\\p{L}*|red"), "#B3202E"], [w("corallo|koralow\\p{L}*|coral"), "#F07F6A"], [w("arancion\\p{L}*|pomaranczow\\p{L}*|orange"), "#E07A2E"], [w("giall[oaie]|zolt\\p{L}*|yellow"), "#E9C24A"], [w("verde oliva|oliva|oliwkow\\p{L}*|olive"), "#6B7A2A"], [w("smeraldo|szmaragdow\\p{L}*|emerald"), "#1F6B4A"],
  [w("verd[ei]|zielon\\p{L}*|green"), "#3E7A4F"], [w("turchese|turkusow\\p{L}*|turquoise"), "#3AAFA9"], [w("blu notte|granatow\\p{L}*|navy(?: blue)?|midnight(?: blue)?"), "#1B2A4A"], [w("celest[ei]|azzurr\\p{L}*|blekitn\\p{L}*|sky blue|light blue"), "#8FB6DD"], [w("blu|niebiesk\\p{L}*|blue"), "#3B6CB5"],
];
const CLOTH: [RegExp, Fabric][] = [
  [w("(?:di |in |z |ze )?(?:seta|jedwab\\p{L}*|silk)"), "silk"], [w("(?:di |in |z |ze )?(?:lana|weln\\p{L}*|wool(?:len)?)"), "wool"], [w("(?:di |in |z |ze )?(?:cashmere|kaszmir\\p{L}*)"), "cashmere"], [w("(?:di |in |z |ze )?(?:lino|lnian\\p{L}*|lnu|linen)"), "linen"], [w("(?:di |in |z |ze )?(?:cotone|bawel\\p{L}*|cotton)"), "cotton"],
  [w("(?:di |in |z |ze )?(?:velluto|aksamit\\p{L}*|velvet)"), "velvet"], [w("(?:di |in |z |ze )?(?:pelle|cuoio|skor(?:y|a|zan\\p{L}*)|leather)"), "leather"], [w("(?:di |in |z |ze )?(?:pizzo|koronk\\p{L}*|lace)"), "lace"], [w("(?:di |in |z |ze )?(?:jeans|denim|dzins\\p{L}*)"), "denim"],
];
const FOR = "(?:(?:per|da|a|ad|na|do|for|to|at) (?:un |una |il |la |le |i |l |uno |a |an |the |my )?)?";
const OCC: [RegExp, Occasion][] = [
  [w(`${FOR}(?:cen[ae]|appuntament\\p{L}*|kolacj\\p{L}*|randk\\p{L}*|dinner|date)`), "dinner"], [w(`${FOR}(?:matrimon\\p{L}*|nozz\\p{L}*|cerimoni\\p{L}*|battesim\\p{L}*|wesel\\p{L}*|slub\\p{L}*|chrzcin\\p{L}*|weddings?|ceremony)`), "wedding"],
  [w(`${FOR}(?:fest(?:a|e|eggiare)|capodanno|imprez\\p{L}*|przyjec\\p{L}*|sylwest\\p{L}*|part(?:y|ies)|new year)`), "party"], [w(`${FOR}(?:ufficio|lavoro|colloquio|biur\\p{L}*|prac(?:y|e|a)|rozmow\\p{L}*|office|work|interview)`), "office"],
  [w(`${FOR}(?:viaggi\\p{L}*|vacanz\\p{L}*|podroz\\p{L}*|wakacj\\p{L}*|travel(?:ling)?|trip|holidays?)`), "travel"], [w(`${FOR}weekend(?:u|owy)?`), "weekend"],
];
const NUM = "(\\d{2,5})(?: (zl|pln|zlotych|zloty|euro|eur))?";
const MAX = new RegExp(` (?:sotto (?:i |gli )?|massimo |max |fino a |meno di |non piu di |entro (?:i )?|do |ponizej |maksymalnie |nie wiecej niz |under |below |up to |less than |at most )${NUM}(?= )`, "u");
const MIN = new RegExp(` (?:sopra (?:i |gli )?|oltre (?:i )?|almeno |piu di |min |minimo |od |powyzej |co najmniej |over |above |more than |from |at least )${NUM}(?= )`, "u");
const BARE = / (\d{2,5}) (zl|pln|zlotych|zloty|euro|eur)(?= )/u;
const SIZE = / (?:taglia|taglie|tg|misura|numero|rozmiar(?:ze|u)?|w rozmiarze|size|in size) (?:it |eu |fr |uk )?(xxs|xs|s|m|l|xl|xxl|\d{2})(?= )/u;
const ALONE = / (xxs|xs|xl|xxl|3[2-9]|4[0-8])(?= )/u;
const SALE = w("in saldo|scontat[oaie]|in sconto|saldi|sconto|promocj\\p{L}*|przecen\\p{L}*|w promocji|on sale|sale|discount(?:ed)?"), FRESH = w("novita|nuov[oi] arriv[oi]|appena arrivat[oaie]|nowosc\\p{L}*|new in|just in|new arrivals?");
/** Little words that say nothing about a garment. */
const NOISE = new Set("un una uno il lo la i gli le l di da in con per e che mi ti cerco vorrei voglio serve qualcosa del della dei delle al alla a ad o bello bella elegante z ze w we na do i dla szukam chce chcialbym potrzebuje cos jakis jakas ladny ladna elegancki elegancka oraz lub a an the for to with and in on of i im looking want need something nice elegant some my me piece capo capi rzecz rzeczy ubranie clothes vestiti".split(" "));

/** European clothing sizes against the letters written on the pieces. */
const EU: Record<string, string> = { 32: "XXS", 34: "XS", 36: "S", 38: "M", 40: "L", 42: "XL", 44: "XXL", 46: "3XL" };
export const sizeSame = (piece: string | null | undefined, want: string) => { const p = (piece ?? "").toUpperCase().trim(), a = want.toUpperCase(); return !!p && (p === a || p.split(/[^A-Z0-9]+/).includes(a) || (!!EU[a] && p.split(/[^A-Z0-9]+/).includes(EU[a]!)) || Object.entries(EU).some(([n, l]) => l === a && p.split(/[^A-Z0-9]+/).includes(n))); };
export const sizeLetter = (v: string) => EU[v] ?? null;

export function readSentence(text: string): { parts: Part[]; rest: string } {
  let s = flatText(text);
  const parts: Part[] = [];
  const take = (re: RegExp, k: Part["k"], v: (m: RegExpExecArray) => string, money?: (m: RegExpExecArray) => Part["money"]) => {
    const m = re.exec(s); if (!m) return false;
    parts.push({ k, v: v(m), words: m[0].trim(), ...(money?.(m) ? { money: money(m) } : {}) }); s = s.replace(m[0], " · "); return true;
  };
  const coin = (x?: string): Part["money"] => (!x ? undefined : /^e/.test(x) ? "EUR" : "PLN");
  const top = take(MAX, "max", (m) => m[1]!, (m) => coin(m[2])), low = take(MIN, "min", (m) => m[1]!, (m) => coin(m[2]));
  if (!top && !low) take(BARE, "max", (m) => m[1]!, (m) => coin(m[2]));
  if (!take(SIZE, "size", (m) => m[1]!.toUpperCase())) take(ALONE, "size", (m) => m[1]!.toUpperCase());
  take(SALE, "sale", () => "1"); take(FRESH, "fresh", () => "1");
  for (const [re, v] of OCC) if (take(re, "occ", () => v)) break;
  for (const [re, v] of CLOTH) if (take(re, "fabric", () => v)) break;
  for (const [re, v] of COLOUR) take(re, "colour", () => v);
  for (const [re, v] of KIND) if (take(re, "kind", () => v)) break;
  const rest = s.split(/[ ·]+/).filter((x) => x && !NOISE.has(x)).join(" ");
  const order = ["kind", "colour", "fabric", "occ", "size", "min", "max", "sale", "fresh"];
  return { parts: parts.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k)), rest };
}
/** A sentence, not a word: two things understood, or one and at least three words. */
export const isSentence = (text: string, parts: Part[]) => parts.length > 1 || (parts.length === 1 && (parts[0]!.k === "max" || parts[0]!.k === "min" || parts[0]!.k === "size" || parts[0]!.k === "occ"));
