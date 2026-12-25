/**
 * Admin › Texts: what kind of writing a text is, which part of the site it belongs to, and which AI ideas suit it
 * (owner's request, 25/12/2026). No data of its own: it reads the key and the text, so new texts are covered by themselves.
 */
export type L = "pl" | "en" | "it";
type L3 = Record<L, string>;
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
export type TextKind = "title" | "google" | "googleLead" | "intro" | "kicker" | "button" | "hint" | "error" | "empty" | "label" | "symbol" | "address" | "phrase" | "text";

export const KIND_NAME: Record<TextKind, L3> = {
  title: l("tytuł", "title", "titolo"), google: l("tytuł dla Google i karty przeglądarki", "title for Google and the browser tab", "titolo per Google e la scheda del browser"), googleLead: l("opis dla Google", "description for Google", "descrizione per Google"),
  intro: l("wstęp pod tytułem", "introduction under the title", "introduzione sotto il titolo"), kicker: l("mały napis nad tytułem", "small line above the title", "scritta piccola sopra il titolo"), button: l("przycisk albo link", "button or link", "pulsante o link"),
  hint: l("podpowiedź", "hint", "suggerimento"), error: l("komunikat, gdy coś nie działa", "message when something fails", "messaggio quando qualcosa non va"), empty: l("napis, gdy nic nie ma", "words when there is nothing to show", "scritta quando non c'è niente da mostrare"),
  label: l("etykieta albo słowo", "label or word", "etichetta o parola"), symbol: l("znak (lepiej nie zmieniać)", "symbol (better left alone)", "simbolo (meglio non toccarlo)"), address: l("adres (lepiej nie zmieniać)", "address (better left alone)", "indirizzo (meglio non toccarlo)"),
  phrase: l("zdanie", "sentence", "frase"), text: l("tekst", "text", "testo"),
};

export function kindOf(key: string, text: string): TextKind {
  const k = key.split(".").pop()!, n = text.trim().length;
  if (/^(href|url|link)$/.test(k) && /^(\/|https?:|#)/.test(text)) return "address";
  if (n > 0 && !/[\p{L}\p{N}]/u.test(text)) return "symbol";
  if (/^metaTitle|^seoTitle/.test(k)) return "google";
  if (/^meta(Lead|Description)|^seoDescription/.test(k)) return "googleLead";
  if (/^kicker|Kicker$/.test(k)) return "kicker";
  if (/^(err|error|failed|fail|wrong|denied|offline)|(Err|Error|Failed)$/.test(k)) return "error";
  if (/^(empty|none|nothing|noResults?)|(Empty|None)$/.test(k) && n > 8) return "empty";
  if (/^(ph|placeholder|hint|help|tip)|(Ph|Placeholder|Hint|Help)$/.test(k)) return "hint";
  if (/^(title|h[1-3]?|heading|titleB?)\d?$|Title$/.test(k)) return "title";
  if (/^(lead|intro|sub|subtitle)\d?$|(Lead|Intro)$/.test(k)) return "intro";
  if (n < 40 && /^(cta|button|btn|open|go|save|close|back|next|prev|start|again|shop|see|send|share|copy|print|download|choose|draw|try|buy|add|remove|cancel|confirm|edit|browse|signIn|register|show|hide|more|all|reset|play|stop|continue|calculate|to[A-Z].*)|(Cta|Btn|Button|Go|Open)$/.test(k)) return "button";
  if (n <= 26 && !/[.!?…]$/.test(text.trim())) return "label";
  return n <= 110 ? "phrase" : "text";
}

const TITLES = ["title", "h", "heading", "name", "h1", "title1", "metaTitle", "kicker"];
/** The nearest title above a text: «Perfume.signs.aries.wear» → the title of that perfume block. */
export function titleAbove(key: string, get: (k: string) => string | undefined): string {
  const parts = key.split(".");
  for (let i = parts.length - 1; i > 0; i--) {
    const at = parts.slice(0, i).join(".");
    for (const w of TITLES) {
      const k = `${at}.${w}`, v = k === key ? "" : get(k);
      if (v && v.length < 120 && /\p{L}/u.test(v)) return w === "title1" ? `${v} ${get(`${at}.title2`) ?? ""}`.trim() : v.replace(/<[^>]+>/g, "").replace(/\{[^}]+\}/g, "…");
    }
  }
  return "";
}

/** Where a group of texts shows: pages with their name, or every page. */
export type NsWhere = { all?: boolean; pages: { route: string; name: string; link: string }[]; more: number };
export const WHERE_UI = {
  pl: { part: "należy do:", all: "wszystkie strony (menu, stopka, okna)", inner: "używany wewnątrz strony", more: "i jeszcze {n}", page: "gdzie:" },
  en: { part: "belongs to:", all: "every page (menu, footer, windows)", inner: "used inside the site", more: "and {n} more", page: "page" },
  it: { part: "fa parte di:", all: "tutte le pagine (menu, piè di pagina, finestre)", inner: "usato all'interno del sito", more: "e altre {n}", page: "pagina" },
} as const;
/** One line for people: «Il profumo della tua Venere» · pagina Guardaroba astrale · pulsante. */
export function partLine(key: string, text: string, lang: L, get: (k: string) => string | undefined, w: NsWhere | undefined): string {
  const u = WHERE_UI[lang], title = titleAbove(key, get), all = w ? w.pages.length + w.more : 0, two = all === 3 && w!.pages.length === 3 ? 3 : 2, first = w?.pages.slice(0, two).map((p) => p.name).join(", ");
  const place = w?.all ? u.all : first ? `${u.page} ${first}${all > two ? ` ${u.more.replace("{n}", String(all - two))}` : ""}` : u.inner;
  return [title && `«${title.length > 70 ? `${title.slice(0, 68)}…` : title}»`, place, KIND_NAME[kindOf(key, text)][lang]].filter(Boolean).join(" · ");
}

/** What the AI can do with each kind of writing: the word on the button and the instruction sent. */
export type AiIdea = { name: L3; ask: string };
const idea = (pl: string, en: string, it: string, ask: string): AiIdea => ({ name: l(pl, en, it), ask });
const NEUTRAL = idea("Bez rodzaju", "Gender-neutral", "Senza maschile e femminile", "Rewrite it so that it speaks to everybody: no word that is only masculine or only feminine about the reader. Same meaning, same length.");
const THREE = idea("Trzy propozycje", "Three proposals", "Tre proposte", "THREE");
const SHORT = idea("Krócej", "Shorter", "Più corto", "Say the same in fewer words.");
export const AI_IDEAS: Record<TextKind, AiIdea[]> = {
  title: [THREE, idea("Bardziej elegancko", "More elegant", "Più elegante", "Rewrite this title so that it sounds like a fashion house: elegant, simple, no full stop at the end, at most 7 words."), idea("Najwyżej 5 słów", "At most 5 words", "Al massimo 5 parole", "Rewrite this title in at most 5 words."), idea("Ciekawiej", "More intriguing", "Incuriosisce di più", "Rewrite this title so that it makes the reader curious, without promising anything untrue. At most 8 words.")],
  google: [THREE, idea("Dla Google, do 60 znaków", "For Google, up to 60 characters", "Per Google, max 60 caratteri", "Rewrite it as a page title for Google: at most 60 characters, the words people search for first.")],
  googleLead: [THREE, idea("Dla Google, do 155 znaków", "For Google, up to 155 characters", "Per Google, max 155 caratteri", "Rewrite it as a meta description for Google: at most 155 characters, one clear reason to open the page."), idea("Zachęca do kliknięcia", "Invites to open", "Invita ad aprire", "Rewrite this meta description so that it invites people to open the page. At most 155 characters.")],
  intro: [THREE, idea("Cieplej", "Warmer", "Più caldo", "Rewrite this introduction in a warmer voice, as a friend with taste would say it. Same facts."), idea("Jednym zdaniem", "In one sentence", "In una frase sola", "Say it in one sentence."), idea("Dla kogoś, kto zaczyna", "For a beginner", "Per chi comincia", "Rewrite it for someone who knows nothing about astrology or vintage: simple words, no jargon."), NEUTRAL],
  kicker: [THREE, idea("Dwa słowa", "Two words", "Due parole", "Say it in two or three words.")],
  button: [THREE, idea("Bardziej wprost", "More direct", "Più diretto", "Rewrite this button so that it says exactly what happens on a tap: a verb first, at most 3 words, no full stop."), idea("Jedno słowo", "One word", "Una parola sola", "Say this button in one word."), idea("Zachęca", "Inviting", "Più invitante", "Rewrite this button so that it is more inviting, at most 4 words, no full stop, no exclamation mark."), NEUTRAL],
  hint: [idea("Z przykładem", "With an example", "Con un esempio", "Rewrite this hint and add one short, concrete example."), SHORT, idea("Jaśniej", "Clearer", "Più chiaro", "Rewrite this hint so that anybody understands it at the first reading."), NEUTRAL],
  error: [idea("Łagodniej", "Kinder", "Più gentile", "Rewrite this message so that it is kind and does not blame the reader."), idea("Co teraz zrobić", "What to do now", "Che cosa fare adesso", "Rewrite this message: what happened, then in a few words what the reader can do now."), SHORT, NEUTRAL],
  empty: [THREE, idea("Zachęca do spróbowania", "Invites to try", "Invita a provare", "Rewrite this line, shown when there is nothing yet, so that it invites the reader to take the first step."), SHORT, NEUTRAL],
  label: [THREE, idea("Jaśniej", "Clearer", "Più chiaro", "Rewrite this label so that it is clearer. At most 3 words, no full stop."), SHORT],
  symbol: [], address: [],
  phrase: [THREE, idea("Bardziej elegancko", "More elegant", "Più elegante", "Rewrite it in a more elegant voice, same meaning, same length."), idea("Jaśniej", "Clearer", "Più chiaro", "Rewrite it so that anybody understands it at the first reading. Same length."), SHORT, NEUTRAL],
  text: [idea("Jaśniej", "Clearer", "Più chiaro", "Rewrite it so that anybody understands it at the first reading: short sentences, concrete words. Same facts."), idea("Bardziej poetycko", "More poetic", "Più poetico", "Rewrite it in a more poetic voice, without inventing facts. Same length."), idea("O połowę krócej", "Half as long", "Metà lunghezza", "Rewrite it at half the length, keep what matters."), NEUTRAL],
};

/** The marks a text must keep: {name}, <b>…</b>. Returns those that got lost. */
export function lostMarks(from: string, to: string): string[] {
  const marks = (s: string) => [...s.matchAll(/\{\s*([\w]+)|<\/?([\w]+)>/g)].map((m) => (m[1] ? `{${m[1]}}` : m[0]));
  const now = marks(to);
  return [...new Set(marks(from))].filter((m) => !now.includes(m));
}
