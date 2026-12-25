import { normalizeReportPrompts } from "./ai-prompts";
import type { GenPolicy } from "./gen-policy";
/**
 * AI generators (reports): products that the AI of the house writes on demand, free or paid, on the site and in
 * the HOV APP. Saved in site_settings key `ai_gen` ({on, showReviews, launch, products}); the defaults are in
 * gen-defaults.json (merged under what the house saved). Orders: table `gen_orders` (RPC `gen_order`), text written
 * by the edge function `hov-gen` with the model chain of the product (empty = Admin › AI › Models › write).
 * The numbers of the report (matrix, numerology, Chinese zodiac…) are computed here, in the browser, and sent with the
 * order (`input.calc`): the AI only explains them.
 */
import DEF from "./gen-defaults.json";
import { matrixPro, couplePro, relationArcanum, chakraMap, ageLine } from "./matrix-pro";
import { arcana, numerology, personalCycles, reduce, yearArcanum, letters, LETTER, VOWELS } from "./numerology";
import { nextPhase } from "./sky";

export type GL = { pl: string; en: string; it: string };
/** `ph` = example shown inside the field, `help` = a line under it telling how to fill it. */
export type GenField = { k: string; t: "text" | "name" | "date" | "time" | "textarea" | "select" | "number" | "city"; l: GL; req?: boolean; o?: { v: string; l: GL }[]; ph?: GL; help?: GL };
/** natal = the full birth chart, computed by /api/natal when the order is sent (needs fields date, time?, city?). */
export type GenCalc = "matrix" | "couple" | "numerology" | "year" | "chinese" | "name" | "natal" | "none";
export type GenProduct = {
  active: boolean;
  place: "site" | "app" | "both";
  order: number;
  icon: string;
  image: string;
  title: GL;
  short: GL;
  bullets: GL;
  badge: GL;
  disclaimer: GL;
  price: { pln: number; eur: number; oldPln: number; oldEur: number };
  credits: number;
  access: "free" | "account" | "paid";
  fields: GenField[];
  calc: GenCalc;
  brief: string;
  sections: string;
  words: [number, number];
  models: string[];
  temperature: number;
  maxTokens: number;
  minLength: number;
  system: string;
  gift: boolean;
  voice: boolean;
  pdf: boolean;
  email: boolean;
  perDay: number;
  /** What this product changes in the house writing rules (empty = like the house). */
  policy?: Partial<GenPolicy>;
};
/** How reports look (Admin › Reports › Look): header, pictures in the text, «Explain it simply», PDF layout. */
export type GenLook = {
  /** «plain»: the soft gradient (default); «image»: the product's picture, lightened, behind the whole header. */
  header: "plain" | "image";
  /** «image»: how much of the picture shows through (%, 5–60) and whether the House of Venus logo sits on top. */
  headerPic: number;
  headerLogo: boolean;
  /** «image» header, fully editable: the picture fades from the top down; the texts sit on a plate (colour + %); colours
   *  of the title and of the small line above it ("" = the house colours); where the logo and the texts sit. */
  headerFade: boolean;
  plate: boolean;
  plateColor: string;
  plateAlpha: number;
  titleColor: string;
  kickerColor: string;
  logoColor: string;
  logoAlign: "left" | "center" | "right";
  textAlign: "left" | "center" | "right";
  /** Small pictures in the text, chosen by the kind of report (sign emblem, planet, number, cards). */
  inText: boolean;
  inTextMax: number;
  /** The big chart in the middle (matrix, square or zodiac wheel). */
  chart: boolean;
  explain: boolean;
  /** Empty = the same models as the report. */
  explainModel: string;
  /** flow: page breaks of the PDF — smart (titles kept with their text, default), section (every title on a new page), classic (as before). */
  pdf: { bannerH: number; cardW: number; titleSize: number; imageMaxH: number; stripH: number; flow: "linear" | "smart" | "section" | "classic" };
};
export const LOOK_DEFAULT: GenLook = { header: "plain", headerPic: 35, headerLogo: true, headerFade: true, plate: true, plateColor: "#FBF6EE", plateAlpha: 86, titleColor: "", kickerColor: "", logoColor: "", logoAlign: "center", textAlign: "left", inText: true, inTextMax: 5, chart: true, explain: true, explainModel: "", pdf: { bannerH: 150, cardW: 56, titleSize: 24.5, imageMaxH: 300, stripH: 120, flow: "linear" } };
const hexOr = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d);
export function normalizeLook(v: unknown): GenLook {
  const o = (v && typeof v === "object" ? v : {}) as Partial<GenLook>;
  const n = (x: unknown, d: number, lo: number, hi: number) => (Number.isFinite(Number(x)) ? Math.min(hi, Math.max(lo, Math.round(Number(x)))) : d);
  const pdf = (o.pdf ?? {}) as Partial<GenLook["pdf"]>;
  return {
    header: o.header === "image" ? "image" : "plain",
    headerPic: n(o.headerPic, 35, 5, 100),
    headerLogo: o.headerLogo !== false,
    headerFade: o.headerFade !== false,
    plate: o.plate !== false,
    plateColor: hexOr(o.plateColor, "#FBF6EE"),
    plateAlpha: n(o.plateAlpha, 86, 0, 100),
    titleColor: hexOr(o.titleColor, ""),
    kickerColor: hexOr(o.kickerColor, ""),
    logoColor: hexOr(o.logoColor, ""),
    logoAlign: o.logoAlign === "left" || o.logoAlign === "right" ? o.logoAlign : "center",
    textAlign: o.textAlign === "center" || o.textAlign === "right" ? o.textAlign : "left",
    inText: o.inText !== false,
    inTextMax: n(o.inTextMax, 5, 0, 8),
    chart: o.chart !== false,
    explain: o.explain !== false,
    explainModel: typeof o.explainModel === "string" ? o.explainModel.trim().slice(0, 160) : "",
    pdf: { bannerH: n(pdf.bannerH, 150, 110, 220), cardW: n(pdf.cardW, 56, 44, 120), titleSize: n(pdf.titleSize, 24.5, 18, 34), imageMaxH: n(pdf.imageMaxH, 300, 120, 420), stripH: n(pdf.stripH, 120, 70, 200), flow: pdf.flow === "smart" || pdf.flow === "section" || pdf.flow === "classic" ? pdf.flow : "linear" },
  };
}

export type GenSettings = { /** Idea 48: the same report a year later costs less (days since the last one, percent). Read by the database too (gen_again_for). */ again?: { days: number; percent: number }; /** The automatic mark of the reports (Admin › Reports › Quality). */ quality?: { on: boolean; min: number }; look: GenLook; on: boolean; showReviews: boolean; launch: boolean; products: Record<string, GenProduct>; /** The house writing rules (Admin › AI › Generators › Rules). */ policy: Partial<GenPolicy>; /** The texts sent to the models (Admin › Reports › AI rules › Prompts); defaults in lib/ai-prompts.ts. */ prompts?: unknown; /** Retries, alerts, refunds (Admin › AI › Generators › Problems). */ recovery?: Record<string, unknown>; /** «AI made simple»: how each report picks its models (auto | opt | custom | mix); the models themselves are in products[k].policy.models. */ simple?: Record<string, "auto" | "opt" | "custom" | "mix"> };

export const GEN_AGAIN = { days: 335, percent: 20 };
export const GEN_DEFAULT = { ...(DEF as unknown as GenSettings), look: LOOK_DEFAULT } as GenSettings;
export const GEN_KEYS = Object.keys(GEN_DEFAULT.products);

/** What the house saved, on top of the defaults (new default products appear, deleted custom ones stay deleted). */
export function normalizeGen(v: unknown): GenSettings {
  const s = (v && typeof v === "object" ? v : {}) as Partial<GenSettings>;
  const saved = (s.products && typeof s.products === "object" ? s.products : {}) as Record<string, Partial<GenProduct>>;
  const products: Record<string, GenProduct> = {};
  for (const [k, d] of Object.entries(GEN_DEFAULT.products)) products[k] = { ...d, ...(saved[k] ?? {}) } as GenProduct;
  for (const [k, p] of Object.entries(saved)) if (!products[k] && p && typeof p === "object") products[k] = { ...GEN_DEFAULT.products.first_letter!, ...p, calc: (p.calc ?? "none") as GenCalc } as GenProduct;
  const lim = (v: unknown, d: number, lo: number, hi: number) => (v !== "" && v != null && Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Math.round(Number(v)))) : d);
  return { look: normalizeLook(s.look), again: { days: lim(s.again?.days, GEN_AGAIN.days, 30, 730), percent: lim(s.again?.percent, GEN_AGAIN.percent, 0, 90) }, on: s.on !== false, showReviews: s.showReviews !== false, launch: s.launch === true, products, policy: s.policy && typeof s.policy === "object" ? s.policy : {}, ...(s.prompts && typeof s.prompts === "object" ? { prompts: normalizeReportPrompts(s.prompts) } : {}), ...(s.recovery && typeof s.recovery === "object" ? { recovery: s.recovery } : {}), ...(s.quality && typeof s.quality === "object" ? { quality: { on: s.quality.on !== false, min: Math.max(40, Math.min(95, Number(s.quality.min) || 70)) } } : {}), ...(s.simple && typeof s.simple === "object" ? { simple: Object.fromEntries(Object.entries(s.simple).filter(([, v]) => ["auto", "opt", "custom", "mix"].includes(String(v)))) as GenSettings["simple"] } : {}) };
}

export const genList = (g: GenSettings, place: "site" | "app") =>
  Object.entries(g.products)
    .filter(([, p]) => p.active && (p.place === "both" || p.place === place))
    .sort((a, b) => a[1].order - b[1].order);

export const gl = (x: GL | undefined, locale: string) => (x ? (x as Record<string, string>)[locale] || x.en || x.pl || "" : "");

/** Chinese animal, element and polarity (the year starts at the second new moon after the winter solstice). */
const ANIMALS = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig"];
const ELEMENTS = ["wood", "fire", "earth", "metal", "water"];
export function chineseOf(date: string) {
  const [y] = date.split("-").map(Number) as [number];
  const first = nextPhase(0, new Date(Date.UTC(y - 1, 11, 21)));
  const cny = nextPhase(0, new Date(first.getTime() + 86_400_000 * 3));
  const year = new Date(`${date}T12:00:00Z`) < cny ? y - 1 : y;
  const animal = ANIMALS[(((year - 4) % 12) + 12) % 12]!;
  const stem = (((year - 4) % 10) + 10) % 10;
  return { year, animal, element: ELEMENTS[Math.floor(stem / 2)]!, polarity: stem % 2 === 0 ? "yang" : "yin", newYear: cny.toISOString().slice(0, 10) };
}

const nameNum = (s: string, pick: (c: string) => boolean = () => true) => reduce([...letters(s)].filter(pick).reduce((a, c) => a + (LETTER[c] ?? 0), 0));

/** Pythagorean grid (how many times each digit 1–9 appears in the birth date and its working numbers). */
function grid(date: string) {
  const ds = date.replace(/\D/g, "");
  const sum = (s: string) => [...s].reduce((a, x) => a + Number(x), 0);
  const w1 = sum(ds), w2 = sum(String(w1)), w3 = w1 - 2 * Number(ds[6] === "0" ? ds[7] : ds[6]), w4 = sum(String(Math.abs(w3)));
  const all = ds + w1 + w2 + Math.abs(w3) + w4;
  const out: Record<number, number> = {};
  for (let i = 1; i <= 9; i++) out[i] = [...all].filter((c) => c === String(i)).length;
  return out;
}

/** The numbers behind a report, computed in the browser and sent with the order. */
export function genCalc(calc: GenCalc, v: Record<string, string>, now = new Date()): Record<string, unknown> {
  const ok = (d?: string) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);
  try {
    if (calc === "matrix" && ok(v.date)) {
      const m = matrixPro(v.date!);
      const age = (now.getTime() - new Date(v.date!).getTime()) / 31_557_600_000;
      const line = ageLine(m);
      const cur = line.reduce((b, p) => (p.age <= age ? p : b), line[0]!);
      return { method: "Destiny Matrix, Ladini method", points: m, chakras: chakraMap(m), age: Math.floor(age), currentPeriod: cur, yearArcanum: yearArcanum(v.date!, now.getFullYear()) };
    }
    if (calc === "couple" && ok(v.date) && ok(v.date2)) {
      return { method: "Couple Destiny Matrix, Ladini method", couple: couplePro(v.date!, v.date2!), personA: { centre: matrixPro(v.date!).E }, personB: { centre: matrixPro(v.date2!).E }, relationNumber: ok(v.since) ? relationArcanum(v.since!) : null };
    }
    if ((calc === "numerology" || calc === "year") && ok(v.date)) {
      const n = numerology(v.date!, v.name || null, now);
      const [, mo, d] = v.date!.split("-").map(Number) as [number, number, number];
      const y = calc === "year" ? Number(v.year) || now.getFullYear() : now.getFullYear();
      const py = reduce(reduce(d) + reduce(mo) + reduce(y), false);
      const months = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, personalMonth: reduce(py + i + 1, false) }));
      const lp = reduce(n.lifePath, false);
      const debts = [13, 14, 16, 19].filter((k) => [d, mo + d, reduce(mo) + reduce(d) + reduce(y, false)].includes(k));
      const pin = [reduce(mo + d, false), reduce(d + reduce(y, false), false)];
      return { method: "Pythagorean numerology", ...n, maturity: n.expression ? reduce(n.lifePath + n.expression) : null, grid: grid(v.date!), karmicDebts: debts, pinnacles: [pin[0], pin[1], reduce(pin[0]! + pin[1]!, false), reduce(reduce(mo, false) + reduce(y, false), false)], firstPinnacleEndsAt: 36 - lp, year: y, personalYear: py, yearArcanum: yearArcanum(v.date!, y), months, cycles: personalCycles(v.date!, now), destinyMatrixCentre: matrixPro(v.date!).E };
    }
    if (calc === "chinese" && ok(v.date)) return { method: "Chinese zodiac", ...chineseOf(v.date!), currentYear: chineseOf(`${now.getFullYear()}-06-01`) };
    if (calc === "name") {
      const b = v.brand ?? "";
      return { method: "Pythagorean numerology of a name", name: b, total: nameNum(b), vowels: nameNum(b, (c) => VOWELS.has(c)), consonants: nameNum(b, (c) => !VOWELS.has(c)), founderLifePath: ok(v.date) ? numerology(v.date!).lifePath : null, arcanum: arcana([...letters(b)].reduce((a, c) => a + (LETTER[c] ?? 0), 0)) };
    }
  } catch {
    /* bad input: the AI gets the raw fields */
  }
  return {};
}

export type GenOrder = { id: string; number: number; product: string; status: string; method: string | null; price: number; currency: string; credits: number; title: string | null; body: string | null; created_at: string; ready_at: string | null; lang: string; input: Record<string, unknown>; gift: Record<string, string> | null; is_test: boolean; error: string | null; email?: string | null; user_id?: string | null; model?: string | null; tries?: number; updated_at?: string; next_at?: string | null; rounds?: number; chain_pos?: number; cur_model?: string | null; warned_at?: string | null; alerted_at?: string | null; refund_due?: boolean; refunded_at?: string | null; resolved_at?: string | null; paid_at?: string | null; /** What the house changed in how the report looks (banner, facts, cards, pictures). */ layout?: { banner?: boolean; facts?: boolean; cards?: boolean; chart?: boolean; images?: { url: string; caption?: string }[] } | null; body_ai?: string | null; edited_at?: string | null };
export const GEN_STATUS = ["pending", "paid", "generating", "retry", "ready", "failed", "cancelled", "refunded"] as const;

/** The «about N–M minutes» the buyer reads while a report is written (Admin › reports › Problems › Recovery rules). */
export function genEta(g: GenSettings): [number, number] {
  const r = (g.recovery ?? {}) as { etaMin?: unknown; etaMax?: unknown };
  const a = Math.max(1, Math.min(60, Number(r.etaMin) || 3));
  return [a, Math.max(a, Math.min(120, Number(r.etaMax) || 10))];
}
