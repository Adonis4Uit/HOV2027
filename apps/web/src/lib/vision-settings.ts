/**
 * AI vision settings (site_settings key `vision`), shared by the Admin › AI dashboard, the site and the
 * Supabase Edge Function `hov-vision` (which keeps its own copy of these defaults: change both together).
 */
export type VisionSettings = {
  /** Master switch: off = every scan uses only the reading made on the phone. */
  on: boolean;
  /** Which tools ask the AI. */
  face: boolean;
  garment: boolean;
  wardrobe: boolean;
  /** The public site may ask the AI (the /scanner page). Off: only the HOV APP uses it. */
  site: boolean;
  /** Models tried in order; "arliai:Name" goes to ArliAI, any other name to NanoGPT. */
  models: string[];
  /** Photos per person per 24 h (guests = per network address). */
  guestDay: number;
  userDay: number;
  /** Face scan: lowest AI confidence (0–1) that replaces the phone's reading. */
  minConf: number;
  /** Spending cap in USD per 24 h for all photos together (0 = no cap). */
  dayBudget: number;
  /** Seconds each model may take before the next one is tried. */
  timeout: number;
  /** Extra instructions added to the AI's brief, per tool. */
  extraGarment: string;
  extraFace: string;
};

export const VISION_DEFAULT: VisionSettings = {
  on: true,
  face: true,
  garment: true,
  wardrobe: true,
  site: false,
  models: ["google/gemma-4-31b-it", "arliai:Qwen3.8-27B", "gemini:gemini-flash-latest", "qwen/qwen3.7-flash", "pollinations:openai", "ovh:qwen3-vl-30b-a3b"],
  guestDay: 6,
  userDay: 40,
  minConf: 0.55,
  dayBudget: 1,
  timeout: 30,
  extraGarment: "",
  extraFace: "",
};

/** USD per million tokens (input, output) of the models we know; the dashboard estimates costs with it. */
export const VISION_PRICES: Record<string, [number, number]> = {
  "google/gemma-4-31b-it": [0.11, 0.33],
  "google/gemma-4-26b-a4b-it": [0.0354, 0.0943],
  "qwen/qwen3.7-flash": [0.03, 0.13],
  "deepseek/deepseek-v4.1-flash": [0.0387, 0.4],
  "google/gemini-3.8-flash": [0.75, 3.75],
  "google/gemini-3.1-flash-lite": [0.25, 1.5],
  "anthropic/claude-haiku-5.5": [0.1, 0.5],
  "openai/gpt-5.6-luna": [0.2, 1.2],
};

/** Ready-made model chains for the dashboard. */
export const VISION_PRESETS: Record<"balanced" | "unlimited" | "cheap" | "best", string[]> = {
  balanced: VISION_DEFAULT.models,
  unlimited: ["arliai:Qwen3.8-27B", "google/gemma-4-31b-it", "qwen/qwen3.7-flash"],
  cheap: ["google/gemma-4-26b-a4b-it", "qwen/qwen3.7-flash", "arliai:Qwen3.8-27B"],
  best: ["google/gemini-3.8-flash", "google/gemma-4-31b-it", "arliai:Qwen3.8-27B"],
};

const num = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);

export function normalizeVision(v: unknown): VisionSettings {
  const o = (v && typeof v === "object" ? v : {}) as Partial<VisionSettings>;
  const models = Array.isArray(o.models) ? o.models.filter((m): m is string => typeof m === "string" && !!m.trim()).map((m) => m.trim()).slice(0, 6) : [];
  return {
    on: bool(o.on, VISION_DEFAULT.on),
    face: bool(o.face, VISION_DEFAULT.face),
    garment: bool(o.garment, VISION_DEFAULT.garment),
    wardrobe: bool(o.wardrobe, VISION_DEFAULT.wardrobe),
    site: bool(o.site, VISION_DEFAULT.site),
    models: models.length ? models : VISION_DEFAULT.models,
    guestDay: Math.round(num(o.guestDay, 0, 500, VISION_DEFAULT.guestDay)),
    userDay: Math.round(num(o.userDay, 0, 2000, VISION_DEFAULT.userDay)),
    minConf: num(o.minConf, 0, 1, VISION_DEFAULT.minConf),
    dayBudget: num(o.dayBudget, 0, 1000, VISION_DEFAULT.dayBudget),
    timeout: Math.round(num(o.timeout, 8, 60, VISION_DEFAULT.timeout)),
    extraGarment: typeof o.extraGarment === "string" ? o.extraGarment.slice(0, 800) : "",
    extraFace: typeof o.extraFace === "string" ? o.extraFace.slice(0, 800) : "",
  };
}
