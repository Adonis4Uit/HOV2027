import "server-only";
/**
 * The «brain» of the tarot (N71, 25/12): a finished reading made from the knowledge base, without any AI. Card × position × subject × upright or reversed, plus
 * the crossings (pairs, elements, numbers, courts, card of synthesis, times). Everything stays on the server: the browser gets only the cards that came out.
 * Sources: tarot-classic.json (78 cards for life), tarot-cross.json (crossings), minor-texts.json and lib/tarot.ts (the cards read for style). Changes made in the
 * dashboard: site_content «classic.<1–78>» here, «tarot.*» for names, pictures and style.
 */
import { SUIT, SUITS, minorBase, minorClassic, minorImage, minorName, minorPatches, minorSlug } from "./minor-kit";
import { ARCANUM_SKY, isFull, withDeck } from "../decks";
import { getOracle } from "../oracle";
import { getSettings } from "../settings";
import { planOf, type Way } from "../tarot-rooms";
import { grown, type Room, type Topic } from "../spreads";
import type { Lang } from "../tarot";
import { createPublicClient } from "../supabase/public";
import BASE from "./tarot-classic.json";
import X from "./tarot-cross.json";
import { PLACE, placeOf } from "./tarot-place";
import { type Chapter, tellWhole } from "./tarot-story";
import { CORE } from "./tarot-whole";
import REV from "./tarot-rev.json";
import { brainFix } from "./fix";
import { CLEAR, DUO, EXTRA, type ExtraKind, ME, neighbours, SAY, TIE, type Tie, tieOf, SHORT } from "./tarot-ties";

type T = Record<Lang, string>;
const cross = X as unknown as { pairs: Record<string, T>; element: Record<string, { name: T; dom: T; miss: T; time: T }>; mix: Record<string, T>; rank: Record<string, T>; court: Record<string, T>; courtMany: T; major: Record<string, T>; rev: Record<string, T>; tone: Record<string, T>; yes: Record<string, T>; fabric: Record<string, T> };

/** The classic meaning of a card. A major has ten texts, a minor six (its upright meaning is the one of the card page). */
export type Classic = { up: string; rev: string; love: [string, string]; work: [string, string]; money: [string, string]; self: string; tip: string };
export const CLASSIC_FIELDS = ["up", "rev", "loveUp", "loveRev", "workUp", "workRev", "moneyUp", "moneyRev", "self", "tip", "revInner", "revSlow"] as const;
export type ClassicPatch = Partial<Record<(typeof CLASSIC_FIELDS)[number], Partial<T>>>;
const raw = BASE as unknown as Record<string, Record<Lang, string[]>>;

/** 1–22 the major arcana, 23–78 cups, wands, pentacles, swords from ace to king (the same numbering as the Celtic cross and the diary). */
export const minorOf = (n: number) => (n > 22 && n <= 78 ? { suit: SUITS[Math.floor((n - 23) / 14)]!, rank: ((n - 23) % 14) + 1 } : null);

export function classicBase(n: number, l: Lang): Classic {
  const m = minorOf(n);
  if (!m) { const c = raw[String(n)]![l]; return { up: c[0]!, rev: c[1]!, love: [c[2]!, c[3]!], work: [c[4]!, c[5]!], money: [c[6]!, c[7]!], self: c[8]!, tip: c[9]! }; }
  const c = raw[minorSlug(m.suit, m.rank)]![l], up = minorBase(m.suit, m.rank, l).meaning;
  return { up, rev: c[0]!, love: [c[1]!, c[1]!], work: [c[2]!, c[2]!], money: [c[3]!, c[3]!], self: "", tip: c[4]! };
}
export async function classicPatches(): Promise<Record<string, ClassicPatch>> {
  try {
    const { data } = await createPublicClient().from("site_content").select("key, value").like("key", "classic.%");
    return Object.fromEntries((data ?? []).map((r) => [String(r.key).slice(8), r.value as ClassicPatch]));
  } catch { return {}; }
}
export function classicWith(n: number, l: Lang, p?: ClassicPatch): Classic {
  const b = classicBase(n, l), g = (k: keyof ClassicPatch, d: string) => p?.[k]?.[l]?.trim() || d, minor = n > 22;
  const two = (a: keyof ClassicPatch, r: keyof ClassicPatch, d: [string, string]): [string, string] => { const up = g(a, d[0]); return [up, g(r, minor ? up : d[1])]; };
  return { up: g("up", b.up), rev: g("rev", b.rev), love: two("loveUp", "loveRev", b.love), work: two("workUp", "workRev", b.work), money: two("moneyUp", "moneyRev", b.money), self: g("self", b.self), tip: g("tip", b.tip) };
}

/** How bright a card is, −1 to 1: for the general tone, yes and no, the ally and the obstacle. */
const MAJOR = [0, .6, .2, .8, .4, .2, .7, .7, .2, -.1, .4, .6, -.3, -.4, .5, -.7, -.8, .9, -.4, 1, .4, 1, .4];
const MINOR: Record<string, number[]> = {
  cups: [.8, .8, .7, -.3, -.7, .4, -.2, -.3, .9, 1, .4, .5, .5, .5], wands: [.8, .3, .6, .9, -.3, .8, .1, .5, -.2, -.6, .4, .3, .6, .6],
  pentacles: [.8, 0, .6, 0, -.8, .6, .1, .5, .8, .9, .4, .3, .6, .7], swords: [.4, -.2, -.9, 0, -.6, .1, -.5, -.6, -.8, -1, 0, 0, .1, .2],
};
export function toneOf(n: number, rev: boolean) {
  const m = minorOf(n), v = m ? MINOR[m.suit]![m.rank - 1]! : MAJOR[n]!;
  return !rev ? v : v <= -0.5 ? 0.25 : v > 0 ? -0.35 * v - 0.1 : 0;
}
/** The three ways of a reversed card (E49): [turned inwards, in a lower voice] for each of the 78 cards. */
const revWays = REV as unknown as Record<string, Record<Lang, [string, string]>>;
export const revWay = (n: number, way: Way, l: Lang, p?: ClassicPatch) => (way === "contrary" ? "" : p?.[way === "inner" ? "revInner" : "revSlow"]?.[l]?.trim() || revWays[String(n)]![l][way === "inner" ? 0 : 1]);
/** The tone of a card in the chosen way: held inside it keeps most of its colour, in a low voice a little less. */
export const toneWay = (n: number, rev: boolean, way: Way) => (!rev || way === "contrary" ? toneOf(n, rev) : toneOf(n, false) * (way === "inner" ? 0.6 : 0.45));
const SIGN_EL: Record<string, string> = { aries: "fire", leo: "fire", sagittarius: "fire", taurus: "earth", virgo: "earth", capricorn: "earth", gemini: "air", libra: "air", aquarius: "air", cancer: "water", scorpio: "water", pisces: "water" };
const PLANET_EL: Record<string, string> = { sun: "fire", mars: "fire", jupiter: "fire", moon: "water", venus: "earth", mercury: "air", saturn: "earth" };
const elementOf = (n: number) => { const m = minorOf(n); if (m) return SUIT[m.suit].element as string; const s = ARCANUM_SKY[n]!; return s.element ?? (s.sign ? SIGN_EL[s.sign] : PLANET_EL[s.planet!])!; };

/** The subject read in the question, when the visitor did not choose one. */
const WORDS: [Topic, RegExp][] = [
  ["love", /amor|innamor|fidanz|partner|marit|mogli|coppia|relazion|sentiment|ritorn|\bex\b|bacio|love|relationship|husband|wife|boyfriend|girlfriend|dating|crush|miłoś|milos|kocha|związ|zwiaz|mąż|\bmaz\b|\bżon|\bzon[aęy]|chłopak|chlopak|dziewczyn|partner|randk|wróci|wroci/i],
  ["work", /lavor|carrier|capo|colloqu|uffici|collega|progett|esam|studi|work|\bjob|career|boss|interview|office|project|exam|prac|szef|rozmow. kwalif|karier|karier|biur|projekt|egzamin|studi/i],
  ["money", /sold|denar|debit|affitt|mutu|guadagn|risparm|stipend|compr[ao]|money|debt|rent|salary|loan|savings|invest|pieni|dług|dlug|kredyt|zarob|oszczęd|oszczed|czynsz|pensj/i],
  ["self", /me stess|crescit|paur|ansia|felic|chi sono|myself|growth|fear|anxi|happy|who am i|siebie|sob[ąa]|strach|lęk|lek\b|szczęś|szczes|kim jestem/i],
];
const pickOf = (a: T[], seed: number[]) => a[seed.reduce((x, y) => x + y, 0) % a.length]!;
export type Asked = "yesno" | "when" | "who" | "how" | "why" | "what";
export function askedOf(q: string): Asked | null {
  const s = q.trim().toLowerCase();
  if (!s) return null;
  if (/^(quando|when|kiedy)\b|tra quanto|fra quanto|how long|jak długo|jak dlugo|za ile/.test(s)) return "when";
  if (/^(chi|who|kto|z kim|kim|con chi)\b/.test(s)) return "who";
  if (/^(perch|why|dlaczego|czemu)/.test(s)) return "why";
  if (/^(come|how|jak)\b/.test(s)) return "how";
  if (/^(czy|will|is|are|do|does|did|can|should|would|am i|has|have|devo|posso|sar|riusc|torner|avr|mi |è |e' |ci |vale)/.test(s)) return "yesno";
  return /\?$/.test(s) && !/^(che|cosa|qual|what|which|co |jaki|jaka|jakie|dove|where|gdzie)/.test(s) ? "yesno" : "what";
}

export type ReadCard = {
  n: number; rev: boolean; /** With the classic name in brackets when the deck has names of its own (N97). */ name: string; /** The short name, for the sentences. */ call: string; mark: string; img: string; kw: string[]; pos: string; hint: string; x: number; y: number; r: number;
  /** The meaning for life, and for the chosen subject. */ text: string; on: string; tip: string; /** What the place adds to the card (classic room). */ here: string; /** One to three cards without a subject: love, work and money of the card. */ life: [string, string, string] | null;
  style: string; shadow: string; palette: string[]; fabric: string; element: string; tone: number; page: string;
  /** What the neighbours do to it (E40). */ near: { k: "strong" | "weak"; text: string } | null;
};
/** A card beyond the spread. `of` = the place of the card it explains. */
export type ExtraCard = ReadCard & { kind: ExtraKind; of: number | null; say: string };
export type Reading = {
  room: Room; spread: { id: string; name: string }; /** F19: one sentence, and which card says it. */ short: { i: number; text: string }; minors: boolean; wearFirst: boolean; topic: Topic; cards: ReadCard[]; open: string; answer: { kind: Asked; text: string } | null;
  crossings: { k: string; text: string }[]; pairs: { a: string; b: string; text: string }[]; synthesis: { n: number; name: string; img: string; text: string; page: string } | null;
  ally: number | null; obstacle: number | null; time: string; steps: string[]; tone: number;
  /** Sheets added by hand in the library about these cards. */ more?: { title: string; rows: { title: string; text: string }[] };
  /** N88. */ ties: { a: number; b: number; k: Tie }[]; tiesText: string; extra: ExtraCard[]; me: { n: number; name: string; img: string; page: string; text: string } | null; duo: { rows: string[]; end: string } | null; way: Way;
  /** N91: the whole spread told in a few chapters, by the subject. */ whole: Chapter[];
  look: { words: string[]; palette: string[]; fabrics: string[]; sign: string | null; wear: string; avoid: string };
};

const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");
const uniq = <A,>(a: A[]) => [...new Set(a)];

export type TarotPre = [Awaited<ReturnType<typeof getOracle>>, Awaited<ReturnType<typeof minorPatches>>, Record<string, ClassicPatch>];
export const tarotPre = async (): Promise<TarotPre> => { const [a, b, c] = await Promise.all([getOracle(), minorPatches(), classicPatches(), brainFix()]); return [a, b, c]; };
export async function readTarot(o: { room: Room; spread: string; topic: Topic; deck?: string; lang: Lang; q?: string; cards: { n: number; rev: boolean }[]; way?: Way; extra?: { n: number; rev: boolean; kind: ExtraKind; of?: number }[]; me?: number; names?: [string, string]; asks?: string[]; /** Read once for many readings (Admin › Studio of the readings). */ pre?: TarotPre }): Promise<Reading | null> {
  const { tarotRooms, features } = await getSettings(), laid = planOf(tarotRooms, o.room, o.spread), plan = laid?.grow ? grown(laid, o.asks ?? []) : laid, l = o.lang, way: Way = tarotRooms[o.room].ways && o.way ? o.way : tarotRooms[o.room].way;
  if (!plan || o.cards.length !== plan.pos.length || o.cards.some((c) => !Number.isInteger(c.n) || c.n < 1 || c.n > 78) || uniq(o.cards.map((c) => c.n)).length !== o.cards.length) return null;
  const [oracle, mp, cp] = o.pre ?? (await tarotPre());
  const deck = o.room === "couture" ? oracle.decks.find((d) => d.slug === "venus") : oracle.decks.find((d) => d.slug === o.deck) ?? oracle.decks[0];
  const majors = withDeck(oracle.arcana, deck), couture = o.room === "couture", q = (o.q ?? "").slice(0, 240);
  const found = q ? WORDS.find(([, re]) => re.test(q))?.[0] : undefined, topic: Topic = plan.topic ?? (o.topic !== "general" ? o.topic : found ?? "general");
  const face = (n: number): Pick<ReadCard, "name" | "call" | "mark" | "img" | "kw" | "style" | "shadow" | "palette" | "page"> => {
    const m = minorOf(n);
    if (m) {
      const slug = minorSlug(m.suit, m.rank), p = mp[slug], b = minorBase(m.suit, m.rank, l);
      const own = p?.name?.[l]?.trim(), base = minorName(m.suit, m.rank)[l]; return { name: own && own !== base ? `${own} (${base})` : base, call: own || base, mark: "", img: deck?.cards?.[String(n)] || (deck?.slug === "rws" ? minorClassic(m.suit, m.rank, true) : p?.image || minorImage(m.suit, m.rank, true)), kw: p?.keywords?.[l]?.length ? p.keywords[l]! : b.keywords, style: p?.style?.[l]?.trim() || b.style, shadow: p?.shadow?.[l]?.trim() || b.shadow, palette: [...SUIT[m.suit].palette], page: `/tarot/${slug}` };
    }
    const a = majors.find((x) => x.n === n)!, one = couture && features.fashionClassicNames === false;
    return { name: one ? a.title[l] : a.full[l], call: a.title[l], mark: a.mark ?? a.numeral, img: typeof a.image === "string" ? a.image : a.image.src, kw: a.keywords[l], style: a.style[l], shadow: a.shadow[l], palette: [...a.palette], page: `/tarot/${n}` };
  };
  const said = new Set<string>(), seen = new Set(o.cards.map((c) => c.n));
  const card = (c: { n: number; rev: boolean }, pos: { name: T; hint: T; x: number; y: number; r?: number }): ReadCard => {
    const m = classicWith(c.n, l, cp[String(c.n)]), k = c.rev && way === "contrary" ? 1 : 0, element = elementOf(c.n);
    const on = topic === "love" ? m.love[k]! : topic === "work" ? m.work[k]! : topic === "money" ? m.money[k]! : topic === "self" ? m.self : "";
    const v = toneWay(c.n, c.rev, way), kin = couture ? null : PLACE[placeOf(pos.name.en, pos.hint.en)][v > 0.25 ? 0 : v < -0.2 ? 2 : 1]!, here = kin ? (kin.map((x) => x[l]).find((x) => !said.has(x)) ?? "") : ""; said.add(here);
    return { here, life: !couture && topic === "general" && o.cards.length <= 3 ? [m.love[k]!, m.work[k]!, m.money[k]!] : null, n: c.n, rev: c.rev, ...face(c.n), pos: pos.name[l], hint: pos.hint[l], x: pos.x, y: pos.y, r: pos.r ?? 0, text: !c.rev ? m.up : way === "contrary" ? m.rev : `${m.up} ${revWay(c.n, way, l, cp[String(c.n)])}`, near: null, on, tip: m.tip, fabric: cross.fabric[element]![l], element, tone: v };
  };
  const named = (i: number, x: T): T => { const nm = plan.duo && i > 0 ? (o.names?.[i < 4 ? 0 : 1] ?? "").trim().slice(0, 40) : ""; if (!nm) return x; const f = (v: string) => `${nm}${v.slice(v.indexOf(":"))}`; return { pl: f(x.pl), en: f(x.en), it: f(x.it) }; };
  const cards = o.cards.map((c, i) => { const p = plan.pos[i]!, r = card(c, p); return { ...r, pos: named(i, p.name)[l] }; });
  // E40: who stands beside whom. The balance of the neighbours makes a voice louder or quieter; the lines are drawn by the browser.
  const ties: Reading["ties"] = neighbours(plan.pos).map(([a, b]) => ({ a, b, k: tieOf(cards[a]!.element, cards[b]!.element) })).filter((x) => x.k !== "none");
  // Three ways of saying it, then only who stands beside: the same sentence is never read twice.
  const saidNear = { strong: 0, weak: 0 }, nearSay = (k: "strong" | "weak", who: string[]) => { const n = saidNear[k]++, x = fill(TIE[k][n % 3]![l], { a: who.join(", ") }); return n < 3 ? x : x.replace(/\.\s.*$/s, "."); };
  if (tarotRooms[o.room].dignity) cards.forEach((c, i) => {
    const on = ties.filter((x) => x.a === i || x.b === i), other = (x: { a: number; b: number }) => cards[x.a === i ? x.b : x.a]!.call, good = on.filter((x) => x.k !== "foe"), bad = on.filter((x) => x.k === "foe");
    if (good.length > bad.length) c.near = { k: "strong", text: nearSay("strong", good.map(other)) }; else if (bad.length > good.length) c.near = { k: "weak", text: nearSay("weak", bad.map(other)) };
  });
  const foes = ties.filter((x) => x.k === "foe").length, tiesText = !tarotRooms[o.room].dignity || !ties.length ? "" : TIE.sum[foes === 0 || ties.length - foes > foes * 2 ? "good" : foes > (ties.length - foes) * 2 ? "bad" : "both"][l];
  const extra: ExtraCard[] = [];
  for (const e of (o.extra ?? []).slice(0, 10)) {
    if (!Number.isInteger(e.n) || e.n < 1 || e.n > 78 || seen.has(e.n)) continue;
    const of = e.kind === "clear" ? cards[e.of ?? -1] : null; if (e.kind === "clear" && !of) continue;
    seen.add(e.n);
    const spot = e.kind === "clear" ? { name: { [l]: of!.pos } as T, hint: { [l]: of!.name } as T } : EXTRA[e.kind];
    const c = card(e, { ...spot, name: { ...spot.name, en: spot.name.en ?? "" }, hint: { ...spot.hint, en: spot.hint.en ?? "" }, x: 0, y: 0 });
    let say = "";
    if (of) {
      const pair = cross.pairs[[of.n, c.n].sort((x, y) => x - y).join("-")], both = of.element === c.element ? null : cross.mix[[of.element, c.element].sort().join("-")], d = c.tone - of.tone;
      say = `${fill(CLEAR[d > 0.3 ? "up" : d < -0.3 ? "down" : "same"][l], { a: of.call, b: c.call })} ${couture ? "" : (pair ?? both)?.[l] ?? ""}`.trim();
    } else { const x = EXTRA[e.kind as "jump" | "under"]; say = (c.tone > 0.3 ? x.bright : c.tone < -0.2 ? x.hard : x.mixed)[l]; }
    extra.push({ ...c, here: "", kind: e.kind, of: e.kind === "clear" ? e.of! : null, say });
  }
  const mine = o.me && Number.isInteger(o.me) && o.me >= 1 && o.me <= 78 && !seen.has(o.me) ? o.me : 0, kin = mine ? cards.filter((c) => c.element === elementOf(mine)).map((c) => c.name) : [];
  const me: Reading["me"] = mine ? (({ name, img, page }) => ({ n: mine, name, img, page, text: kin.length ? fill(ME.has[l], { a: kin.join(", ") }) : ME.no[l] }))(face(mine)) : null;
  let duo: Reading["duo"] = null;
  if (plan.duo) {
    const nm = [0, 1].map((k) => { const x = cards[k * 3 + 1]!.pos; return x.slice(0, x.lastIndexOf(":")); }) as [string, string], a = [1, 2, 3].map((i) => cards[i]!.tone), b = [4, 5, 6].map((i) => cards[i]!.tone);
    const rows = a.map((x, i) => `${DUO.at[i]![l]}: ${Math.abs(x - b[i]!) < 0.15 ? DUO.eq[l] : fill(DUO.a[l], { a: x > b[i]! ? nm[0] : nm[1] })}`), sa = a[0]! + a[1]! + a[2]! * 1.2, sb = b[0]! + b[1]! + b[2]! * 1.2;
    const first = a[0]! - b[0]!, end = a[2]! - b[2]!;
    duo = { rows, end: first * end < 0 && Math.abs(first) > 0.15 && Math.abs(end) > 0.15 ? fill(DUO.end.cross[l], { a: first > 0 ? nm[0] : nm[1], b: end > 0 ? nm[0] : nm[1] }) : Math.abs(sa - sb) < 0.35 ? DUO.end.even[l] : fill(DUO.end.clear[l], { a: sa > sb ? nm[0] : nm[1] }) };
  }
  const n = cards.length, tone = cards.reduce((s, c) => s + c.tone, 0) / n, mood = tone > 0.3 ? "high" : tone < -0.12 ? "low" : "mid", last = cards[n - 1]!, first = cards[0]!;
  const crossings: Reading["crossings"] = [], add = (k: string, t?: T) => { if (t) crossings.push({ k, text: t[l] }); };
  const count: Record<string, number> = {}; for (const c of cards) count[c.element] = (count[c.element] ?? 0) + 1;
  const order = Object.entries(count).sort((a, b) => b[1] - a[1]), top = order[0]!, second = order[1];
  if (n >= 3) {
    if (!second || top[1] > second[1]) add("element", cross.element[top[0]]!.dom);
    else add("mix", cross.mix[[top[0], second[0]].sort().join("-")]);
    if (n >= 5) { const miss = ["fire", "water", "air", "earth"].filter((e) => !count[e]); if (miss.length === 1 || miss.length === 2) add("missing", cross.element[miss[0]!]!.miss); }
    const maj = cards.filter((c) => c.n <= 22).length;
    if (maj < n && !plan.minors) add("major", cross.major[maj / n >= 0.5 ? "many" : maj ? "some" : "none"]);
    const rev = cards.filter((c) => c.rev).length;
    add("reversed", cross.rev[rev / n > 0.5 ? "many" : rev ? "some" : "none"]);
    const ranks: Record<number, number> = {}; for (const c of cards) { const m = minorOf(c.n); if (m && m.rank <= 10) ranks[m.rank] = (ranks[m.rank] ?? 0) + 1; }
    for (const [r, k] of Object.entries(ranks)) if (k > 1) add("number", cross.rank[r]);
    const courts = cards.map((c) => minorOf(c.n)?.rank ?? 0).filter((r) => r > 10);
    if (courts.length > 2) add("court", cross.courtMany); else for (const r of uniq(courts)) add("court", cross.court[String(r)]);
  }
  const pairs: Reading["pairs"] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const [a, b] = [cards[i]!, cards[j]!], t = cross.pairs[[a.n, b.n].sort((x, y) => x - y).join("-")]; if (t && a.n <= 22 && b.n <= 22) pairs.push({ a: a.name, b: b.name, text: t[l] }); }
  // The card of synthesis: the numbers of the cards added and brought back within 22 (22 = the Fool).
  let sum = cards.reduce((s, c) => s + (minorOf(c.n)?.rank ?? c.n), 0); while (sum > 22) sum = String(sum).split("").reduce((s, d) => s + Number(d), 0);
  const sf = face(sum), synthesis = n >= 3 && !plan.minors ? { n: sum, name: sf.name, img: sf.img, page: sf.page, text: couture ? sf.style : classicWith(sum, l, cp[String(sum)]).up } : null;
  const byTone = cards.map((c, i) => [c.tone, i] as const).sort((a, b) => b[0] - a[0]), ally = n >= 3 && byTone[0]![0] > 0.2 ? byTone[0]![1] : null, low = byTone[n - 1]!, obstacle = n >= 3 && low[0] < 0 ? low[1] : null;
  const time = cross.element[top[0]]!.time[l], key = plan.pos.findIndex((x) => /advice|step/i.test(x.name.en)), lead = cards[key >= 0 ? key : ally ?? n - 1]!;
  const kind: Asked | null = plan.yesno ? "yesno" : askedOf(q);
  const court = cards.find((c) => (minorOf(c.n)?.rank ?? 0) > 10), yes = plan.yesno ? tone * 0.5 + last.tone * 0.7 : tone;
  const answer = !kind || couture ? null : { kind, text: fill(SAY.answer[kind][l], {
    time, y: cross.yes[yes > 0.22 ? "yes" : yes < -0.1 ? "no" : "maybe"]![l], c: (kind === "who" ? court ?? lead : kind === "why" ? first : kind === "what" ? cards[byTone[0]![1]]! : lead).name,
    t: kind === "who" ? (court ? cross.court[String(minorOf(court.n)!.rank)]![l] : lead.text) : kind === "how" ? lead.tip : kind === "why" ? first.text : kind === "what" ? cards[byTone[0]![1]]!.text : last.tip,
  }) };
  // F19: the whole reading in one sentence: the card that leads it and its heart.
  const heart = CORE[String(lead.n)]![lead.rev && way === "contrary" ? 1 : 0][l], short = { i: cards.indexOf(lead), text: fill(pickOf(SHORT[lead.tone < -0.1 ? (mood === "high" ? "but" : "knot") : mood], cards.map((c) => c.n))[l], { c: lead.call, h: heart }) };
  const sky = cards.map((c) => (c.n <= 22 ? ARCANUM_SKY[c.n]?.sign : SUIT[minorOf(c.n)!.suit].signs[0])).find(Boolean) ?? null;
  const whole = tarotRooms[o.room].whole ? tellWhole({ cards: cards.map((c, i) => ({ n: c.n, rev: c.rev, name: c.call, tone: c.tone, element: c.element, at: placeOf(plan.pos[i]!.name.en, plan.pos[i]!.hint.en) })), topic: couture ? "style" : topic, lang: l, ally, obstacle, asked: kind, time, sum, daily: plan.minors }) : [];
  return {
    whole, short, minors: !!plan.minors, wearFirst: !!plan.wear,
    room: o.room, spread: { id: plan.id, name: plan.name[l] }, topic, cards, tone, ties: tarotRooms[o.room].dignity ? ties : [], tiesText, extra, me, duo, way,
    open: `${n > 1 ? fill(SAY.open.many[l], { a: first.call, b: last.call }) : fill(SAY.open.one[l], { a: first.call })} ${couture ? "" : cross.tone[mood]![l]}`.trim(),
    answer, crossings: couture ? crossings.filter((c) => c.k === "element" || c.k === "mix") : crossings, pairs: couture ? [] : pairs, synthesis, ally, obstacle, time,
    steps: uniq([lead, last, first, ...cards].map((c) => c.tip)).slice(0, Math.min(3, n)),
    look: { words: uniq(cards.flatMap((c) => c.kw)).slice(0, 6), palette: uniq(cards.flatMap((c) => c.palette)).slice(0, 7), fabrics: uniq(order.map(([e]) => cross.fabric[e]![l])).slice(0, 2), sign: sky, wear: lead.style, avoid: (obstacle !== null ? cards[obstacle]! : last).shadow },
  };
}

/** The face of one card, before the reading: the card that jumped out of the deck is shown at once (E33), and the grid of «my own deck» needs the 78 faces (E36). */
export async function tarotFaces(room: Room, deckSlug: string, l: Lang, only?: number): Promise<{ n: number; name: string; img: string }[]> {
  const [oracle, mp, { features }] = await Promise.all([getOracle(), minorPatches(), getSettings()]), deck = room === "couture" ? oracle.decks.find((d) => d.slug === "venus") : oracle.decks.find((d) => d.slug === deckSlug) ?? oracle.decks[0], majors = withDeck(oracle.arcana, deck), full = isFull(deck);
  return Array.from({ length: full ? 78 : 22 }, (_, i) => i + 1).filter((n) => !only || n === only).map((n) => {
    const m = minorOf(n);
    if (m) { const p = mp[minorSlug(m.suit, m.rank)]; const own = p?.name?.[l]?.trim(), base = minorName(m.suit, m.rank)[l]; return { n, name: own && own !== base ? `${own} (${base})` : base, img: deck?.cards?.[String(n)] || (deck?.slug === "rws" ? minorClassic(m.suit, m.rank, true) : p?.image || minorImage(m.suit, m.rank, true)) }; }
    const a = majors.find((x) => x.n === n)!; return { n, name: room === "couture" && features.fashionClassicNames === false ? a.title[l] : a.full[l], img: typeof a.image === "string" ? a.image : a.image.src };
  });
}
/** Upright and reversed meaning of the 78 cards, with the changes made in the dashboard: for the notebook (E57). */
export async function oursIn(l: Lang): Promise<Record<number, [string, string]>> { const p = await classicPatches(); return Object.fromEntries(Array.from({ length: 78 }, (_, i) => { const c = classicWith(i + 1, l, p[String(i + 1)]); return [i + 1, [c.up, c.rev]]; })); }
