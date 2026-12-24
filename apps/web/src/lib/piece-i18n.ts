/**
 * The words of a garment in Polish, English and Italian (N39, 24/12/2026).
 * The columns of `products` keep the text in the piece's main language; `products.i18n` holds the other two:
 *   { lang: "en", pl: { title, note, … }, it: { … } }
 * plus `check` (languages translated by the machine and not read yet) and `label` (the sale label the translations of it belong to).
 * What nobody has written yet falls back to the small dictionary below (state, measures, colours, cities), then to the main language.
 */
export const PIECE_LANGS = ["pl", "en", "it"] as const;
export type PieceLang = (typeof PIECE_LANGS)[number];
/** Texts kept in a column of `products` (the name is the column). */
export const PIECE_FIELDS = ["title", "note", "fabric", "color", "condition", "measurements", "origin", "sale_label"] as const;
export type PieceField = (typeof PIECE_FIELDS)[number];
/** Texts of the story of the piece (they live in `products.story`). */
export const STORY_FIELDS = ["intro", "restorations"] as const;
export type PieceTexts = Partial<Record<PieceField | (typeof STORY_FIELDS)[number], string>> & { timeline?: string[] };
export type PieceI18n = { lang?: PieceLang; check?: PieceLang[]; label?: string } & Partial<Record<PieceLang, PieceTexts>>;
export const isPieceLang = (v: unknown): v is PieceLang => (PIECE_LANGS as readonly unknown[]).includes(v);
/** The language of the texts in the columns; the first pieces of the house were written in English. */
export const mainLang = (x: PieceI18n | null | undefined): PieceLang => (isPieceLang(x?.lang) ? x!.lang! : "en");
const LIMIT: Record<string, number> = { title: 160, note: 2000, fabric: 200, color: 120, condition: 60, measurements: 200, origin: 120, sale_label: 40, intro: 3000, restorations: 2000 };

/** Only known languages and fields, trimmed. `saleLabel` = the label of the sale in the main language, as it is being saved. */
export function cleanPieceI18n(v: unknown, saleLabel?: string | null): PieceI18n {
  const src = (v && typeof v === "object" ? v : {}) as Record<string, unknown>, out: PieceI18n = { lang: mainLang(src as PieceI18n) };
  for (const l of PIECE_LANGS) {
    if (l === out.lang) continue;
    const t = src[l] as Record<string, unknown> | undefined, keep: PieceTexts = {};
    if (!t || typeof t !== "object") continue;
    for (const f of [...PIECE_FIELDS, ...STORY_FIELDS]) { const x = typeof t[f] === "string" ? (t[f] as string).trim().slice(0, LIMIT[f]) : ""; if (x) keep[f] = x; }
    if (Array.isArray(t.timeline)) { const tl = t.timeline.map((x) => (typeof x === "string" ? x.trim().slice(0, 400) : "")).slice(0, 12); if (tl.some(Boolean)) keep.timeline = tl; }
    if (!saleLabel) delete keep.sale_label;
    if (Object.keys(keep).length) out[l] = keep;
  }
  const check = PIECE_LANGS.filter((l) => out[l] && Array.isArray(src.check) && src.check.includes(l));
  if (check.length) out.check = check;
  if (saleLabel && PIECE_LANGS.some((l) => out[l]?.sale_label)) out.label = saleLabel;
  return out;
}

// The small dictionary -----------------------------------------------------------------------------------
type Word = Record<PieceLang, string>;
const w = (en: string, pl: string, it: string): Word => ({ en, pl, it });
/** The states offered in the editor, best first. */
export const CONDITIONS: Word[] = [w("New with tags", "Nowy z metką", "Nuovo con etichetta"), w("Excellent", "Idealny", "Eccellente"), w("Very good", "Bardzo dobry", "Ottimo"), w("Good", "Dobry", "Buono"), w("With signs of wear", "Ze śladami noszenia", "Con segni d'uso")];
const MEASURES: Word[] = [w("Bust", "Biust", "Seno"), w("Chest", "Klatka", "Torace"), w("Waist", "Talia", "Vita"), w("Hips", "Biodra", "Fianchi"), w("Shoulders", "Ramiona", "Spalle"), w("Length", "Długość", "Lunghezza"), w("Sleeve", "Rękaw", "Manica"), w("Inseam", "Krok", "Cavallo"), w("Width", "Szerokość", "Larghezza"), w("Height", "Wysokość", "Altezza"), w("Heel", "Obcas", "Tacco"), w("Insole", "Wkładka", "Soletta"), w("Strap", "Pasek", "Tracolla")];
const COLOURS: Word[] = [w("Black", "Czarny", "Nero"), w("White", "Biały", "Bianco"), w("Ivory", "Kość słoniowa", "Avorio"), w("Cream", "Kremowy", "Crema"), w("Beige", "Beżowy", "Beige"), w("Camel", "Camel", "Cammello"), w("Cognac", "Koniakowy", "Cognac"), w("Brown", "Brązowy", "Marrone"), w("Grey", "Szary", "Grigio"), w("Silver", "Srebrny", "Argento"), w("Gold", "Złoty", "Oro"), w("Champagne", "Szampański", "Champagne"), w("Red", "Czerwony", "Rosso"), w("Burgundy", "Bordowy", "Bordeaux"), w("Pink", "Różowy", "Rosa"), w("Dusty rose", "Przydymiony róż", "Rosa antico"), w("Plum", "Śliwkowy", "Prugna"), w("Violet", "Fioletowy", "Viola"), w("Lilac", "Liliowy", "Lilla"), w("Blue", "Niebieski", "Blu"), w("Light blue", "Błękitny", "Celeste"), w("Navy", "Granatowy", "Blu navy"), w("Midnight blue", "Granat nocy", "Blu notte"), w("Green", "Zielony", "Verde"), w("Olive", "Oliwkowy", "Verde oliva"), w("Yellow", "Żółty", "Giallo"), w("Orange", "Pomarańczowy", "Arancione"), w("Multicolour", "Wielokolorowy", "Multicolore")];
const PLACES: Word[] = [w("Paris", "Paryż", "Parigi"), w("Milan", "Mediolan", "Milano"), w("London", "Londyn", "Londra"), w("Rome", "Rzym", "Roma"), w("Florence", "Florencja", "Firenze"), w("Venice", "Wenecja", "Venezia"), w("Turin", "Turyn", "Torino"), w("Naples", "Neapol", "Napoli"), w("Warsaw", "Warszawa", "Varsavia"), w("Krakow", "Kraków", "Cracovia"), w("Berlin", "Berlin", "Berlino"), w("Vienna", "Wiedeń", "Vienna"), w("Antwerp", "Antwerpia", "Anversa"), w("Brussels", "Bruksela", "Bruxelles"), w("Barcelona", "Barcelona", "Barcellona"), w("Lisbon", "Lizbona", "Lisbona"), w("New York", "Nowy Jork", "New York"), w("Tokyo", "Tokio", "Tokyo"), w("Italy", "Włochy", "Italia"), w("France", "Francja", "Francia"), w("Poland", "Polska", "Polonia"), w("Germany", "Niemcy", "Germania"), w("Spain", "Hiszpania", "Spagna"), w("United Kingdom", "Wielka Brytania", "Regno Unito"), w("Scotland", "Szkocja", "Scozia"), w("Belgium", "Belgia", "Belgio"), w("Japan", "Japonia", "Giappone")];
const find = (list: Word[], text: string) => { const x = text.trim().toLowerCase(); return list.find((o) => PIECE_LANGS.some((l) => o[l].toLowerCase() === x)); };
/** A whole list ("Violet, ivory, gold") or nothing: a half-translated line would look like a mistake. */
function listed(list: Word[], text: string, lang: PieceLang): string | null {
  const parts = text.split(/\s*,\s*/).filter(Boolean), hit = parts.map((x) => find(list, x));
  if (!parts.length || hit.some((x) => !x)) return null;
  return hit.map((x, i) => (i ? x![lang].toLowerCase() : x![lang])).join(", ");
}
/** The words we know without anybody translating them. */
export function knownWord(f: PieceField, text: string, lang: PieceLang): string | null {
  if (!text.trim()) return null;
  if (f === "condition") return find(CONDITIONS, text)?.[lang] ?? null;
  if (f === "color") return listed(COLOURS, text, lang);
  if (f === "origin") return listed(PLACES, text, lang);
  if (f !== "measurements") return null;
  const words = text.match(/[A-Za-zÀ-ž]{3,}/g) ?? [];
  if (words.some((x) => !find(MEASURES, x))) return null;
  return text.replace(/[A-Za-zÀ-ž]{3,}/g, (x) => find(MEASURES, x)![lang]);
}

/** One text of a piece in a language: what was written, else a word we know, else the main language. */
export function pieceText(f: PieceField, base: string | null | undefined, x: PieceI18n | null | undefined, lang: PieceLang): string {
  const text = base ?? "";
  if (lang === mainLang(x)) return text;
  // A new sale has a new label (also from the list, many pieces at once): the old translation is not used any more.
  if (f === "sale_label" && x?.label !== text) return text;
  return x?.[lang]?.[f]?.trim() || knownWord(f, text, lang) || text;
}

type StoryLike = { intro?: string; restorations?: string; timeline?: { year: string; text: string }[] };
type PieceLike = { title: string; note: string; fabric: string; color: string; condition: string; measurements: string; origin: string; saleLabel?: string | null; story?: StoryLike | null; i18n?: PieceI18n | null; words?: string };

/** The piece as a visitor of that language reads it. `words` keeps the names in every language, for the search. */
export function localizePiece<T extends PieceLike>(p: T, locale: string | undefined): T {
  const lang: PieceLang = isPieceLang(locale) ? locale : mainLang(p.i18n), x = p.i18n, t = x?.[lang], same = lang === mainLang(x);
  const words = PIECE_LANGS.map((l) => [pieceText("title", p.title, x, l), pieceText("fabric", p.fabric, x, l), pieceText("color", p.color, x, l), pieceText("origin", p.origin, x, l)].join(" "));
  const story = p.story && !same && t ? { ...p.story, intro: t.intro || p.story.intro, restorations: t.restorations || p.story.restorations, timeline: p.story.timeline?.map((s, i) => ({ ...s, text: t.timeline?.[i] || s.text })) } : p.story;
  return {
    ...p, i18n: undefined, words: [...new Set(words)].join(" "), story,
    title: pieceText("title", p.title, x, lang), note: pieceText("note", p.note, x, lang), fabric: pieceText("fabric", p.fabric, x, lang), color: pieceText("color", p.color, x, lang),
    condition: pieceText("condition", p.condition, x, lang), measurements: pieceText("measurements", p.measurements, x, lang), origin: pieceText("origin", p.origin, x, lang),
    saleLabel: p.saleLabel ? pieceText("sale_label", p.saleLabel, x, lang) : p.saleLabel,
  };
}

// For the editor -------------------------------------------------------------------------------------------
type Columns = Partial<Record<PieceField, string | null>> & { story?: StoryLike | null; i18n?: PieceI18n | null };
/** What has to be written for a piece in one language: only the fields that say something in the main one. */
export function pieceTodo(p: Columns, lang: PieceLang): { need: number; have: number } {
  if (lang === mainLang(p.i18n)) return { need: 1, have: p.title?.trim() ? 1 : 0 };
  const t = p.i18n?.[lang];
  let need = 0, have = 0;
  for (const f of PIECE_FIELDS) { const base = p[f]?.trim(); if (!base || !/\p{L}{2}/u.test(base)) continue; need++; if ((f === "sale_label" ? p.i18n?.label === base && t?.sale_label : t?.[f]?.trim()) || knownWord(f, base, lang)) have++; }
  for (const f of STORY_FIELDS) if (p.story?.[f]?.trim()) { need++; if (t?.[f]?.trim()) have++; }
  p.story?.timeline?.forEach((s, i) => { if (s.text?.trim()) { need++; if (t?.timeline?.[i]?.trim()) have++; } });
  return { need, have };
}
/** The languages where something is still missing. */
export const pieceMissing = (p: Columns): PieceLang[] => PIECE_LANGS.filter((l) => { const s = pieceTodo(p, l); return s.have < s.need; });

const same = (a: string | null | undefined, b: string | null | undefined) => (a ?? "").trim() === (b ?? "").trim();
/** Languages whose translation was left as it was while the main text changed: they go back among the ones to be read. */
export function pieceStale(p: Columns, was: Columns): PieceLang[] {
  if (mainLang(p.i18n) !== mainLang(was.i18n)) return [];
  return PIECE_LANGS.filter((l) => {
    const t = p.i18n?.[l], old = was.i18n?.[l];
    if (!t || !old) return false;
    return PIECE_FIELDS.some((f) => f !== "sale_label" && t[f] && t[f] === old[f] && !same(p[f], was[f])) || STORY_FIELDS.some((f) => t[f] && t[f] === old[f] && !same(p.story?.[f], was.story?.[f]))
      || !!t.timeline?.some((x, i) => x && x === old.timeline?.[i] && !same(p.story?.timeline?.[i]?.text, was.story?.timeline?.[i]?.text));
  });
}
