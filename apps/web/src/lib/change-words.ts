/** The log of the changes said as a person would (idea F9): «changed the price of three pieces». Plain file, used by the browser. */
import { FEATURE_DEFS } from "./features";
import type { Diff } from "./admin-changes";

type L = "pl" | "en" | "it";
type W = Record<L, string>;
const w = (pl: string, en: string, it: string): W => ({ pl, en, it });
/** What was touched: one, few (Polish 2 to 4), many. */
const THING: Record<string, [W, W, W]> = {
  products: [w("rzecz", "piece", "capo"), w("rzeczy", "pieces", "capi"), w("rzeczy", "pieces", "capi")], articles: [w("artykuł", "article", "articolo"), w("artykuły", "articles", "articoli"), w("artykułów", "articles", "articoli")],
  site_messages: [w("tekst strony", "text of the site", "testo del sito"), w("teksty strony", "texts of the site", "testi del sito"), w("tekstów strony", "texts of the site", "testi del sito")], site_settings: [w("ustawienie", "setting", "impostazione"), w("ustawienia", "settings", "impostazioni"), w("ustawień", "settings", "impostazioni")],
  site_pages: [w("strona", "page", "pagina"), w("strony", "pages", "pagine"), w("stron", "pages", "pagine")], site_content: [w("treść", "content", "contenuto"), w("treści", "contents", "contenuti"), w("treści", "contents", "contenuti")], tarot_decks: [w("talia", "deck", "mazzo"), w("talie", "decks", "mazzi"), w("talii", "decks", "mazzi")],
  product_categories: [w("kategoria", "category", "categoria"), w("kategorie", "categories", "categorie"), w("kategorii", "categories", "categorie")], discount_codes: [w("kod rabatowy", "discount code", "codice sconto"), w("kody rabatowe", "discount codes", "codici sconto"), w("kodów rabatowych", "discount codes", "codici sconto")],
  orders: [w("zamówienie", "order", "ordine"), w("zamówienia", "orders", "ordini"), w("zamówień", "orders", "ordini")], readings: [w("odczyt", "reading", "lettura"), w("odczyty", "readings", "letture"), w("odczytów", "readings", "letture")], profiles: [w("konto", "account", "account"), w("konta", "accounts", "account"), w("kont", "accounts", "account")],
  house_letters: [w("List", "Letter", "Lettera"), w("Listy", "Letters", "Lettere"), w("Listów", "Letters", "Lettere")], site_media: [w("obraz", "image", "immagine"), w("obrazy", "images", "immagini"), w("obrazów", "images", "immagini")],
};
/** The columns as people call them. */
const FIELD: Record<string, W> = {
  price: w("cena", "price", "prezzo"), price_eur: w("cena w euro", "price in euro", "prezzo in euro"), sale_price: w("cena promocyjna", "sale price", "prezzo in saldo"), sale_price_eur: w("cena promocyjna w euro", "sale price in euro", "prezzo in saldo in euro"), sale_ends_at: w("koniec promocji", "end of the sale", "fine del saldo"), sale_starts_at: w("początek promocji", "start of the sale", "inizio del saldo"), status: w("stan", "state", "stato"), title: w("nazwa", "name", "nome"), name: w("nazwa", "name", "nome"), note: w("opis", "description", "descrizione"), i18n: w("tłumaczenia", "translations", "traduzioni"), images: w("zdjęcia", "photos", "foto"), category: w("kategoria", "category", "categoria"), size: w("rozmiar", "size", "taglia"), color: w("kolor", "colour", "colore"), fabric: w("tkanina", "fabric", "tessuto"), condition: w("stan zachowania", "condition", "condizioni"), measurements: w("wymiary", "measurements", "misure"), venus: w("znaki Wenus", "signs of Venus", "segni di Venere"), is_new: w("nowość", "new", "novità"), sort: w("kolejność", "order in the list", "ordine"), story: w("historia", "story", "storia"), flaws: w("ślady", "marks", "difetti"), body: w("treść", "text", "testo"), excerpt: w("zajawka", "summary", "riassunto"), value: w("treść", "content", "contenuto"), active: w("widoczność", "visibility", "visibilità"), slug: w("adres", "address", "indirizzo"), cover: w("okładka", "cover", "copertina"), published: w("publikacja", "publication", "pubblicazione"), tracking: w("numer paczki", "tracking number", "numero del pacco"), notes: w("notatki", "notes", "note"), occasions: w("okazje", "occasions", "occasioni"), role: w("rola", "role", "ruolo"), desks: w("panele", "panels", "pannelli"),
};
const FEAT = new Map(FEATURE_DEFS.map((d) => [d.key as string, d.label]));
export const thing = (tbl: string, n: number, L: L, area: string) => { const t = THING[tbl]; if (!t) return area; const k = L === "pl" ? (n === 1 ? 0 : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 1 : 2) : n === 1 ? 0 : 1; return t[k]![L]; };
export const fieldName = (path: string, L: L) => { const p = path.split(" › "); return FEAT.get(p[0]!)?.[L] ?? FIELD[p[0]!]?.[L] ?? FIELD[p.at(-1)!]?.[L] ?? ""; };
/** Technical columns that say nothing. */
const DULL = /^(updated_at|created_at|key|locale|id)$/;
export const telling = (list: Diff[]) => list.filter((d) => !DULL.test(d.path));

const S = {
  add: w("dodano: {t} «{x}»", "added the {t} «{x}»", "ha aggiunto: {t} «{x}»"), gone: w("usunięto: {t} «{x}»", "removed the {t} «{x}»", "ha tolto: {t} «{x}»"), on: w("włączono «{f}»", "switched on «{f}»", "ha acceso «{f}»"), off: w("wyłączono «{f}»", "switched off «{f}»", "ha spento «{f}»"),
  one: w("zmieniono: {f}, «{x}», z {a} na {b}", "changed the {f} of «{x}» from {a} to {b}", "ha cambiato: {f} di «{x}», da {a} a {b}"), some: w("zmieniono: {f}, «{x}»", "changed the {f} of «{x}»", "ha cambiato: {f} di «{x}»"), any: w("zmieniono: {t} «{x}»", "changed the {t} «{x}»", "ha cambiato: {t} «{x}»"),
  addN: w("dodano {n} {t}", "added {n} {t}", "ha aggiunto {n} {t}"), goneN: w("usunięto {n} {t}", "removed {n} {t}", "ha tolto {n} {t}"), someN: w("zmieniono: {f}, {n} {t}", "changed the {f} of {n} {t}", "ha cambiato: {f} di {n} {t}"), anyN: w("zmieniono {n} {t}", "changed {n} {t}", "ha cambiato {n} {t}"),
};
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w)\}/g, (_, k) => String(v[k] ?? ""));
type Line = { tbl: string; area: string; what: string; op: "insert" | "update" | "delete"; list: Diff[]; more: number };
/** One change, in one sentence (who did it is written in front). */
export function sentence(l: Line, L: L, on: string, off: string): string {
  const t = thing(l.tbl, 1, L, l.area), x = l.what;
  if (l.op !== "update") return fill(S[l.op === "insert" ? "add" : "gone"][L], { t, x });
  const d = telling(l.list), names = [...new Set(d.map((y) => fieldName(y.path, L)).filter(Boolean))];
  if (d.length === 1 && !l.more && (d[0]!.to === on || d[0]!.to === off) && l.tbl === "site_settings" && names[0]) return fill(S[d[0]!.to === on ? "on" : "off"][L], { f: names[0] });
  if (d.length === 1 && !l.more && names[0] && d[0]!.from && d[0]!.to && d[0]!.from.length < 32 && d[0]!.to.length < 32) return fill(S.one[L], { f: names[0], x, a: d[0]!.from, b: d[0]!.to });
  return names.length ? fill(S.some[L], { f: names.slice(0, 4).join(", "), x }) : fill(S.any[L], { t, x });
}
/** Several changes of the same kind made one after the other. */
export function sentenceN(ls: Line[], L: L): string {
  const a = ls[0]!, n = ls.length, t = thing(a.tbl, n, L, a.area);
  if (a.op !== "update") return fill(S[a.op === "insert" ? "addN" : "goneN"][L], { n, t });
  const names = [...new Set(ls.flatMap((l) => telling(l.list).map((y) => fieldName(y.path, L))).filter(Boolean))].slice(0, 3);
  return names.length && a.tbl !== "site_settings" ? fill(S.someN[L], { f: names.join(", "), n, t }) : fill(S.anyN[L], { n, t });
}
/** Changes of the same person, on the same kind of thing, within a quarter of an hour of each other: one line. The list is from the newest. */
export function groups<T extends Line & { uid: string; at: string; undone: boolean }>(list: T[]): T[][] {
  const out: T[][] = [], sig = (l: T) => `${l.uid} ${l.tbl} ${l.op} ${l.undone} ${l.op === "update" ? telling(l.list).map((d) => d.path.split(" › ")[0]).sort().join() : ""}`;
  for (const l of list) { const g = out.at(-1), p = g?.at(-1); if (g && p && sig(p) === sig(l) && Date.parse(p.at) - Date.parse(l.at) < 900_000) g.push(l); else out.push([l]); }
  return out;
}
