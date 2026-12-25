/**
 * Text AI settings (site_settings key `ai`), used by Admin › AI › Assistant and text studio and by the Supabase
 * Edge Function `hov-ai` (which keeps its own copy of these defaults: change both together).
 */
export const AI_TASKS = ["agent", "write", "translate", "summary", "vision", "uncensored", "image"] as const;
export type AiTask = (typeof AI_TASKS)[number];
export const AI_TOOLS = ["stats", "orders", "products", "catalog", "members", "readings", "app", "ai", "wiki"] as const;
export type AiToolKey = (typeof AI_TOOLS)[number];

export type AiSettings = {
  /** AI total: off = no AI anywhere (site, app, both admin panels). */
  on: boolean;
  /** AI inside the site dashboard (Admin, AI Venus Mini, AI Venus Studio). */
  adminSite: boolean;
  /** AI inside the admin of the HOV APP. */
  adminApp: boolean;
  /** Staff (admin, editors) have no daily limits: reports, readings, scanners, «explain it simply» (default on). */
  staffUnlimited: boolean;
  /** Models tried in order for each task, written "provider:model". */
  models: Record<AiTask, string[]>;
  /** House style added to every brief (tone, words to use or avoid…). */
  persona: string;
  temperature: number;
  maxTokens: number;
  timeout: number;
  /** Default size of created images, "WxH". */
  imageSize: string;
  /** Style added to every image prompt (house look). */
  imageStyle: string;
  /** What the assistant may read. */
  tools: Record<AiToolKey, boolean>;
  /** Active subscriptions: models included in them cost 0 per call; the monthly fee is counted apart. */
  subs: AiSub[];
  /** «Venus + AI» (the AI knows House of Venus) or «Pure AI» (plain AI, no house context), per place. */
  brain: AiBrain;
  /** Services switched off (no subscription or credits left): their models are skipped everywhere until switched on. */
  off: string[];
  /** AI Venus Studio itself: its look and the password asked at the entrance. */
  studio: AiStudioLook;
  /** Where the keys of each provider come from: the Supabase function secrets, the keys pasted in the admin, or both
   *  (secrets first). Missing = both. Read by the Edge Functions (providers.ts loadKeys). */
  keysrc?: Record<string, KeySource>;
};
export type KeySource = "supabase" | "pasted" | "both";
/** Skins of AI Venus Studio: ivory (light), duo (plum side bar, light pages), night (the first dark look). */
export const STUDIO_SKINS = ["ivory", "duo", "night"] as const;
export type StudioSkin = (typeof STUDIO_SKINS)[number];
export type AiStudioLook = { skin: StudioSkin; /** Ask the Studio password at the entrance (once per browser session). */ gate: boolean };
export const AI_STUDIO_DEFAULT: AiStudioLook = { skin: "ivory", gate: true };
/** Places where an AI answers inside the dashboards and the app. */
export const AI_PLACES = ["chat", "text", "image", "vision", "quick", "uncensored"] as const;
export type AiPlace = (typeof AI_PLACES)[number];
export type AiMode = "venus" | "pure";
export type AiBrain = {
  /** Master switch: off = every place answers as Pure AI. */
  on: boolean;
  /** What the AI knows about House of Venus (English is best for every model; editable). */
  knowledge: string;
  places: Record<AiPlace, AiMode>;
  /** The team can switch Venus + AI / Pure AI by hand in the chat. */
  toggle: boolean;
};
export const AI_KNOWLEDGE = `House of Venus (houseofvenus.pl) is a fashion magazine and boutique of one-of-a-kind vintage and couture pieces, guided by the natal Venus, based in Poland.
- Shop: every piece is 1 of 1 (vintage or couture), with real photos, measurements, condition and era; each piece is matched to a Venus sign. Prices in PLN; EUR shown at the official NBP rate unless a piece has its own EUR price. Wishlist, discount codes, referral, shipping in Poland and Europe.
- Astrology: natal chart and Venus sign of every member, oracle with tarot decks (22 major arcana) and numbers, readings by an astrologer (paid), zodiac pages, horoscope and journal articles.
- Community: members (Venus Users) with profile, saved charts, newsletter, notices.
- HOV APP (/hovapp): the members' app with a digital wardrobe, scanners (garment, face colours, outfit, Venus sign of a piece) that use AI on photos, a 3D fitting room with a mannequin, looks and style advice.
- Languages: Polish (default), English, Italian. Tone of House of Venus: elegant, warm, precise, a little mystical, never pushy; no clichés; never invent measurements, brands, years or prices.
- Team roles: admin, shop manager, editor, astrologer, moderator. Everything on the site is edited from the dashboard (Admin).`;
export const AI_BRAIN_DEFAULT: AiBrain = {
  on: true,
  knowledge: AI_KNOWLEDGE,
  places: { chat: "venus", text: "venus", image: "venus", vision: "venus", quick: "venus", uncensored: "pure" },
  toggle: true,
};
/** One subscription (provider key, plan, USD per month, active). */
/** mode: sub = monthly plan (its models cost 0 per call), credit = prepaid API credit (paid per use, `credit` USD left on
 * `creditAt`), free = free tier (costs nothing). The writers use the cheapest first: free → sub → credit. */
export type AiSub = { p: string; plan: string; usd: number; on: boolean; note?: string; mode?: "sub" | "credit" | "free"; credit?: number; creditAt?: string };
/** Plans checked on the providers' sites on 17/12/2026 (USD per month). */
export const SUB_PLANS: Record<string, { plan: string; usd: number; what: string }[]> = {
  nano: [{ plan: "Pro", usd: 12, what: "60M input tokens a week on included open models, output free, 100 images a day on 4 image models, 5% off paid text models" }],
  arliai: [
    { plan: "Core", usd: 15, what: "unlimited tokens, 1 request at a time, 32K context, images up to 3 MP" },
    { plan: "Plus", usd: 20, what: "unlimited tokens, 1 request at a time, 128K context, images up to 3 MP" },
    { plan: "Pro", usd: 30, what: "unlimited tokens, 2 parallel requests, 256K context, images up to 6 MP" },
    { plan: "Max", usd: 160, what: "unlimited tokens, 6 parallel requests, 512K context, images up to 6 MP" },
  ],
  openrouter: [{ plan: "Credits", usd: 0, what: "pay per token; 50 free requests a day on :free models (1000 with $10 of credits)" }],
  gemini: [{ plan: "Free tier", usd: 0, what: "free per Google Cloud project, limits per minute and per day" }],
};

export const AI_DEFAULT: AiSettings = {
  on: true,
  adminSite: true,
  adminApp: true,
  staffUnlimited: true,
  models: {
    agent: ["ovh:DeepSeek-V4.1-Flash-1017", "gemini:gemini-flash-latest", "pollinations:deepseek/deepseek-v4.1-flash-1017", "nano:deepseek/deepseek-v4.1-flash", "arliai:Qwen3.8-27B", "ovh:Meta-Llama-3_3-70B-Instruct"],
    write: ["gemini:gemini-flash-latest", "ovh:DeepSeek-V4.1-Flash-1017", "pollinations:mistralai/mistral-large-4", "arliai:Qwen3.8-27B", "nano:google/gemma-4-31b-it"],
    translate: ["ovh:Meta-Llama-3_3-70B-Instruct", "gemini:gemini-flash-latest", "ovh:DeepSeek-V4.1-Flash-1017", "arliai:Qwen3.8-27B"],
    summary: ["ovh:DeepSeek-V4.1-Flash-1017", "gemini:gemini-flash-latest", "ovh:Meta-Llama-3_3-70B-Instruct", "arliai:Qwen3.8-27B"],
    vision: ["gemini:gemini-flash-latest", "nano:google/gemma-4-31b-it", "pollinations:openai", "openrouter:google/gemma-4-31b-it:free", "arliai:Qwen3.8-27B", "ovh:qwen3-vl-30b-a3b"],
    uncensored: ["nano:deepseek/deepseek-v4.1-flash-uncensored", "nano:qwen/qwen3.8-27b-uncensored", "nano:z-ai/glm-5.3-flash-uncensored", "arliai:Qwen3.8-27B", "nano:huihui-ai/Llama-3.3-70B-Instruct-abliterated"],
    image: ["arliai:Z-Image", "pollinations:zimage", "gemini:gemini-2.5-flash-image", "ovh:stable-diffusion-xl-base-v10", "llm7:z-image-turbo", "pollinations:flux-2-flex"],
  },
  persona: "",
  temperature: 0.5,
  maxTokens: 1800,
  timeout: 45,
  imageSize: "1024x1024",
  imageStyle: "",
  subs: [{ p: "nano", plan: "Pro", usd: 12, on: true }, { p: "arliai", plan: "Core", usd: 15, on: true }],
  brain: AI_BRAIN_DEFAULT,
  off: [],
  studio: AI_STUDIO_DEFAULT,
  tools: { stats: true, orders: true, products: true, catalog: true, members: true, readings: true, app: true, ai: true, wiki: true },
};

/** Providers of `hov-ai` (all OpenAI-compatible; keep in step with supabase/functions/_shared/providers.ts).
 * secret = first Supabase secret name; more keys: same name + "_" + anything (e.g. GEMINI_API_KEY_ADO2). */
export type AiProviderInfo = { k: string; name: string; secret: string; site: string; kind: "sub" | "nokey" | "free" | "paid" | "trial"; image?: boolean; multi?: boolean };
export const AI_PROVIDERS: AiProviderInfo[] = [
  { k: "ovh", name: "OVHcloud AI Endpoints", secret: "", site: "https://endpoints.ai.cloud.ovh.net", kind: "nokey", image: true },
  { k: "pollinations", name: "Pollinations", secret: "POLLINATIONS_API", site: "https://enter.pollinations.ai", kind: "free", image: true, multi: true },
  { k: "kilo", name: "Kilo Gateway", secret: "", site: "https://kilo.ai", kind: "nokey" },
  { k: "llm7", name: "LLM7 (Inworld)", secret: "INWORLD_AI_LLM7_API", site: "https://llm7.io", kind: "free", image: true, multi: true },
  { k: "gemini", name: "Google Gemini (AI Studio)", secret: "GEMINI_API_KEY", site: "https://aistudio.google.com/apikey", kind: "free", image: true, multi: true },
  { k: "openrouter", name: "OpenRouter", secret: "OPENROUTER_API_KEY", site: "https://openrouter.ai/keys", kind: "free", image: true, multi: true },
  { k: "nano", name: "NanoGPT", secret: "NANOGPT_API_KEY", site: "https://nano-gpt.com", kind: "sub", multi: true },
  { k: "arliai", name: "ArliAI", secret: "ARLIAI_API_KEY_TEXT", site: "https://www.arliai.com", kind: "sub", image: true },
  { k: "groq", name: "Groq", secret: "GROQ_API_KEY", site: "https://console.groq.com/keys", kind: "free", multi: true },
  { k: "cerebras", name: "Cerebras", secret: "CEREBRAS_API_KEY", site: "https://cloud.cerebras.ai", kind: "free" },
  { k: "mistral", name: "Mistral", secret: "MISTRAL_API_KEY", site: "https://console.mistral.ai/api-keys", kind: "free" },
  { k: "sambanova", name: "SambaNova Cloud", secret: "SAMBANOVA_API_KEY", site: "https://cloud.sambanova.ai/apis", kind: "free" },
  { k: "nvidia", name: "NVIDIA NIM", secret: "NVIDIA_API_KEY", site: "https://build.nvidia.com", kind: "free" },
  { k: "huggingface", name: "Hugging Face", secret: "HF_TOKEN", site: "https://huggingface.co/settings/tokens", kind: "free" },
  { k: "cloudflare", name: "Cloudflare Workers AI", secret: "CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID", site: "https://dash.cloudflare.com", kind: "free", image: true },
  { k: "zai", name: "Z.ai (GLM)", secret: "ZAI_API_KEY", site: "https://z.ai/manage-apikey/apikey-list", kind: "free" },
  { k: "cohere", name: "Cohere", secret: "COHERE_API_KEY", site: "https://dashboard.cohere.com/api-keys", kind: "trial" },
  { k: "deepseek", name: "DeepSeek", secret: "DEEPSEEK_API_KEY", site: "https://platform.deepseek.com/api_keys", kind: "paid" },
  { k: "together", name: "Together AI", secret: "TOGETHER_API_KEY", site: "https://api.together.ai/settings/api-keys", kind: "paid" },
];

/** Ready-made image sizes and house looks for the image studio. */
export const AI_IMAGE_SIZES = [["1024x1024", "1:1"], ["1024x1280", "4:5"], ["1080x1920", "9:16"], ["1536x1024", "3:2"], ["1920x1080", "16:9"]] as const;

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
    adminSite: o.adminSite !== false,
    adminApp: o.adminApp !== false,
    staffUnlimited: o.staffUnlimited !== false,
    models,
    persona: typeof o.persona === "string" ? o.persona.slice(0, 1500) : "",
    temperature: num(o.temperature, 0, 1.5, AI_DEFAULT.temperature),
    maxTokens: Math.round(num(o.maxTokens, 256, 16000, AI_DEFAULT.maxTokens)),
    timeout: Math.round(num(o.timeout, 10, 90, AI_DEFAULT.timeout)),
    imageSize: typeof o.imageSize === "string" && /^\d{3,4}x\d{3,4}$/.test(o.imageSize) ? o.imageSize : AI_DEFAULT.imageSize,
    imageStyle: typeof o.imageStyle === "string" ? o.imageStyle.slice(0, 500) : "",
    tools,
    subs: Array.isArray(o.subs)
      ? o.subs.filter((x) => x && typeof x.p === "string").slice(0, 20).map((x) => ({ p: String(x.p).slice(0, 30), plan: String(x.plan ?? "").slice(0, 40), usd: Math.max(0, Math.min(10000, Number(x.usd) || 0)), on: x.on !== false, note: x.note ? String(x.note).slice(0, 200) : undefined, ...(x.mode === "credit" || x.mode === "free" ? { mode: x.mode } : {}), ...(Number.isFinite(Number(x.credit)) && x.credit != null ? { credit: Math.max(0, Number(x.credit)) } : {}), ...(x.creditAt ? { creditAt: String(x.creditAt).slice(0, 40) } : {}) }))
      : AI_DEFAULT.subs,
    brain: normalizeBrain(o.brain),
    off: Array.isArray(o.off) ? [...new Set((o.off as unknown[]).map((x) => String(x).slice(0, 30)))].slice(0, 40) : [],
    keysrc: Object.fromEntries(Object.entries((o.keysrc && typeof o.keysrc === "object" ? o.keysrc : {}) as Record<string, unknown>).filter(([k, v]) => /^[a-z0-9_-]{2,40}$/.test(k) && (v === "supabase" || v === "pasted" || v === "both")).slice(0, 60)) as Record<string, KeySource>,
    studio: { skin: (STUDIO_SKINS as readonly string[]).includes(String(o.studio?.skin)) ? (o.studio!.skin as StudioSkin) : AI_STUDIO_DEFAULT.skin, gate: o.studio?.gate !== false },
  };
}

export function normalizeBrain(v: unknown): AiBrain {
  const b = (v && typeof v === "object" ? v : {}) as Partial<AiBrain>;
  const places = {} as Record<AiPlace, AiMode>;
  for (const k of AI_PLACES) places[k] = b.places?.[k] === "pure" || b.places?.[k] === "venus" ? b.places[k] : AI_BRAIN_DEFAULT.places[k];
  return {
    on: typeof b.on === "boolean" ? b.on : true,
    knowledge: typeof b.knowledge === "string" && b.knowledge.trim() ? b.knowledge.slice(0, 6000) : AI_KNOWLEDGE,
    places,
    toggle: b.toggle !== false,
  };
}
/** The mode a place uses now (master switch off = Pure AI). */
export const modeOf = (b: AiBrain, place: AiPlace): AiMode => (b.on ? b.places[place] : "pure");

/** Who makes a model, guessed from its name (for the badges "NanoGPT · Google"). */
const MAKERS: [RegExp, string][] = [
  [/gemini|gemma|nano.?banana|imagen|veo/i, "Google"], [/qwen|wan2|z-?image|tongyi/i, "Alibaba Qwen"], [/deepseek/i, "DeepSeek"], [/llama|meta-/i, "Meta"],
  [/mistral|mixtral|magistral|devstral|ministral/i, "Mistral"], [/gpt|openai|o\d-|dall-?e|sora/i, "OpenAI"], [/claude|anthropic/i, "Anthropic"], [/grok|x-ai/i, "xAI"],
  [/kimi|moonshot/i, "Moonshot"], [/glm|z-ai|zhipu/i, "Zhipu (Z.ai)"], [/flux|black-forest/i, "Black Forest Labs"], [/sdxl|stable-diffusion|stability/i, "Stability AI"],
  [/hidream/i, "HiDream"], [/seedream|doubao|bytedance|seed/i, "ByteDance"], [/mai-image|microsoft|phi-/i, "Microsoft"], [/nemotron|nvidia/i, "NVIDIA"],
  [/hermes|nous/i, "Nous Research"], [/magnum|anthracite/i, "Anthracite"], [/recraft/i, "Recraft"], [/mimo|xiaomi/i, "Xiaomi"], [/minimax/i, "MiniMax"],
  [/command|cohere|aya/i, "Cohere"], [/granite|ibm/i, "IBM"], [/pony|illustrious|animagine|realpony|cyberrealistic/i, "Community (SDXL)"],
];
/** Where a model comes from: provider (the service we call), maker (who built it) and the bare model name. */
export function modelSource(id: string, unprefixed = "nano") {
  const i = id.indexOf(":");
  const pre = i > 0 ? id.slice(0, i) : "";
  const known = AI_PROVIDERS.find((p) => p.k === pre);
  const k = known ? pre : unprefixed;
  const model = known ? id.slice(i + 1) : id;
  const prov = AI_PROVIDERS.find((p) => p.k === k);
  const maker = MAKERS.find(([re]) => re.test(model))?.[1] ?? (model.includes("/") ? model.split("/")[0]! : "");
  return { k, provider: prov?.name ?? k, host: prov ? new URL(prov.site).hostname.replace(/^www\./, "") : "", maker, model, uncensored: /uncensor|abliter|nsfw|hentai|heretic/i.test(model) };
}
export const favicon = (host: string) => (host ? `https://icons.duckduckgo.com/ip3/${host}.ico` : "");
