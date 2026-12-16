/**
 * Text AI settings (site_settings key `ai`), used by Admin › AI › Assistant and text studio and by the Supabase
 * Edge Function `hov-ai` (which keeps its own copy of these defaults: change both together).
 */
export const AI_TASKS = ["agent", "write", "translate", "summary"] as const;
export type AiTask = (typeof AI_TASKS)[number];
export const AI_TOOLS = ["stats", "orders", "products", "members", "readings", "app", "ai"] as const;
export type AiToolKey = (typeof AI_TOOLS)[number];

export type AiSettings = {
  on: boolean;
  /** Models tried in order for each task, written "provider:model". */
  models: Record<AiTask, string[]>;
  /** House style added to every brief (tone, words to use or avoid…). */
  persona: string;
  temperature: number;
  maxTokens: number;
  timeout: number;
  /** What the assistant may read. */
  tools: Record<AiToolKey, boolean>;
};

export const AI_DEFAULT: AiSettings = {
  on: true,
  models: {
    agent: ["ovh:DeepSeek-V4.1-Flash-1017", "nano:deepseek/deepseek-v4.1-flash", "arliai:Qwen3.8-27B", "ovh:Meta-Llama-3_3-70B-Instruct"],
    write: ["ovh:DeepSeek-V4.1-Flash-1017", "arliai:Qwen3.8-27B", "nano:google/gemma-4-31b-it"],
    translate: ["ovh:Meta-Llama-3_3-70B-Instruct", "ovh:DeepSeek-V4.1-Flash-1017", "arliai:Qwen3.8-27B"],
    summary: ["ovh:DeepSeek-V4.1-Flash-1017", "ovh:Meta-Llama-3_3-70B-Instruct", "arliai:Qwen3.8-27B"],
  },
  persona: "",
  temperature: 0.5,
  maxTokens: 1800,
  timeout: 45,
  tools: { stats: true, orders: true, products: true, members: true, readings: true, app: true, ai: true },
};

/** Providers of `hov-ai` (all OpenAI-compatible). secret = Supabase secret name; "" = works without a key. */
export const AI_PROVIDERS: { k: string; name: string; secret: string; site: string; kind: "sub" | "nokey" | "free" | "paid" }[] = [
  { k: "ovh", name: "OVHcloud AI Endpoints", secret: "", site: "https://endpoints.ai.cloud.ovh.net", kind: "nokey" },
  { k: "kilo", name: "Kilo Gateway (free models)", secret: "", site: "https://kilo.ai", kind: "nokey" },
  { k: "nano", name: "NanoGPT", secret: "NANOGPT_API_KEY", site: "https://nano-gpt.com", kind: "sub" },
  { k: "arliai", name: "ArliAI", secret: "ARLIAI_API_KEY_TEXT", site: "https://www.arliai.com", kind: "sub" },
  { k: "groq", name: "Groq", secret: "GROQ_API_KEY", site: "https://console.groq.com/keys", kind: "free" },
  { k: "gemini", name: "Google Gemini (AI Studio)", secret: "GEMINI_API_KEY", site: "https://aistudio.google.com/apikey", kind: "free" },
  { k: "openrouter", name: "OpenRouter (:free models)", secret: "OPENROUTER_API_KEY", site: "https://openrouter.ai/keys", kind: "free" },
  { k: "mistral", name: "Mistral", secret: "MISTRAL_API_KEY", site: "https://console.mistral.ai/api-keys", kind: "free" },
];

const num = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};

export function normalizeAi(v: unknown): AiSettings {
  const o = (v && typeof v === "object" ? v : {}) as Partial<AiSettings>;
  const models = {} as Record<AiTask, string[]>;
  for (const t of AI_TASKS) {
    const l = Array.isArray(o.models?.[t]) ? o.models![t].filter((m): m is string => typeof m === "string" && !!m.trim()).map((m) => m.trim()).slice(0, 6) : [];
    models[t] = l.length ? l : AI_DEFAULT.models[t];
  }
  const tools = {} as Record<AiToolKey, boolean>;
  for (const k of AI_TOOLS) tools[k] = typeof o.tools?.[k] === "boolean" ? o.tools[k] : true;
  return {
    on: typeof o.on === "boolean" ? o.on : true,
    models,
    persona: typeof o.persona === "string" ? o.persona.slice(0, 1500) : "",
    temperature: num(o.temperature, 0, 1.5, AI_DEFAULT.temperature),
    maxTokens: Math.round(num(o.maxTokens, 256, 8000, AI_DEFAULT.maxTokens)),
    timeout: Math.round(num(o.timeout, 10, 90, AI_DEFAULT.timeout)),
    tools,
  };
}
