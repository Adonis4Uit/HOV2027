/**
 * How the AI writes everything it generates for the site and the app (reports, readings, texts): which models,
 * in which order, in which style, what it may know. One house policy (site_settings `ai_gen`.policy) and, on top,
 * what a single product changes (`ai_gen`.products[key].policy). Pure, no imports: the Edge Function hov-gen
 * imports this same file.
 */

export type GenMode = "ladder" | "single" | "pick" | "random";
export type GenCost = "any" | "free" | "freeFirst" | "paid";
export type GenTone = "house" | "warm" | "elegant" | "poetic" | "plain" | "direct" | "playful";
export type GenLevel = "simple" | "standard" | "expert";
export type GenKnow = { name: boolean; birth: boolean; place: boolean; gift: boolean; house: boolean; shop: boolean };

export type GenPolicy = {
  /** ladder = the models in order until one writes; single = only the first; pick = the first `n`; random = `n` in a random order. */
  mode: GenMode;
  n: number;
  /** "provider:model", in order. Empty = the product's own list, then the house «write» chain. */
  models: string[];
  /** Models or whole providers ("provider" or "provider:model") never used. */
  exclude: string[];
  /** free = only free services; freeFirst = free ones first, then the others; paid = only paid ones. */
  cost: GenCost;
  /** When every chosen model fails, try the house «write» chain before giving up. */
  fallback: boolean;
  /** Always the cheapest way first: free services, then those in an active subscription, then pay per use (API credit). */
  priority: boolean;
  /** Check that titles and text are in the language asked; translate or try the next model when not. */
  langCheck: boolean;
  /** Remove stray symbols, markdown, chatty openings and empty sections. */
  clean: boolean;
  tone: GenTone;
  level: GenLevel;
  /** 50–150 (%) of the product's word range. */
  length: number;
  /** Words, topics or claims to leave out (one per line). */
  avoid: string;
  /** House rules added to every prompt. */
  extra: string;
  /** What the AI may know. */
  know: GenKnow;
  /** Settings of single models ("provider:model" → temperature, max tokens, thinking, wait), on top of the product's. */
  opts: Record<string, ModelOpts>;
};
export type ModelOpts = { temperature?: number; maxTokens?: number; reasoning?: "" | "low" | "medium" | "high"; timeout?: number };

export const GEN_POLICY_DEFAULT: GenPolicy = {
  mode: "ladder",
  n: 3,
  models: [],
  exclude: [],
  cost: "any",
  fallback: true,
  priority: true,
  langCheck: true,
  clean: true,
  tone: "house",
  level: "standard",
  length: 100,
  avoid: "",
  extra: "",
  know: { name: true, birth: true, place: true, gift: true, house: true, shop: false },
  opts: {},
};

const MODES: GenMode[] = ["ladder", "single", "pick", "random"];
const COSTS: GenCost[] = ["any", "free", "freeFirst", "paid"];
const TONES: GenTone[] = ["house", "warm", "elegant", "poetic", "plain", "direct", "playful"];
const LEVELS: GenLevel[] = ["simple", "standard", "expert"];
/** "ovh:ovh:Model" (a picker that added the provider twice) → "ovh:Model". */
export const fixModel = (m: string) => m.trim().replace(/^([a-z0-9_-]+):(?:\1:)+/i, "$1:");
const strs = (v: unknown) => (Array.isArray(v) ? [...new Set(v.map(String).map(fixModel).filter(Boolean))].slice(0, 30) : []);
const num = (v: unknown, lo: number, hi: number) => (v === "" || v == null || !Number.isFinite(Number(v)) ? undefined : Math.min(hi, Math.max(lo, Number(v))));
function cleanOpts(v: unknown): Record<string, ModelOpts> {
  if (!v || typeof v !== "object") return {};
  const out: Record<string, ModelOpts> = {};
  for (const [k, o] of Object.entries(v as Record<string, Partial<ModelOpts>>).slice(0, 40)) {
    if (!o || typeof o !== "object") continue;
    const x: ModelOpts = { temperature: num(o.temperature, 0, 2), maxTokens: num(o.maxTokens, 200, 32000), timeout: num(o.timeout, 10, 150), reasoning: ["low", "medium", "high"].includes(String(o.reasoning)) ? (o.reasoning as ModelOpts["reasoning"]) : undefined };
    for (const key of Object.keys(x) as (keyof ModelOpts)[]) if (x[key] === undefined) delete x[key];
    if (Object.keys(x).length) out[fixModel(k)] = x;
  }
  return out;
}

/** A saved policy, cleaned up; missing values come from `base` (the house policy for a product, the defaults for the house). */
export function normalizePolicy(v: unknown, base: GenPolicy = GEN_POLICY_DEFAULT): GenPolicy {
  const d = (v && typeof v === "object" ? v : {}) as Partial<GenPolicy> & { know?: Partial<GenKnow> };
  const k = (d.know ?? {}) as Partial<GenKnow>;
  return {
    mode: MODES.includes(d.mode as GenMode) ? (d.mode as GenMode) : base.mode,
    n: Number.isFinite(Number(d.n)) ? Math.min(10, Math.max(1, Math.round(Number(d.n)))) : base.n,
    models: Array.isArray(d.models) ? strs(d.models) : base.models,
    exclude: Array.isArray(d.exclude) ? strs(d.exclude) : base.exclude,
    cost: COSTS.includes(d.cost as GenCost) ? (d.cost as GenCost) : base.cost,
    fallback: typeof d.fallback === "boolean" ? d.fallback : base.fallback,
    priority: typeof d.priority === "boolean" ? d.priority : (base.priority ?? true),
    langCheck: typeof d.langCheck === "boolean" ? d.langCheck : base.langCheck,
    clean: typeof d.clean === "boolean" ? d.clean : base.clean,
    tone: TONES.includes(d.tone as GenTone) ? (d.tone as GenTone) : base.tone,
    level: LEVELS.includes(d.level as GenLevel) ? (d.level as GenLevel) : base.level,
    length: Number.isFinite(Number(d.length)) ? Math.min(150, Math.max(50, Math.round(Number(d.length)))) : base.length,
    avoid: typeof d.avoid === "string" ? d.avoid.slice(0, 2000) : base.avoid,
    extra: typeof d.extra === "string" ? d.extra.slice(0, 3000) : base.extra,
    know: Object.fromEntries((Object.keys(base.know) as (keyof GenKnow)[]).map((x) => [x, typeof k[x] === "boolean" ? k[x] : base.know[x]])) as GenKnow,
    opts: d.opts && typeof d.opts === "object" ? cleanOpts(d.opts) : (base.opts ?? {}),
  };
}

/** The product's own policy: only what it changes overrides the house (an empty value = like the house). */
export function productPolicy(house: GenPolicy, own: unknown): GenPolicy {
  if (!own || typeof own !== "object") return house;
  const o = own as Partial<GenPolicy>;
  const merged = normalizePolicy({ ...own, opts: { ...(house.opts ?? {}), ...(o.opts ?? {}) }, models: o.models?.length ? o.models : house.models, avoid: [house.avoid, o.avoid].filter(Boolean).join("\n"), extra: [house.extra, o.extra].filter(Boolean).join("\n") }, house);
  return merged;
}

const provOf = (m: string) => (m.includes(":") ? m.slice(0, m.indexOf(":")) : m);

/**
 * The models to try, in order. `list` = policy models, else the product's, else the house chain; `free(m)` says
 * whether a model costs nothing; `off` = providers switched off in Admin › AI.
 */
export function modelChain(p: GenPolicy, lists: { product: string[]; house: string[]; fallback: string[] }, free: (m: string) => boolean, off: string[] = [], tier?: (m: string) => number): string[] {
  const base = p.models.length ? p.models : lists.product.length ? lists.product : lists.house.length ? lists.house : lists.fallback;
  const banned = (m: string) => off.includes(provOf(m)) || p.exclude.some((x) => x === m || (!x.includes(":") && x === provOf(m)));
  let xs = [...new Set(base)].filter((m) => !banned(m));
  if (p.cost === "free") xs = xs.filter(free);
  else if (p.cost === "paid") xs = xs.filter((m) => !free(m));
  else if (p.cost === "freeFirst") xs = [...xs.filter(free), ...xs.filter((m) => !free(m))];
  if (p.mode === "random") xs = xs.map((m) => [Math.random(), m] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  if (p.mode === "single") xs = xs.slice(0, 1);
  else if (p.mode === "pick" || p.mode === "random") xs = xs.slice(0, p.n);
  if (p.fallback && p.mode !== "single") {
    const more = [...lists.house, ...lists.fallback].filter((m) => !xs.includes(m) && !banned(m) && (p.cost !== "free" || free(m)) && (p.cost !== "paid" || !free(m)));
    xs = [...xs, ...more];
  }
  // Free → subscription → pay per use, keeping the chosen order inside each group (stable sort).
  if (p.priority !== false && tier) xs = xs.map((m, i) => [tier(m), i, m] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
  return xs;
}

const TONE_RULE: Record<GenTone, string> = {
  house: "",
  warm: "Tone: warm, close and encouraging, like a trusted friend who knows astrology.",
  elegant: "Tone: elegant and refined, like a couture magazine; measured sentences.",
  poetic: "Tone: poetic and evocative, with images and rhythm, but always clear.",
  plain: "Tone: plain and clear; short sentences, everyday words.",
  direct: "Tone: direct and practical; concrete advice, no filler.",
  playful: "Tone: light and playful, with gentle humour, never silly.",
};
const LEVEL_RULE: Record<GenLevel, string> = {
  simple: "Explain every astrological or numerological term in simple words; the reader is a beginner.",
  standard: "",
  expert: "The reader knows astrology and numerology: you may use technical terms and go deeper.",
};

/** The brand is always written «House of Venus» (owner's rule, 25/12/2026): never «the house», «la casa», «la maison», «dom». */
export const BRAND_RULE = "The brand is always written «House of Venus», in every language: never call it «the house», «our house», «la casa», «la maison», «dom» or «nasz dom». The word house (casa, dom) is only for a real home or for the twelve astrological houses of a chart, and there write «astrological house» («casa astrologica», «dom astrologiczny») the first time.";

/** One line for every text written by the AI, whatever was asked. */
export const DELICATE_ALWAYS = "Never predict illness, pregnancy, healing, death, accidents or danger, and never frighten: if the person writes about health, grief, fear or violence, answer with warmth, send them to a doctor, to someone close or to 112, and use the reading only for care of oneself.";

/** The style lines added to the system prompt. */
export function styleRules(p: GenPolicy, langName: string): string {
  const avoid = p.avoid.split("\n").map((x) => x.trim()).filter(Boolean);
  return [
    TONE_RULE[p.tone],
    LEVEL_RULE[p.level],
    `Write EVERYTHING in ${langName}: every title and every sentence. Never mix languages, never leave words in another language (except proper names).`,
    "Formatting: each section starts with a line \"## Title\". No other markdown: no #, ###, **, lists with *, tables, code, emojis, HTML. Do not add notes about the text, word counts, greetings to the operator or questions at the end.",
    BRAND_RULE,
    DELICATE_ALWAYS,
    avoid.length ? `Never mention or include: ${avoid.join("; ")}.` : "",
    p.extra.trim(),
  ].filter(Boolean).join("\n");
}

/** The form data the AI may see: fields the policy hides are dropped (names, dates, places). */
export function allowedInput(p: GenPolicy, input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input ?? {})) {
    const key = k.toLowerCase();
    if (!p.know.name && /name|surname|imie|nome|brand|partner/.test(key)) continue;
    if (!p.know.birth && /date|birth|time|year|day|month/.test(key)) continue;
    if (!p.know.place && /city|place|country|town|miasto|citt/.test(key)) continue;
    out[k] = v;
  }
  return out;
}
