// House of Venus — every AI provider used by the Edge Functions (hov-ai, hov-vision).
// SOURCE OF TRUTH: supabase/functions/_shared/providers.ts. A copy named providers.ts sits in each function folder
// (copy it again after a change: `cp supabase/functions/_shared/providers.ts supabase/functions/hov-ai/` and hov-vision).
//
// All providers speak the OpenAI "chat/completions" dialect. A model is written "provider:model"
// (a model without prefix belongs to `fallback`, NanoGPT). Keys are Supabase secrets; a provider can have several keys
// (e.g. GEMINI_API_KEY, GEMINI_API_KEY_ADO1, GEMINI_API_KEY_ADO2…): when one is out of quota or refused, the next is used.

export type Prov = {
  name: string;
  /** Base URL (function so that it can read other secrets, e.g. the Cloudflare account). */
  url: () => string;
  /** Secret names, in order. Every other secret that starts with one of `prefixes` is used too. */
  envs: string[];
  prefixes?: string[];
  /** Works without any key (with lower limits). */
  nokey?: boolean;
  /** Sends the key in another header (default: Authorization: Bearer). */
  header?: (k: string) => Record<string, string>;
  site: string;
  kind: "nokey" | "free" | "sub" | "paid" | "trial";
};

const env = (n: string) => Deno.env.get(n) ?? "";

export const PROV: Record<string, Prov> = {
  ovh: { name: "OVHcloud AI Endpoints", url: () => "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1", envs: ["OVH_AI_ENDPOINTS_ACCESS_TOKEN"], nokey: true, site: "https://endpoints.ai.cloud.ovh.net", kind: "nokey" },
  pollinations: { name: "Pollinations", url: () => "https://gen.pollinations.ai/v1", envs: ["POLLINATIONS_API", "POLLINATIONS_API_KEY"], prefixes: ["POLLINATIONS_API_"], nokey: true, site: "https://enter.pollinations.ai", kind: "free" },
  kilo: { name: "Kilo Gateway", url: () => "https://api.kilo.ai/api/gateway", envs: ["KILO_API_KEY"], nokey: true, site: "https://kilo.ai", kind: "nokey" },
  llm7: { name: "LLM7 (Inworld)", url: () => "https://api.llm7.io/v1", envs: ["INWORLD_AI_LLM7_API", "LLM7_API_KEY"], prefixes: ["LLM7_API_KEY_"], nokey: true, site: "https://llm7.io", kind: "free" },
  nano: { name: "NanoGPT", url: () => "https://nano-gpt.com/api/v1", envs: ["NANOGPT_API_KEY"], prefixes: ["NANOGPT_API_KEY_"], site: "https://nano-gpt.com", kind: "sub" },
  arliai: { name: "ArliAI", url: () => "https://api.arliai.com/v1", envs: ["ARLIAI_API_KEY_TEXT"], site: "https://www.arliai.com", kind: "sub" },
  gemini: { name: "Google Gemini (AI Studio)", url: () => "https://generativelanguage.googleapis.com/v1beta/openai", envs: ["GEMINI_API_KEY"], prefixes: ["GEMINI_API_KEY_"], site: "https://aistudio.google.com/apikey", kind: "free" },
  openrouter: { name: "OpenRouter", url: () => "https://openrouter.ai/api/v1", envs: ["OPENROUTER_API_KEY"], prefixes: ["OPENROUTER_API_KEY_"], site: "https://openrouter.ai/keys", kind: "free" },
  groq: { name: "Groq", url: () => "https://api.groq.com/openai/v1", envs: ["GROQ_API_KEY"], prefixes: ["GROQ_API_KEY_"], site: "https://console.groq.com/keys", kind: "free" },
  cerebras: { name: "Cerebras", url: () => "https://api.cerebras.ai/v1", envs: ["CEREBRAS_API_KEY"], site: "https://cloud.cerebras.ai", kind: "free" },
  mistral: { name: "Mistral", url: () => "https://api.mistral.ai/v1", envs: ["MISTRAL_API_KEY"], site: "https://console.mistral.ai/api-keys", kind: "free" },
  sambanova: { name: "SambaNova Cloud", url: () => "https://api.sambanova.ai/v1", envs: ["SAMBANOVA_API_KEY"], site: "https://cloud.sambanova.ai/apis", kind: "free" },
  nvidia: { name: "NVIDIA NIM", url: () => "https://integrate.api.nvidia.com/v1", envs: ["NVIDIA_API_KEY"], site: "https://build.nvidia.com", kind: "free" },
  huggingface: { name: "Hugging Face", url: () => "https://router.huggingface.co/v1", envs: ["HF_TOKEN", "HUGGINGFACE_API_KEY"], site: "https://huggingface.co/settings/tokens", kind: "free" },
  cloudflare: { name: "Cloudflare Workers AI", url: () => `https://api.cloudflare.com/client/v4/accounts/${env("CLOUDFLARE_ACCOUNT_ID")}/ai/v1`, envs: ["CLOUDFLARE_API_TOKEN"], site: "https://dash.cloudflare.com/?to=/:account/ai/workers-ai", kind: "free" },
  cohere: { name: "Cohere", url: () => "https://api.cohere.ai/compatibility/v1", envs: ["COHERE_API_KEY"], site: "https://dashboard.cohere.com/api-keys", kind: "trial" },
  zai: { name: "Z.ai (GLM)", url: () => "https://api.z.ai/api/paas/v4", envs: ["ZAI_API_KEY"], site: "https://z.ai/manage-apikey/apikey-list", kind: "free" },
  deepseek: { name: "DeepSeek", url: () => "https://api.deepseek.com/v1", envs: ["DEEPSEEK_API_KEY"], site: "https://platform.deepseek.com/api_keys", kind: "paid" },
  together: { name: "Together AI", url: () => "https://api.together.xyz/v1", envs: ["TOGETHER_API_KEY"], site: "https://api.together.ai/settings/api-keys", kind: "paid" },
};

/** The provider's own error text. Gemini's OpenAI endpoint answers errors as a list ([{error:{…}}]): read it too, so the
 *  log shows Google's reason (API not enabled, key restricted, region…) instead of a bare «http 403». */
export function errText(out: unknown, status: number): string {
  const o = (Array.isArray(out) ? out[0] : out) as { error?: { message?: string; status?: string } | string; message?: string } | null;
  const e = o?.error;
  const msg = typeof e === "string" ? e : e?.message ? `${e.message}${e.status ? ` (${e.status})` : ""}` : o?.message;
  return String(msg ? `http ${status}: ${msg}` : `http ${status}`).slice(0, 300);
}

/** Every key of a provider: its secrets in order, then any other secret with one of its prefixes (sorted). */
/**
 * Keys pasted in the admin (Admin › AI › Providers & keys), kept encrypted in Supabase Vault, and the source chosen per
 * provider (site_settings.ai.keysrc[p]: «supabase» = only the function secrets, «pasted» = only the pasted keys, «both»
 * = secrets first, then pasted; default both). Read once a minute; call loadKeys() at the start of a request.
 */
let DBK: { at: number; keys: Record<string, string[]>; src: Record<string, string> } | null = null;
export async function loadKeys(force = false): Promise<void> {
  if (DBK && !force && Date.now() - DBK.at < 60_000) return;
  try {
    const url = env("SUPABASE_URL"), sk = env("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !sk) return;
    const h = { apikey: sk, Authorization: `Bearer ${sk}`, "Content-Type": "application/json" };
    const [k, s] = await Promise.all([
      fetch(`${url}/rest/v1/rpc/ai_keys_for_functions`, { method: "POST", headers: h, body: "{}", signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch(`${url}/rest/v1/site_settings?key=eq.ai&select=value`, { headers: h, signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
    ]);
    const keys: Record<string, string[]> = {};
    for (const row of (Array.isArray(k) ? k : []) as { provider: string; key: string }[]) if (row?.key) (keys[row.provider] ??= []).push(String(row.key).trim());
    const src = ((Array.isArray(s) && s[0]?.value?.keysrc) || {}) as Record<string, string>;
    DBK = { at: Date.now(), keys, src };
  } catch { /* keep the last ones */ }
}
export function keysOf(p: string): string[] {
  const src = DBK?.src?.[p] ?? "both";
  const pasted = (DBK?.keys?.[p] ?? []).filter(Boolean);
  if (src === "pasted") return [...new Set(pasted)];
  const sup = supaKeysOf(p);
  return src === "supabase" ? sup : [...new Set([...sup, ...pasted])];
}
/** The keys in the Supabase function secrets (the env names of the provider and its prefixes). */
function supaKeysOf(p: string): string[] {
  const P = PROV[p];
  if (!P) return [];
  const out: string[] = [];
  for (const n of P.envs) {
    const v = env(n).trim();
    if (v && !out.includes(v)) out.push(v);
  }
  if (P.prefixes?.length) {
    const all = Deno.env.toObject();
    for (const n of Object.keys(all).sort()) {
      if (P.prefixes.some((x) => n.startsWith(x))) {
        const v = (all[n] ?? "").trim();
        if (v && !out.includes(v)) out.push(v);
      }
    }
  }
  return out;
}

/** Names of the secrets found for a provider (never their values). */
export function keyNames(p: string): string[] {
  const P = PROV[p];
  if (!P) return [];
  const all = Deno.env.toObject();
  return Object.keys(all).filter((n) => (P.envs.includes(n) || P.prefixes?.some((x) => n.startsWith(x))) && (all[n] ?? "").trim()).sort();
}

export const ready = (p: string) => !!PROV[p] && (PROV[p]!.nokey || keysOf(p).length > 0) && (p !== "cloudflare" || !!env("CLOUDFLARE_ACCOUNT_ID"));

export function route(m: string, fallback = "nano") {
  const i = m.indexOf(":");
  const p = i > 0 && PROV[m.slice(0, i)] ? m.slice(0, i) : fallback;
  return { p, model: i > 0 && PROV[m.slice(0, i)] ? m.slice(i + 1) : m };
}

const RETRY = /(429|quota|rate.?limit|exhaust|resource_exhausted|insufficient|credit|billing|401|403|invalid.?api.?key|unauthori[sz]ed|permission)/i;

/** Last key index that worked per provider (kept while the function instance is warm). */
const lastGood: Record<string, number> = {};

export type ChatOut = { text: string; real: string; tin: number | null; tout: number | null; key: number; raw: unknown; cost: number | null };

/**
 * One chat completion. Tries every key of the provider (starting from the last one that worked) when a key is out of
 * quota or refused. Throws Error(message) when nothing answered.
 */
/** `deadline` (ms since epoch, optional): never wait past it, also across keys (the writer has a time budget). */
/** `firstSec` (optional): ask for a stream and give up on this model when no first word (text or reasoning) arrives in
 *  that many seconds — a model that will not answer is dropped in seconds instead of after the whole wait. */
export async function chat(model: string, body: Record<string, unknown>, timeoutSec = 45, fallback = "nano", deadline?: number, firstSec?: number, live?: Live): Promise<ChatOut> {
  return await whileLive(live, model, { max: body.max_tokens, chars: live ? lettersOf(body) : 0, wait: timeoutSec }, () => chatOnce(model, body, timeoutSec, fallback, deadline, firstSec));
}

/** What is running right now (Admin › AI at work): a row in `ai_live` while a model answers. Never slows down or breaks a call. */
export type Live = { src: string; kind: string; uid?: string | null; order?: string | null };
const UUID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i;
async function liveRow(method: "POST" | "DELETE", query: string, row?: Record<string, unknown>): Promise<void> {
  const url = env("SUPABASE_URL"), sk = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !sk) return;
  await fetch(`${url}/rest/v1/ai_live${query}`, { method, headers: { apikey: sk, Authorization: `Bearer ${sk}`, "Content-Type": "application/json", Prefer: "return=minimal" }, body: row ? JSON.stringify(row) : undefined, signal: AbortSignal.timeout(3000) }).then((r) => r.body?.cancel(), () => {});
}
export async function whileLive<X>(live: Live | undefined, model: string, x: { max?: unknown; chars?: number; wait?: number }, run: () => Promise<X>): Promise<X> {
  if (!live) return await run();
  const id = crypto.randomUUID();
  const begun = liveRow("POST", "", { id, src: live.src.slice(0, 40), kind: live.kind.slice(0, 80), model: model.slice(0, 160), provider: route(model).p, max_tokens: Number(x.max) || null, prompt_chars: x.chars ?? null, wait_s: x.wait ? Math.round(x.wait) : null, user_id: UUID.test(live.uid ?? "") ? live.uid : null, order_id: UUID.test(live.order ?? "") ? live.order : null });
  try { return await run(); }
  finally { await begun; await liveRow("DELETE", `?id=eq.${id}`); }
}
/** Letters of the messages (pictures are not counted). */
const lettersOf = (body: Record<string, unknown>) => (JSON.stringify(body.messages ?? "").replace(/data:[^"]{200,}/g, "")).length;

async function chatOnce(model: string, body: Record<string, unknown>, timeoutSec = 45, fallback = "nano", deadline?: number, firstSec?: number): Promise<ChatOut> {
  await loadKeys();
  const { p, model: id } = route(model, fallback);
  const P = PROV[p]!;
  if (p === "cloudflare" && !env("CLOUDFLARE_ACCOUNT_ID")) throw new Error("nokey (CLOUDFLARE_ACCOUNT_ID)");
  const keys = keysOf(p);
  if (!keys.length && !P.nokey) throw new Error("nokey");
  const order = keys.length ? keys.map((_, i) => (i + (lastGood[p] ?? 0)) % keys.length) : [-1];
  let last = "";
  for (const k of order) {
    const key = k >= 0 ? keys[k]! : "";
    const left = deadline ? Math.floor((deadline - Date.now()) / 1000) : 9999;
    if (left < 8) { last = last || "timeout"; break; }
    const ctl = new AbortController();
    let firstTimedOut = false;
    const timer = setTimeout(() => ctl.abort(), Math.max(5, Math.min(140, timeoutSec, left)) * 1000);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (key) Object.assign(headers, P.header ? P.header(key) : { Authorization: `Bearer ${key}` });
      if (p === "openrouter") Object.assign(headers, { "HTTP-Referer": "https://houseofvenus.pl", "X-Title": "House of Venus" });
      const stream = !!firstSec && firstSec > 0;
      // The first-word clock starts with the request (some servers send nothing until they write).
      let first = false;
      const ft = stream ? setTimeout(() => { if (!first) { firstTimedOut = true; ctl.abort(); } }, Math.max(5, Math.min(firstSec!, timeoutSec)) * 1000) : 0;
      const r = await fetch(`${P.url()}/chat/completions`, { method: "POST", signal: ctl.signal, headers, body: JSON.stringify({ ...body, model: id, ...(p === "nano" || p === "openrouter" ? { usage: { include: true } } : {}), ...(stream ? { stream: true, stream_options: { include_usage: true } } : {}) }) });
      // deno-lint-ignore no-explicit-any
      let out: any = null;
      if (stream && r.ok && (r.headers.get("content-type") ?? "").includes("event-stream") && r.body) {
        // Read the stream: no first word within `firstSec` → this model is dropped («no first word»).
        let content = "", reasoning = "", finish = "", realModel = "";
        // deno-lint-ignore no-explicit-any
        let usage: any = null;
        const rd = r.body.getReader(); const dec = new TextDecoder(); let buf = "";
        try {
          for (;;) {
            const { value, done } = await rd.read();
            if (done) break;
            buf += dec.decode(value, { stream: true });
            let nl: number;
            while ((nl = buf.indexOf("\n")) >= 0) {
              const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
              if (!line.startsWith("data:")) continue;
              const data = line.slice(5).trim();
              if (!data || data === "[DONE]") continue;
              try {
                const j = JSON.parse(data);
                if (j?.model) realModel = String(j.model);
                if (j?.usage) usage = j.usage;
                const ch = j?.choices?.[0];
                const d = ch?.delta ?? {};
                const piece = typeof d.content === "string" ? d.content : "";
                const think = typeof d.reasoning_content === "string" ? d.reasoning_content : typeof d.reasoning === "string" ? d.reasoning : "";
                if (piece || think) first = true;
                content += piece; reasoning += think;
                if (ch?.finish_reason) finish = ch.finish_reason;
              } catch { /* a broken line: skip it */ }
            }
          }
        } finally {
          clearTimeout(ft);
        }
        out = { model: realModel || id, usage, choices: [{ message: { content, reasoning_content: reasoning || undefined }, finish_reason: finish || null }] };
      } else {
        if (ft) clearTimeout(ft);
        out = await r.json().catch(() => null);
      }
      const msg = out?.choices?.[0]?.message;
      let text = typeof msg?.content === "string" ? msg.content : Array.isArray(msg?.content) ? msg.content.map((c: { text?: string }) => c?.text ?? "").join("") : "";
      text = text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
      if (r.ok && text) {
        if (k >= 0) lastGood[p] = k;
        return { text, real: String(out?.model ?? id), tin: Number(out?.usage?.prompt_tokens) || null, tout: Number(out?.usage?.completion_tokens) || null, key: k, raw: out, cost: Number.isFinite(Number(out?.usage?.cost)) ? Number(out.usage.cost) : null };
      }
      last = r.ok ? (out?.choices?.[0]?.finish_reason === "length" ? "too long (more tokens)" : "empty") : errText(out, r.status);
      if (r.ok || !RETRY.test(`${r.status} ${last}`)) break;
    } catch (e) {
      last = e instanceof Error ? (e.name === "AbortError" ? (firstTimedOut ? `timeout: no first word in ${firstSec} s` : "timeout") : e.message.slice(0, 200)) : "fetch";
      if (last !== "timeout") break;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(last || "error");
}

/** Catalogue of a provider: ids with "vision" when the provider says so. */
export async function listModels(p: string): Promise<{ ok: boolean; error?: string; models: { id: string; vision?: boolean; free?: boolean }[] }> {
  const P = PROV[p];
  if (!P) return { ok: false, error: "provider", models: [] };
  const key = keysOf(p)[0] ?? "";
  if (!key && !P.nokey) return { ok: false, error: "nokey", models: [] };
  try {
    const headers: Record<string, string> = key ? (P.header ? P.header(key) : { Authorization: `Bearer ${key}` }) : {};
    const r = await fetch(`${P.url()}/models${p === "nano" ? "?detailed=true" : ""}`, { headers });
    const j = await r.json();
    const arr = (Array.isArray(j) ? j : j?.data ?? j?.models ?? []) as Record<string, unknown>[];
    const models = arr.map((m) => {
      const id = String(m.id ?? m.name ?? "").replace(/^models\//, "");
      const caps = m.capabilities as { vision?: boolean } | undefined;
      const inm = (m.input_modalities ?? (m.architecture as { input_modalities?: string[] } | undefined)?.input_modalities ?? (m.modalities as { input?: string[] } | undefined)?.input) as string[] | undefined;
      const pricing = m.pricing as { prompt?: string } | undefined;
      return { id, vision: caps?.vision ?? (Array.isArray(inm) ? inm.includes("image") : undefined), free: m.paid_only === false || id.endsWith(":free") || (pricing?.prompt === "0") || undefined };
    }).filter((m) => m.id).sort((a, b) => a.id.localeCompare(b.id));
    return { ok: r.ok, error: r.ok ? undefined : `http ${r.status}`, models };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "fetch", models: [] };
  }
}

// ——— images ———
export const IMG_PROV = ["nano", "arliai", "pollinations", "ovh", "gemini", "llm7", "openrouter", "cloudflare"] as const;

/** Everything an image request can carry. Providers use what they understand and ignore the rest. */
export type ImgOpts = {
  prompt: string; negative?: string; size?: string; n?: number; steps?: number; cfg?: number; sampler?: string; seed?: number;
  init?: string; strength?: number; timeoutSec?: number;
  /** ArliAI (SD.Next): inpaint mask (white = change), clip skip, flow shift, hires fix, face fix, tiling, LoRA in the prompt. */
  mask?: string; maskBlur?: number; inpaintFill?: number; fullRes?: boolean; clipSkip?: number; flowShift?: number;
  hires?: { scale: number; upscaler?: string; steps?: number; denoise?: number }; faces?: boolean; tiling?: boolean; subseed?: number; variation?: number;
};
export type ImgOut = { bytes: Uint8Array; mime: string; real: string; cost?: number | null; seed?: number | null };

const dataB64 = (d: string) => (d.includes(",") ? d.split(",")[1]! : d);

/** Creates one or more images. Models: "nano:qwen-image-3-uncensored", "arliai:Z-Image", "pollinations:zimage",
 * "ovh:stable-diffusion-xl-base-v10" (no key), "gemini:gemini-2.5-flash-image", "llm7:z-image-turbo", "openrouter:…",
 * "cloudflare:@cf/black-forest-labs/flux-1-schnell". `init` (data URL) = from an image (img2img) where the provider supports it. */
export async function makeImages(model: string, o: ImgOpts): Promise<ImgOut[]> {
  const { p, model: id } = route(model, "pollinations");
  const keys = p === "arliai" ? [(env("ARLIAI_API_KEY_IMAGE") || env("ARLIAI_API_KEY_TEXT"))].filter(Boolean) as string[] : keysOf(p);
  if (!keys.length && !PROV[p]?.nokey) throw new Error("nokey");
  const [w, h] = String(o.size ?? "1024x1024").split("x").map((n) => Math.max(256, Math.min(2048, Math.round((Number(n) || 1024) / 8) * 8)));
  const n = Math.max(1, Math.min(4, Number(o.n) || 1));
  const timeoutSec = o.timeoutSec ?? 120;
  let last = "";
  for (const key of keys.length ? keys : [""]) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutSec * 1000);
    try {
      if (p === "gemini") {
        const parts: unknown[] = [{ text: o.negative ? `${o.prompt}\nAvoid: ${o.negative}` : o.prompt }];
        if (o.init) parts.push({ inlineData: { mimeType: o.init.slice(5, o.init.indexOf(";")) || "image/jpeg", data: dataB64(o.init) } });
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${id}:generateContent`, {
          method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ["IMAGE", "TEXT"] } }),
        });
        const j = await r.json().catch(() => null);
        const ps = (j?.candidates?.[0]?.content?.parts ?? []).filter((x: { inlineData?: { data?: string } }) => x?.inlineData?.data);
        if (r.ok && ps.length) return ps.map((x: { inlineData: { data: string; mimeType?: string } }) => ({ bytes: b64(x.inlineData.data), mime: x.inlineData.mimeType ?? "image/png", real: id }));
        last = String(j?.error?.message ?? `http ${r.status}`).slice(0, 220);
        if (!RETRY.test(`${r.status} ${last}`)) break;
        continue;
      }
      if (p === "arliai") {
        // SD.Next API of ArliAI (same as the owner's «ArliAI Studio PRO»): one image per call, model defaults applied.
        const meta = (await imageModels("arliai").catch(() => ({ models: [] as ImgModel[] }))).models.find((m) => m.id === `arliai:${id}`);
        const out: ImgOut[] = [];
        for (let i = 0; i < n; i++) {
          const seed = o.seed != null && o.seed >= 0 ? o.seed + i : -1;
          const base: Record<string, unknown> = {
            prompt: o.prompt, negative_prompt: o.negative ?? meta?.negative ?? "", width: w, height: h, batch_size: 1, seed,
            steps: o.steps ?? meta?.steps ?? 20, cfg_scale: o.cfg ?? meta?.cfg ?? 6, sampler_name: o.sampler || meta?.sampler || "Euler a",
            ...(id && id !== "default" ? { sd_model_checkpoint: id } : {}),
            ...(meta?.extra ?? {}),
          };
          const fs = o.flowShift ?? meta?.flow;
          if (fs != null && Number.isFinite(fs)) base.flow_shift = fs;
          if (o.clipSkip && o.clipSkip > 0) base.override_settings = { CLIP_stop_at_last_layers: o.clipSkip };
          if (o.faces) base.restore_faces = true;
          if (o.tiling) base.tiling = true;
          if (o.variation && o.variation > 0) { base.subseed = o.subseed ?? -1; base.subseed_strength = o.variation; }
          if (o.init) {
            Object.assign(base, { init_images: [dataB64(o.init)], denoising_strength: o.strength ?? 0.6 });
            if (o.mask) Object.assign(base, { mask: dataB64(o.mask), mask_blur: o.maskBlur ?? 4, inpainting_fill: o.inpaintFill ?? 1, inpaint_full_res: o.fullRes !== false });
          } else if (o.hires && o.hires.scale > 1) {
            Object.assign(base, { enable_hr: true, hr_scale: Math.min(2, o.hires.scale), hr_upscaler: o.hires.upscaler || "R-ESRGAN 4x+", hr_second_pass_steps: o.hires.steps ?? 0, denoising_strength: o.hires.denoise ?? 0.4 });
          }
          let got: string | null = null, used: number | null = seed;
          for (const path of o.init ? ["/sdapi/v1/img2img", "/v1/img2img"] : ["/sdapi/v1/txt2img", "/v1/txt2img"]) {
            const r = await fetch(`https://api.arliai.com${path}`, { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify(base) });
            const j = await r.json().catch(() => null);
            if (r.ok && Array.isArray(j?.images) && j.images.length) {
              got = String(j.images[0]);
              try { const info = typeof j.info === "string" ? JSON.parse(j.info) : j.info; if (info?.seed != null) used = Number(info.seed); } catch { /* */ }
              break;
            }
            last = String(j?.error?.message ?? j?.error ?? j?.detail ?? j?.message ?? `http ${r.status}`).slice(0, 220);
            if (r.status !== 404 && r.status !== 405) break;
          }
          if (!got) break;
          const by = b64(dataB64(got));
          out.push({ bytes: by, mime: sniff(by), real: id || "arliai", seed: used });
        }
        if (out.length) return out;
        break;
      }
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (key) headers.Authorization = `Bearer ${key}`;
      if (p === "openrouter") {
        const content: unknown[] = [{ type: "text", text: o.negative ? `${o.prompt}\nAvoid: ${o.negative}` : o.prompt }];
        if (o.init) content.push({ type: "image_url", image_url: { url: o.init } });
        const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST", signal: ctl.signal, headers: { ...headers, "HTTP-Referer": "https://houseofvenus.pl", "X-Title": "House of Venus" },
          body: JSON.stringify({ model: id, modalities: ["image", "text"], messages: [{ role: "user", content }] }),
        });
        const j = await r.json().catch(() => null);
        const imgs = (j?.choices?.[0]?.message?.images ?? []) as { image_url?: { url?: string } }[];
        const out = imgs.map((x) => x?.image_url?.url ?? "").filter((u) => u.startsWith("data:")).map((u) => ({ bytes: b64(u.split(",")[1]!), mime: u.slice(5, u.indexOf(";")), real: id }));
        if (r.ok && out.length) return out;
        last = String(j?.error?.message ?? `http ${r.status}`).slice(0, 220);
        if (!RETRY.test(`${r.status} ${last}`)) break;
        continue;
      }
      // OpenAI-style /images/generations (NanoGPT, Pollinations, OVH, LLM7, Cloudflare…)
      const base = p === "nano" ? "https://nano-gpt.com/v1" : (PROV[p] ?? PROV.pollinations!).url();
      const payload: Record<string, unknown> = { model: id, prompt: o.prompt, size: `${w}x${h}`, n, response_format: "b64_json" };
      if (p === "nano") {
        if (o.steps) payload.num_inference_steps = o.steps;
        if (o.cfg) payload.guidance_scale = o.cfg;
        if (o.seed != null && o.seed >= 0) payload.seed = o.seed;
        if (o.negative) payload.negative_prompt = o.negative;
        if (o.init) { payload.imageDataUrl = o.init; payload.strength = o.strength ?? 0.7; }
      } else if (o.negative) payload.negative_prompt = o.negative;
      const r = await fetch(`${base}/images/generations`, { method: "POST", signal: ctl.signal, headers, body: JSON.stringify(payload) });
      const j = await r.json().catch(() => null);
      const data = (Array.isArray(j?.data) ? j.data : []) as { b64_json?: string; url?: string }[];
      const out: ImgOut[] = [];
      for (const d of data) {
        if (d?.b64_json) { const by = b64(dataB64(d.b64_json)); out.push({ bytes: by, mime: sniff(by), real: id }); }
        else if (d?.url) {
          const im = await fetch(d.url, { signal: ctl.signal });
          if (im.ok) out.push({ bytes: new Uint8Array(await im.arrayBuffer()), mime: im.headers.get("content-type") ?? "image/png", real: id });
        }
      }
      if (r.ok && out.length) {
        const c = Number(j?.cost);
        if (Number.isFinite(c)) out.forEach((x) => (x.cost = c / out.length));
        return out;
      }
      last = String(j?.error?.message ?? j?.error ?? j?.message ?? `http ${r.status}`).slice(0, 220);
      if (!RETRY.test(`${r.status} ${last}`)) break;
    } catch (e) {
      last = e instanceof Error ? (e.name === "AbortError" ? "timeout" : e.message.slice(0, 200)) : "fetch";
      break;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(last || "error");
}

/** Old single-image call, kept for the code that still uses it. */
export async function makeImage(model: string, prompt: string, size = "1024x1024", timeoutSec = 90): Promise<ImgOut> {
  const r = await makeImages(model, { prompt, size, timeoutSec });
  return r[0]!;
}

/** One entry of the image catalogue. */
export type ImgModel = { id: string; name: string; maker: string; provider: string; nsfw: boolean; i2i: boolean; price: number | null; sizes: string[]; steps?: number; cfg?: number; sampler?: string; negative?: string; note?: string;
  /** ArliAI only: model family (SDXL, FLUX, QWEN…), inpaint support, max steps, flow shift and extra params of the model, tags. */
  type?: string; inpaint?: boolean; maxSteps?: number; flow?: number; extra?: Record<string, unknown>; tags?: string[] };

const STATIC_IMG: ImgModel[] = [
  { id: "pollinations:zimage", name: "Z-Image Turbo", maker: "tongyi", provider: "pollinations", nsfw: false, i2i: false, price: 0, sizes: [] },
  { id: "pollinations:flux-2-flex", name: "FLUX.2 Flex", maker: "black-forest-labs", provider: "pollinations", nsfw: false, i2i: false, price: 0, sizes: [] },
  { id: "pollinations:microsoft/mai-image-2.7-flash", name: "MAI Image 2.7 Flash", maker: "microsoft", provider: "pollinations", nsfw: false, i2i: false, price: 0, sizes: [] },
  { id: "pollinations:moss-image", name: "Moss Image", maker: "pollinations", provider: "pollinations", nsfw: false, i2i: false, price: 0, sizes: [] },
  { id: "ovh:stable-diffusion-xl-base-v10", name: "Stable Diffusion XL", maker: "stability", provider: "ovh", nsfw: false, i2i: false, price: 0, sizes: ["1024x1024"] },
  { id: "llm7:z-image-turbo", name: "Z-Image Turbo", maker: "tongyi", provider: "llm7", nsfw: false, i2i: false, price: 0, sizes: [] },
  { id: "gemini:gemini-2.5-flash-image", name: "Nano Banana (Gemini 2.5 Flash Image)", maker: "google", provider: "gemini", nsfw: false, i2i: true, price: 0, sizes: [], note: "free tier, low daily limit" },
  { id: "gemini:gemini-3.1-flash-image", name: "Nano Banana 2 (Gemini 3.1 Flash Image)", maker: "google", provider: "gemini", nsfw: false, i2i: true, price: 0, sizes: [] },
  { id: "cloudflare:@cf/black-forest-labs/flux-1-schnell", name: "FLUX.1 schnell", maker: "black-forest-labs", provider: "cloudflare", nsfw: false, i2i: false, price: 0, sizes: [] },
];

const IMGCACHE: Record<string, { at: number; list: ImgModel[] }> = {};

/** The image catalogue of a provider (NanoGPT and ArliAI live, the others a fixed list). */
export async function imageModels(p: string): Promise<{ ok: boolean; error?: string; models: ImgModel[] }> {
  const hit = IMGCACHE[p];
  if (hit && Date.now() - hit.at < 3_600_000) return { ok: true, models: hit.list };
  try {
    let list: ImgModel[] = [];
    if (p === "nano") {
      const r = await fetch("https://nano-gpt.com/api/v1/image-models?detailed=true");
      const j = await r.json();
      list = ((j?.data ?? []) as Record<string, any>[]).map((m) => {
        const pr = m.pricing ?? {};
        const per = pr.per_image && typeof pr.per_image === "object" ? Object.values(pr.per_image as Record<string, number>).filter((x) => typeof x === "number") : [];
        const price = typeof pr.starting_at === "number" ? pr.starting_at : per.length ? Math.min(...(per as number[])) : null;
        const res = Array.isArray(m.supported_parameters?.resolutions) ? (m.supported_parameters.resolutions as string[]).filter((x) => /^\d+[x*]\d+$/.test(x)).map((x) => x.replace("*", "x")) : [];
        return { id: `nano:${m.id}`, name: String(m.name ?? m.id), maker: String(m.owned_by ?? ""), provider: "nano", nsfw: !!m.capabilities?.nsfw, i2i: !!m.capabilities?.image_to_image, price, sizes: res.slice(0, 16) };
      }).filter((m) => !/upscale|video|remove-bg|background/i.test(m.id));
    } else if (p === "arliai") {
      const key = (env("ARLIAI_API_KEY_IMAGE") || env("ARLIAI_API_KEY_TEXT"));
      if (!key) return { ok: false, error: "nokey", models: [] };
      const r = await fetch("https://api.arliai.com/v1/img-models", { headers: { Authorization: `Bearer ${key}` } });
      const j = await r.json().catch(() => null);
      const arr = (Array.isArray(j) ? j : j?.data ?? j?.models ?? j?.img_models ?? []) as Record<string, any>[];
      list = arr.map((m) => {
        const name = String(m.model_name ?? m.name ?? m.id ?? m.title ?? m.sd_model_checkpoint ?? "");
        const caps = JSON.stringify(m.capabilities ?? m.features ?? "").toLowerCase();
        const d = m.defaults ?? m.recommended ?? m;
        const type = String(m.modelType ?? m.model_type ?? m.type ?? m.model_class ?? m.base ?? "");
        const info = String(m.extraInfo ?? m.description ?? "");
        const n = `${name} ${info}`.toLowerCase(), T = type.toUpperCase();
        const tags: string[] = [];
        if (T === "FLUX" || n.includes("turbo")) tags.push("fast");
        if (T === "QWEN") tags.push("qwen");
        if (T === "LUMINA" || T === "MOSS") tags.push("lumina");
        if (/halcyon|krea|z-image|comradeship|photoreal|realis/.test(n)) tags.push("photo");
        if (/unreal|illustrij|naixl|lunarcherry|2\.5d/.test(n)) tags.push("semi");
        if (/nsfw|lunarcherry|harem|pony|confetti|prefect|toonify|naixl|wai|arlimix|janku|uncensor/.test(n)) tags.push("uncensored");
        if (T === "SDXL" && !n.includes("halcyon")) tags.push("anime");
        return {
          id: `arliai:${name}`, name, maker: type || "arliai", provider: "arliai", nsfw: true, type,
          i2i: m.supportsImg2Img ?? !/no.?img2img/.test(caps), inpaint: m.supportsInpaint ?? undefined, maxSteps: Number(m.maxSteps) || undefined, price: 0, sizes: [],
          steps: Number(d.steps ?? d.recommended_steps ?? d.default_steps) || undefined, cfg: Number.isFinite(Number(d.cfg_scale ?? d.cfg ?? d.recommended_cfg)) && (d.cfg_scale ?? d.cfg ?? d.recommended_cfg) != null ? Number(d.cfg_scale ?? d.cfg ?? d.recommended_cfg) : undefined,
          sampler: (d.sampler_name ?? d.sampler ?? d.recommended_sampler) ? String(d.sampler_name ?? d.sampler ?? d.recommended_sampler) : undefined,
          negative: (m.recommendedNegativePrompt ?? d.negative_prompt ?? d.recommended_negative_prompt) ? String(m.recommendedNegativePrompt ?? d.negative_prompt ?? d.recommended_negative_prompt).slice(0, 600) : undefined,
          flow: d.flow_shift != null && Number.isFinite(Number(d.flow_shift)) ? Number(d.flow_shift) : undefined,
          extra: d.extra_params && typeof d.extra_params === "object" ? d.extra_params as Record<string, unknown> : undefined,
          tags, note: info ? info.slice(0, 240) : undefined,
        };
      }).filter((m) => m.name && !/^(caption|tagger)$/i.test(m.type ?? ""));
      if (!r.ok && !list.length) return { ok: false, error: `http ${r.status}`, models: [] };
    } else {
      list = STATIC_IMG.filter((m) => m.provider === p);
    }
    list.sort((a, b) => a.name.localeCompare(b.name));
    IMGCACHE[p] = { at: Date.now(), list };
    return { ok: true, models: list };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "fetch", models: [] };
  }
}

/** ArliAI upscaler (SD.Next "extra-single-image"). */
export async function upscale(image: string, factor = 2, upscaler = ""): Promise<ImgOut> {
  const key = (env("ARLIAI_API_KEY_IMAGE") || env("ARLIAI_API_KEY_TEXT"));
  if (!key) throw new Error("nokey");
  let last = "";
  for (const url of ["https://api.arliai.com/sdapi/v1/extra-single-image", "https://api.arliai.com/v1/upscale"]) {
    const r = await fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ image: dataB64(image), resize_mode: 0, upscaling_resize: Math.max(1, Math.min(4, factor)), upscaler_1: upscaler || "R-ESRGAN 4x+" }),
    });
    const j = await r.json().catch(() => null);
    const out = j?.image ?? j?.images?.[0];
    if (r.ok && out) { const by = b64(dataB64(out)); return { bytes: by, mime: sniff(by), real: "arliai-upscale" }; }
    last = String(j?.error?.message ?? j?.error ?? j?.detail ?? `http ${r.status}`).slice(0, 220);
  }
  throw new Error(last);
}

/** Samplers, upscalers and LoRAs of the ArliAI image server (cache 6 h). */
let ARLI_LISTS: { at: number; samplers: string[]; upscalers: string[]; loras: string[] } | null = null;
export async function arliaiLists() {
  if (ARLI_LISTS && Date.now() - ARLI_LISTS.at < 6 * 3_600_000) return ARLI_LISTS;
  const key = (env("ARLIAI_API_KEY_IMAGE") || env("ARLIAI_API_KEY_TEXT"));
  const get = async (path: string) => { if (!key) return null; const r = await fetch(`https://api.arliai.com${path}`, { headers: { Authorization: `Bearer ${key}` } }).catch(() => null); return r && r.ok ? await r.json().catch(() => null) : null; };
  const names = (x: unknown) => (Array.isArray(x) ? x : []).map((v) => (v && typeof v === "object" ? String((v as Record<string, unknown>).name ?? (v as Record<string, unknown>).alias ?? "") : String(v))).filter(Boolean);
  const [s, u, l1, l2] = await Promise.all([get("/sdapi/v1/samplers"), get("/sdapi/v1/upscalers"), get("/sdapi/v1/loras"), get("/v1/loras")]);
  const samplers = names(s);
  const upscalers = names(u).filter((x) => x.toLowerCase() !== "none");
  const loras = [...new Set([...names(l1), ...names(l2)])];
  ARLI_LISTS = { at: Date.now(), samplers: samplers.length ? samplers : ["Euler a", "Euler", "DPM++ 2M", "DPM++ 2M SDE", "DPM++ 3M SDE", "UniPC"], upscalers: upscalers.length ? upscalers : ["R-ESRGAN 4x+", "R-ESRGAN 4x+ Anime6B", "4x-UltraSharp", "Lanczos"], loras };
  return ARLI_LISTS;
}

function b64(s: string) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Real type of an image from its first bytes. */
function sniff(b: Uint8Array) {
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57) return "image/webp";
  return "image/png";
}

// ——— prices and real costs ———
// Real price lists read live (cache 6 h): NanoGPT /api/v1/models?detailed=true (USD per million tokens, and whether the
// model is included in the NanoGPT Pro subscription) and OpenRouter /api/v1/models (USD per token, public).
// Every call gets two numbers: `real` = what was really paid for that call (0 for free services and for models included
// in a subscription; the provider's own reported charge when it gives one) and `est` = what the same tokens would cost
// at the list price of the cheapest paid route of the same model (the "hypothetical" value of free use).

export type Price = { in: number; out: number; ctx: number | null; maxOut: number | null; name: string; maker: string; vision: boolean; reasoning: boolean; sub: boolean; src: string; desc: string; created: number | null; openWeights: boolean | null };
type PriceBook = { at: number; nano: Map<string, Price>; or: Map<string, Price> };
let BOOK: PriceBook | null = null;

export async function priceBook(force = false): Promise<PriceBook> {
  if (BOOK && !force && Date.now() - BOOK.at < 6 * 3_600_000) return BOOK;
  const nano = new Map<string, Price>(), or = new Map<string, Price>();
  const [a, b] = await Promise.all([
    fetch("https://nano-gpt.com/api/v1/models?detailed=true").then((r) => r.json()).catch(() => null),
    fetch("https://openrouter.ai/api/v1/models").then((r) => r.json()).catch(() => null),
  ]);
  for (const m of (a?.data ?? []) as Record<string, any>[]) {
    const pr = m.pricing ?? {};
    nano.set(String(m.id), {
      in: Number(pr.prompt) || 0, out: Number(pr.completion) || 0, ctx: Number(m.context_length) || null, maxOut: Number(m.max_output_tokens) || null,
      name: String(m.name ?? m.id), maker: String(m.owned_by ?? ""), vision: !!m.capabilities?.vision, reasoning: !!m.capabilities?.reasoning,
      sub: !!m.subscription?.included, src: "NanoGPT", desc: String(m.description ?? "").slice(0, 600), created: Number(m.created) || null, openWeights: typeof m.open_weights === "boolean" ? m.open_weights : null,
    });
    for (const al of (m.aliases ?? []) as string[]) if (!nano.has(al)) nano.set(al, nano.get(String(m.id))!);
  }
  for (const m of (b?.data ?? []) as Record<string, any>[]) {
    const pr = m.pricing ?? {};
    or.set(String(m.id), {
      in: (Number(pr.prompt) || 0) * 1e6, out: (Number(pr.completion) || 0) * 1e6, ctx: Number(m.context_length) || null, maxOut: Number(m.top_provider?.max_completion_tokens) || null,
      name: String(m.name ?? m.id).replace(/^[^:]+:\s*/, ""), maker: String(m.id).split("/")[0] ?? "", vision: (m.architecture?.input_modalities ?? []).includes("image"),
      reasoning: (m.supported_parameters ?? []).includes("reasoning"), sub: false, src: "OpenRouter", desc: String(m.description ?? "").slice(0, 600), created: Number(m.created) || null, openWeights: typeof m.is_open_weight === "boolean" ? m.is_open_weight : null,
    });
  }
  BOOK = { at: Date.now(), nano, or };
  return BOOK;
}

const norm = (s: string) => s.toLowerCase().replace(/:free$|:thinking$|-instruct$|-it$|-\d{4}$/g, "").replace(/[._\s]/g, "-").replace(/^.*\//, "").replace(/^meta-/, "");
/** Google "latest" aliases → the model they point to today (checked 17/12/2026). */
const ALIAS: Record<string, string> = { "gemini-flash-latest": "google/gemini-3.8-flash", "gemini-flash-lite-latest": "google/gemini-3.5-flash-lite", openai: "openai/gpt-5.4-nano" };

/** List price of a model ("provider:model"), with where the price comes from. */
export async function priceOf(model: string): Promise<Price | null> {
  const B = await priceBook();
  const { p, model: id } = route(model);
  if (p === "nano") return B.nano.get(id) ?? null;
  if (p === "openrouter") {
    const x = B.or.get(id) ?? B.or.get(id.replace(/:free$/, ""));
    return x ? { ...x, in: id.endsWith(":free") ? 0 : x.in, out: id.endsWith(":free") ? 0 : x.out } : null;
  }
  const want = ALIAS[id] ?? id;
  const exact = B.or.get(want) ?? B.nano.get(want);
  if (exact) return { ...exact, src: `${exact.src} (same model)` };
  const k = norm(want);
  let best: Price | null = null;
  for (const [mid, x] of [...B.or.entries(), ...B.nano.entries()]) {
    if (mid.endsWith(":free") || !(x.in || x.out)) continue;
    if (norm(mid) === k && (!best || x.in < best.in)) best = { ...x, src: `${x.src} · ${mid}` };
  }
  return best;
}

/** mode: sub = monthly plan (included models cost 0), credit = prepaid API credit (paid per use), free = free tier. */
export type Sub = { p: string; plan: string; usd: number; on: boolean; note?: string; mode?: "sub" | "credit" | "free"; credit?: number; creditAt?: string };
export type Billing = "free" | "sub" | "paid";

/** How a call is paid: free service, included in an active subscription, or paid per token. */
export async function billingOf(model: string, subs: Sub[] = []): Promise<Billing> {
  const { p, model: id } = route(model);
  const has = (x: string) => subs.some((s) => s.on && s.p === x && (s.mode ?? "sub") === "sub");
  if (p === "arliai") return has("arliai") ? "sub" : "paid";
  if (p === "nano") { const pr = await priceOf(model); return pr?.sub && has("nano") ? "sub" : "paid"; }
  if (p === "openrouter") return id.endsWith(":free") ? "free" : "paid";
  if (has(p)) return "sub";
  // A service set as «prepaid API credit» is paid per use; «free tier» costs nothing (Admin › AI › Costs).
  if (subs.some((s) => s.on && s.p === p && s.mode === "credit")) return "paid";
  if (subs.some((s) => s.on && s.p === p && s.mode === "free")) return "free";
  return ["deepseek", "together"].includes(p) ? "paid" : "free";
}

/** Real and hypothetical cost (USD) of one call. `reported` = the charge the provider itself returned, when any. */
export async function costOf(model: string, tin: number | null, tout: number | null, reported: number | null, subs: Sub[] = []) {
  const pr = await priceOf(model).catch(() => null);
  const billing = await billingOf(model, subs).catch(() => "free" as Billing);
  const est = pr && tin != null ? ((tin * pr.in) + ((tout ?? 0) * pr.out)) / 1e6 : null;
  const real = billing === "paid" ? (reported != null && reported >= 0 ? reported : est) : 0;
  return { real, est, billing, priced: !!pr, priceSrc: pr?.src ?? null };
}

/** Real and hypothetical cost of one image. Real = charge reported by NanoGPT, 0 for free services and ArliAI with its
 * subscription; hypothetical = NanoGPT list price of the same model (or of the model with the same name). */
export async function imageCost(model: string, reported: number | null | undefined, subs: Sub[] = []) {
  const { p, model: id } = route(model, "pollinations");
  const nano = (await imageModels("nano").catch(() => ({ models: [] as ImgModel[] }))).models;
  const k = id.toLowerCase().replace(/[^a-z0-9]/g, "");
  const same = nano.find((m) => m.id === `nano:${id}`) ?? nano.find((m) => m.id.slice(5).toLowerCase().replace(/[^a-z0-9]/g, "") === k || m.name.toLowerCase().replace(/[^a-z0-9]/g, "") === k);
  const est = same?.price ?? null;
  const onSub = subs.some((s) => s.on && s.p === p);
  const billing: Billing = p === "nano" ? (reported === 0 && onSub ? "sub" : "paid") : p === "arliai" ? (onSub ? "sub" : "paid") : "free";
  const real = billing === "paid" ? (reported ?? est ?? null) : 0;
  return { real, est, billing };
}
