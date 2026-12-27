"use client";
/** Calls to the text AI of the dashboard (Supabase Edge Function `hov-ai`, staff only). */
import { supabaseBrowser } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import type { AiTask } from "@/lib/ai-settings";
import { vaultExtra } from "@/lib/ai-vault";

export type AiMsg = { role: "user" | "assistant"; content: string; images?: string[] };
export type AiReply = { ok: true; reply: string; model: string; real?: string; mode?: "venus" | "pure"; steps: { tool: string; args: unknown; ok: boolean }[]; ms: number; tokensIn: number; tokensOut: number; tried?: string[] } | { ok: false; error: string; tried?: string[] };

/** Friendly words for the error codes of the AI functions (pl, en, it). */
const AI_ERR: Record<string, Record<string, string>> = {
  off: { en: "AI is switched off (AI total). Switch it on in AI Venus Studio › Switches.", it: "L'IA è spenta (IA totale). Riaccendila in AI Venus Studio › Interruttori.", pl: "AI jest wyłączone (AI całkowicie). Włącz je w AI Venus Studio › Przełączniki." },
  off_admin: { en: "AI is switched off in the site admin.", it: "L'IA è spenta nell'admin del sito.", pl: "AI jest wyłączone w panelu strony." },
  off_app: { en: "AI is switched off in the app admin.", it: "L'IA è spenta nell'admin dell'app.", pl: "AI jest wyłączone w panelu aplikacji." },
  provider_off: { en: "This service is switched off (Active services). Choose another model or switch it on.", it: "Questo servizio è spento (Servizi attivi). Scegli un altro modello o riaccendilo.", pl: "Ta usługa jest wyłączona (Aktywne usługi). Wybierz inny model lub ją włącz." },
  forbidden: { en: "Only the team can use this.", it: "Solo il team può usarlo.", pl: "Tylko zespół może z tego korzystać." },
  vault: { en: "Private mode needs the vault unlocked: switch «Private» off and on again.", it: "La modalità privata richiede la cartella sbloccata: spegni e riaccendi «Privata».", pl: "Tryb prywatny wymaga odblokowanego sejfu: wyłącz i włącz «Prywatne»." },
  password: { en: "Wrong password.", it: "Password sbagliata.", pl: "Złe hasło." },
  locked: { en: "Too many wrong passwords: wait 10 minutes.", it: "Troppe password sbagliate: aspetta 10 minuti.", pl: "Za dużo błędnych haseł: poczekaj 10 minut." },
  cap_emergency: { en: "The AI is switched off for an emergency (Admin › Control).", it: "L'IA è spenta per un'emergenza (Admin › Controllo).", pl: "AI jest wyłączone awaryjnie (Admin › Kontrola)." },
  cap_day: { en: "Today's limit of AI requests is used up.", it: "Il limite di richieste IA di oggi è esaurito.", pl: "Dzisiejszy limit zapytań AI został wykorzystany." },
  cap_month: { en: "This month's limit of AI requests is used up.", it: "Il limite di richieste IA di questo mese è esaurito.", pl: "Limit zapytań AI na ten miesiąc został wykorzystany." },
  cap_usd: { en: "This month's budget for the AI is used up.", it: "Il budget IA di questo mese è esaurito.", pl: "Budżet na AI na ten miesiąc został wykorzystany." },
  net: { en: "No connection or the answer took too long.", it: "Nessuna connessione o la risposta ci ha messo troppo.", pl: "Brak połączenia lub odpowiedź trwała zbyt długo." },
};
export function aiErrText(code: string) {
  const l = typeof document !== "undefined" ? (document.documentElement.lang || "pl").slice(0, 2) : "pl";
  const m = AI_ERR[code];
  return m ? (m[l] ?? m.en!) : code;
}
async function call<T>(body: unknown, timeoutMs = 150_000): Promise<T | { ok: false; error: string }> {
  const ctl = new AbortController();
  const timer = window.setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const { data } = await supabaseBrowser().auth.getSession();
    const tok = data.session?.access_token;
    const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-ai`, {
      method: "POST",
      signal: ctl.signal,
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
      body: JSON.stringify({ where: location.pathname.includes("/hovapp") ? "app" : "site", ...(body as object), ...vaultExtra(body) }),
    });
    const j = ((await r.json().catch(() => null)) ?? { ok: false, error: `http${r.status}` }) as { ok?: boolean; error?: string };
    if (j && j.ok === false && typeof j.error === "string" && AI_ERR[j.error]) j.error = aiErrText(j.error);
    return j as T;
  } catch {
    return { ok: false, error: aiErrText("net") };
  } finally {
    window.clearTimeout(timer);
  }
}

export type AskOpts = { /** Models to leave out: their answer has already been refused. */ skip?: string[]; /** Counted among the live tables, not among the works of the panel. */ live?: boolean; system?: string; temperature?: number; maxTokens?: number; plain?: boolean; place?: "chat" | "text" | "image" | "vision" | "quick" | "uncensored"; mode?: "venus" | "pure" };
export const askAi = (task: AiTask | "uncensored", messages: AiMsg[], lang: string, model?: string, o: AskOpts = {}) => call<AiReply>({ task, messages, lang, model, ...o });
export type AiProv = { name: string; site: string; kind: string; secret: string; prefixes: string[]; ready: boolean; nokey: boolean; keys: string[]; image: boolean };
export const aiProviders = () => call<{ ok: boolean; providers?: Record<string, AiProv>; imageKeyArliai?: boolean }>({ op: "providers" }, 20_000);
export const aiModels = (provider: string) => call<{ ok: boolean; models?: string[]; info?: { id: string; vision?: boolean; free?: boolean; billing?: "free" | "sub" | "paid" | null }[]; error?: string }>({ op: "models", provider }, 30_000);
/** Credit left on a service, where its API tells it (OpenRouter, DeepSeek); «manual» for the others. */
export const aiBalance = (provider: string) => call<{ ok: boolean; usd?: number; currency?: string; error?: string }>({ op: "balance", provider }, 30_000);
export const aiPing = (model: string) => call<{ ok: boolean; ms?: number; reply?: string; real?: string; error?: string }>({ op: "ping", model }, 70_000);
/** Options of an image request (providers use what they understand). */
export type ImgReq = { prompt: string; size?: string; model?: string; negative?: string; n?: number; steps?: number; cfg?: number; sampler?: string; seed?: number; init?: string; strength?: number; raw?: boolean; album?: string; nsfw?: boolean; source?: string; mode?: "venus" | "pure"; mask?: string; maskBlur?: number; inpaintFill?: number; fullRes?: boolean; clipSkip?: number; flowShift?: number; hiresScale?: number; hiresUpscaler?: string; hiresSteps?: number; hiresDenoise?: number; faces?: boolean; tiling?: boolean; variation?: number; subseed?: number };
export type AiImg = { id: string | null; url: string; path: string; prompt?: string; model?: string; provider?: string; params?: Record<string, unknown>; width?: number | null; height?: number | null; favorite?: boolean; nsfw?: boolean; album?: string; at?: string; private?: boolean };
export type ImgReply = { ok: true; url: string; path: string; images: AiImg[]; model: string; real: string; ms: number; cost?: number | null; est?: number | null; billing?: string; tried?: string[] } | { ok: false; error: string; tried?: string[] };
export const aiImage = (prompt: string | ImgReq, size?: string, model?: string) => call<ImgReply>({ op: "image", ...(typeof prompt === "string" ? { prompt, size, model } : prompt) }, 320_000);
export const aiGallery = (o: { q?: string; fav?: boolean; album?: string; limit?: number } = {}) => call<{ ok: boolean; images?: AiImg[] }>({ op: "gallery", ...o }, 30_000);
/** One entry of the image catalogue of hov-ai. */
export type ImgModel = { id: string; name: string; maker: string; provider: string; nsfw: boolean; i2i: boolean; price: number | null; sizes: string[]; steps?: number; cfg?: number; sampler?: string; negative?: string; note?: string; type?: string; inpaint?: boolean; maxSteps?: number; flow?: number; tags?: string[] };
/** Samplers, upscalers and LoRAs of the ArliAI image server. */
export const aiArliaiLists = () => call<{ ok: boolean; samplers?: string[]; upscalers?: string[]; loras?: string[] }>({ op: "arliaiLists" }, 30_000);
/** Upscale with a chosen ArliAI upscaler (from a saved image, a URL or a data URL). */
export const aiUpscaleX = (o: { id?: string | null; url?: string; data?: string; factor?: number; upscaler?: string; source?: string }) => call<ImgReply>({ op: "upscale", ...o }, 240_000);
export const aiImgModels = (provider = "all") => call<{ ok: boolean; models?: ImgModel[]; error?: string }>({ op: "imgModels", provider }, 40_000);
export const aiImgUpdate = (id: string, patch: { favorite?: boolean; album?: string; nsfw?: boolean }) => call<{ ok: boolean; error?: string }>({ op: "imgUpdate", id, ...patch }, 20_000);
export const aiImgDelete = (id: string | null, path: string) => call<{ ok: boolean }>({ op: "imgDelete", id, path }, 20_000);
export const aiUpscale = (id: string | null, url: string, factor = 2) => call<ImgReply>({ op: "upscale", id, url, factor }, 200_000);
export const aiSaveImage = (data: string, o: { prompt?: string; parent?: string | null; effects?: string; album?: string }) => call<ImgReply>({ op: "saveImage", data, ...o }, 90_000);

/** A photo (URL or File) reduced to a JPEG data URL, for the AI. */
export async function photoData(src: string | Blob, max = 960): Promise<string | null> {
  try {
    const blob = typeof src === "string" ? await (await fetch(src.startsWith("/") ? `${location.origin}${src}` : src, { mode: "cors" })).blob() : src;
    const bmp = await createImageBitmap(blob);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.84);
  } catch {
    return null;
  }
}

/** First JSON object in an AI answer. */
export function jsonOf<T = Record<string, unknown>>(text: string): T | null {
  const t = text.replace(/```(?:json)?/g, "");
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try {
    return JSON.parse(t.slice(a, b + 1)) as T;
  } catch {
    return null;
  }
}

/** Price of a model in the live price lists (USD per million tokens). */
export type ModelPrice = { in: number; out: number; ctx: number | null; maxOut: number | null; name: string; maker: string; vision: boolean; reasoning: boolean; sub: boolean; src: string; desc: string; created: number | null; openWeights: boolean | null };
export type ModelInfo = {
  ok: true; model: string; provider: string; providerName: string; site?: string; kind?: string; id: string; billing: "free" | "sub" | "paid";
  price: ModelPrice | null; sub: { p: string; plan: string; usd: number } | null; keys: string[]; ready: boolean; days: number;
  stats: { calls: number; ok: number; tin: number; tout: number; real: number; est: number; ms: number | null; last: string | null; realModels: string[]; kinds: string[]; errors: { at: string; error: string }[] };
};
export const aiModelInfo = (model: string, days = 30) => call<ModelInfo>({ op: "modelInfo", model, days }, 40_000);
export type CostRow = { model: string; provider: string; billing: string; calls: number; ok: number; tin: number; tout: number; real: number; est: number };
export type Costs = { ok: true; days: number; subs: { p: string; plan: string; usd: number; on: boolean }[]; subsMonth: number; subsPeriod: number; models: CostRow[]; real: number; est: number; tin: number; tout: number };
export const aiCosts = (days = 30) => call<Costs>({ op: "costs", days }, 40_000);
export const aiPrices = () => call<{ ok: boolean; nano?: number; openrouter?: number; at?: number }>({ op: "prices" }, 40_000);
