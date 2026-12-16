// House of Venus — photos read by an AI that sees images (Supabase Edge Function `hov-vision`, verify_jwt off:
// the HOV APP scanners also work for guests, so the function checks callers itself).
// POST { kind: "garment" | "face", image: "data:image/jpeg;base64,…", lang: "it" | "en" | "pl" }
// POST { op: "status" } (staff) → which secrets are set, spend of the last 24 h, the settings in force.
// POST { op: "models" } → the models each provider offers (names only, for the Admin; ArliAI with ARLIAI_API_KEY_TEXT).
//   → { ok, model, data }  or  { ok: false, error: "off" | "limit" | "image" | "ai" | … }
// The photo is sent to NanoGPT (secret NANOGPT_API_KEY) or ArliAI (ARLIAI_API_KEY_TEXT) and never stored. Every call is logged in
// `vision_calls` (who, kind, model, time, tokens, cost) for the limits and the admin page.
// Settings: site_settings key `vision` (Admin › HOV APP › AI vision): on, garment, face, models (tried in order),
// guestDay / userDay (photos per day), minConf (face), dayBudget (USD per 24 h), timeout, extraGarment / extraFace.
// `use: "wardrobe"` marks a garment photo from the wardrobe scanner (own switch, logged as kind "wardrobe").

import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
// Two providers, both OpenAI-compatible. A model written "arliai:Name" goes to ArliAI, any other to NanoGPT.
const NANO = { key: Deno.env.get("NANOGPT_API_KEY") ?? "", url: "https://nano-gpt.com/api/v1" };
const ARLI = { key: Deno.env.get("ARLIAI_API_KEY_TEXT") ?? "", url: "https://api.arliai.com/v1" };
const route = (m: string) => (m.startsWith("arliai:") ? { ...ARLI, model: m.slice(7) } : { ...NANO, model: m });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// Keep in step with apps/web/src/lib/vision-settings.ts (VISION_DEFAULT).
export const DEFAULTS = {
  on: true,
  face: true,
  garment: true,
  wardrobe: true,
  models: ["google/gemma-4-31b-it", "arliai:Qwen3.8-27B", "qwen/qwen3.7-flash", "google/gemini-3.8-flash"],
  guestDay: 6,
  userDay: 40,
  minConf: 0.55,
  dayBudget: 1,
  timeout: 30,
  extraGarment: "",
  extraFace: "",
};
type Cfg = typeof DEFAULTS;

// USD per million tokens (input, output), for the cost shown in the admin. Unknown models: no cost.
const PRICE: Record<string, [number, number]> = {
  "google/gemma-4-31b-it": [0.11, 0.33],
  "google/gemma-4-26b-a4b-it": [0.0354, 0.0943],
  "qwen/qwen3.7-flash": [0.03, 0.13],
  "deepseek/deepseek-v4.1-flash": [0.0387, 0.4],
  "google/gemini-3.8-flash": [0.75, 3.75],
  "google/gemini-3.1-flash-lite": [0.25, 1.5],
  "anthropic/claude-haiku-5.5": [0.1, 0.5],
  "openai/gpt-5.6-luna": [0.2, 1.2],
};

const LANG: Record<string, string> = { it: "Italian", en: "English", pl: "Polish" };

function prompt(kind: string, lang: string, extra: string) {
  const L = LANG[lang] ?? "English";
  const add = extra.trim() ? `\nExtra instructions from the shop (follow them, but keep the JSON shape): ${extra.trim().slice(0, 800)}` : "";
  if (kind === "garment") {
    return `You are the fashion expert of House of Venus, a vintage boutique. Look at the photo of ONE piece of clothing,
shoes, bag or accessory. Answer ONLY with one JSON object, no other text, no markdown:
{"is_garment":true,"type":"short name of the piece, e.g. wool blazer","category":"top|bottom|dress|outerwear|knitwear|shoes|bag|accessory|jewellery|other",
"colors":[{"hex":"#RRGGBB","name":"colour name","share":0.6}],"pattern":"","material":"most likely fabric","style":"","era":"decade or 'contemporary'",
"fit":"","details":["visible details: buttons, collar, pockets, prints…"],"pairs_with":["3 short ideas"],"care":"one short tip","summary":"two sentences"}
Rules: colours = the colours of the PIECE only (not background, not skin, not the hanger), 1 to 4, most present first, shares add up to 1,
hex as the colour really looks in daylight (correct an obvious yellow or blue cast of the light). If there is no garment in the photo,
answer {"is_garment":false,"summary":"what you see"}. All text values in ${L}; keep the enum words in English.${add}`;
  }
  return `You are a professional colour analyst (seasonal colour analysis). Look at the face in the photo. Do NOT identify the
person and do not guess age, ethnicity or anything about who they are: only colours and the shape of the face.
Answer ONLY with one JSON object, no other text, no markdown:
{"face_found":true,"photo_ok":true,"issues":["e.g. warm artificial light, filter, shadow, make-up, dyed hair"],
"skin_hex":"#RRGGBB","hair_hex":"#RRGGBB","eyes_hex":"#RRGGBB","undertone":"warm|cool|neutral","contrast":"low|medium|high",
"season":"spring|summer|autumn|winter","nuance":"light|true|bright|soft|deep","face_shape":"oval|round|square|oblong|heart|diamond",
"confidence":0.0,"notes":"two short sentences: why this season, and what to wear near the face"}
Rules: judge the natural colours, correcting the cast of the light as a colour analyst would (skin on the cheek, iris colour, hair at the roots
if dyed). confidence 0–1: lower it for bad light, filters, heavy make-up, low resolution. If there is no face, answer {"face_found":false}.
Text values (issues, notes) in ${L}; keep the enum words in English.${add}`;
}

/** The first JSON object in the answer (models sometimes add text, fences or a thinking block). */
function parse(text: string): Record<string, unknown> | null {
  const t = text.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/```(?:json)?/g, "");
  const a = t.indexOf("{");
  const b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try {
    return JSON.parse(t.slice(a, b + 1));
  } catch {
    return null;
  }
}

const hexOk = (h: unknown) => typeof h === "string" && /^#[0-9a-fA-F]{6}$/.test(h);
/** Only the fields the site uses, with safe values. */
function clean(kind: string, d: Record<string, unknown>) {
  const s = (v: unknown, n = 160) => (typeof v === "string" ? v.slice(0, n) : "");
  const list = (v: unknown, n = 6) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, n).map((x) => String(x).slice(0, 120)) : []);
  const one = <T extends string>(v: unknown, ok: readonly T[], def: T): T => (ok.includes(v as T) ? (v as T) : def);
  if (kind === "garment") {
    if (d.is_garment === false) return { is_garment: false, summary: s(d.summary, 300) };
    const cols = (Array.isArray(d.colors) ? d.colors : [])
      .filter((c): c is Record<string, unknown> => !!c && typeof c === "object" && hexOk((c as Record<string, unknown>).hex))
      .slice(0, 4)
      .map((c) => ({ hex: String(c.hex).toUpperCase(), name: s(c.name, 40), share: Math.max(0, Math.min(1, Number(c.share) || 0)) }));
    const tot = cols.reduce((a, c) => a + c.share, 0) || 1;
    cols.forEach((c) => (c.share = Math.round((c.share / tot) * 100) / 100));
    return {
      is_garment: true,
      type: s(d.type, 80),
      category: one(d.category, ["top", "bottom", "dress", "outerwear", "knitwear", "shoes", "bag", "accessory", "jewellery", "other"] as const, "other"),
      colors: cols,
      pattern: s(d.pattern, 60),
      material: s(d.material, 60),
      style: s(d.style, 60),
      era: s(d.era, 40),
      fit: s(d.fit, 60),
      details: list(d.details),
      pairs_with: list(d.pairs_with, 4),
      care: s(d.care, 200),
      summary: s(d.summary, 400),
    };
  }
  if (d.face_found === false) return { face_found: false };
  return {
    face_found: true,
    photo_ok: d.photo_ok !== false,
    issues: list(d.issues, 4),
    skin_hex: hexOk(d.skin_hex) ? String(d.skin_hex).toUpperCase() : null,
    hair_hex: hexOk(d.hair_hex) ? String(d.hair_hex).toUpperCase() : null,
    eyes_hex: hexOk(d.eyes_hex) ? String(d.eyes_hex).toUpperCase() : null,
    undertone: one(d.undertone, ["warm", "cool", "neutral"] as const, "neutral"),
    contrast: one(d.contrast, ["low", "medium", "high"] as const, "medium"),
    season: one(d.season, ["spring", "summer", "autumn", "winter"] as const, "autumn"),
    nuance: one(d.nuance, ["light", "true", "bright", "soft", "deep"] as const, "true"),
    face_shape: one(d.face_shape, ["oval", "round", "square", "oblong", "heart", "diamond"] as const, "oval"),
    confidence: Math.max(0, Math.min(1, Number(d.confidence) || 0)),
    notes: s(d.notes, 400),
  };
}

async function settings(): Promise<Cfg> {
  const { data } = await db.from("site_settings").select("value").eq("key", "vision").maybeSingle();
  const v = (data?.value ?? {}) as Partial<Cfg>;
  for (const k of ["on", "face", "garment", "wardrobe"] as const) if (typeof v[k] !== "boolean") delete v[k];
  const models = Array.isArray(v.models) ? v.models.filter((m) => typeof m === "string" && m.trim()).map((m) => m.trim()).slice(0, 6) : [];
  return { ...DEFAULTS, ...v, models: models.length ? models : DEFAULTS.models };
}

async function who(req: Request): Promise<{ who: string; user: string | null; staff: boolean }> {
  const auth = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (auth.split(".").length === 3) {
    const { data } = await db.auth.getUser(auth);
    if (data?.user) {
      const { data: prof } = await db.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
      const isStaff = !!prof && (prof as { role?: string }).role !== "customer";
      return { who: `u:${data.user.id}`, user: data.user.id, staff: isStaff };
    }
  }
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || req.headers.get("cf-connecting-ip") || "unknown";
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`hov|${ip}`));
  return { who: `g:${Array.from(new Uint8Array(h).slice(0, 10), (b) => b.toString(16).padStart(2, "0")).join("")}`, user: null, staff: false };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  let body: { kind?: string; image?: string; lang?: string; op?: string; use?: string; model?: string };
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: "body" }, 400);
  }
  if ((body as { op?: string }).op === "models") {
    const list = async (P: { key: string; url: string }, vision: boolean) => {
      if (!P.key) return { ok: false, error: "nokey", models: [] as string[] };
      try {
        const r = await fetch(`${P.url}/models${vision ? "?detailed=true" : ""}`, { headers: { Authorization: `Bearer ${P.key}` } });
        const j = await r.json();
        const all = (j?.data ?? []) as { id: string; capabilities?: { vision?: boolean } }[];
        const ids = all.filter((m) => !vision || m.capabilities?.vision).map((m) => m.id).filter(Boolean).sort();
        return { ok: r.ok, error: r.ok ? "" : `http ${r.status}`, models: ids };
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : "fetch", models: [] as string[] };
      }
    };
    const [nano, arli] = await Promise.all([list(NANO, true), list(ARLI, false)]);
    return json({ ok: true, nano, arliai: arli });
  }
  if (body.op === "status") {
    const me = await who(req);
    if (!me.staff) return json({ ok: false, error: "forbidden" }, 403);
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const { data: day } = await db.from("vision_calls").select("cost_usd").gte("at", since);
    const spent = (day ?? []).reduce((a, r) => a + Number(r.cost_usd ?? 0), 0);
    return json({ ok: true, keys: { nanogpt: !!NANO.key, arliaiText: !!ARLI.key, arliaiImage: !!Deno.env.get("ARLIAI_API_KEY_IMAGE") }, spent24h: spent, calls24h: day?.length ?? 0, settings: await settings() });
  }
  const kind = body.kind === "face" ? "face" : body.kind === "garment" ? "garment" : "";
  if (!kind) return json({ ok: false, error: "kind" }, 400);
  const img = String(body.image ?? "");
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(img) || img.length > 2_800_000) return json({ ok: false, error: "image" }, 400);
  const cfg = await settings();
  const me = await who(req);
  // Admins can always try (the test box in the admin), even with the feature switched off.
  const tool = kind === "garment" && body.use === "wardrobe" ? "wardrobe" : kind;
  if (!me.staff && (!cfg.on || !cfg[tool])) return json({ ok: false, error: "off" });
  if (!NANO.key && !ARLI.key) return json({ ok: false, error: "nokey" });
  if (!me.staff) {
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const { count } = await db.from("vision_calls").select("id", { count: "exact", head: true }).eq("who", me.who).gte("at", since);
    if ((count ?? 0) >= (me.user ? cfg.userDay : cfg.guestDay)) return json({ ok: false, error: "limit" });
    if (cfg.dayBudget > 0) {
      const { data: day } = await db.from("vision_calls").select("cost_usd").gte("at", since);
      if ((day ?? []).reduce((a, r) => a + Number(r.cost_usd ?? 0), 0) >= cfg.dayBudget) return json({ ok: false, error: "budget" });
    }
  }

  const lang = ["it", "en", "pl"].includes(String(body.lang)) ? String(body.lang) : "en";
  const tried: string[] = [];
  // The admin test box can try one model on its own.
  const chain = me.staff && typeof body.model === "string" && body.model.trim() ? [body.model.trim().slice(0, 120)] : cfg.models;
  for (const model of chain) {
    const t0 = Date.now();
    let err = "";
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), Math.max(8, Math.min(60, Number(cfg.timeout) || 30)) * 1000);
      const P = route(model);
      if (!P.key) throw new Error("nokey");
      const r = await fetch(`${P.url}/chat/completions`, {
        method: "POST",
        signal: ctl.signal,
        headers: { Authorization: `Bearer ${P.key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: P.model,
          temperature: 0.2,
          max_tokens: 900,
          messages: [{ role: "user", content: [{ type: "text", text: prompt(kind, lang, kind === "garment" ? String(cfg.extraGarment ?? "") : String(cfg.extraFace ?? "")) }, { type: "image_url", image_url: { url: img } }] }],
        }),
      });
      clearTimeout(timer);
      const out = await r.json().catch(() => null);
      const text = out?.choices?.[0]?.message?.content;
      const usage = out?.usage ?? {};
      const tin = Number(usage.prompt_tokens) || null;
      const tout = Number(usage.completion_tokens) || null;
      const p = PRICE[model];
      const cost = p && tin != null ? ((tin * p[0] + (tout ?? 0) * p[1]) / 1e6) : null;
      const parsed = typeof text === "string" ? parse(text) : null;
      if (r.ok && parsed) {
        await db.from("vision_calls").insert({ who: me.who, user_id: me.user, kind: tool, model, ok: true, ms: Date.now() - t0, tokens_in: tin, tokens_out: tout, cost_usd: cost });
        return json({ ok: true, model, tried, ms: Date.now() - t0, tokensIn: tin, tokensOut: tout, cost, minConf: cfg.minConf, data: clean(kind, parsed), raw: me.staff ? String(text).slice(0, 4000) : undefined });
      }
      err = r.ok ? "parse" : String(out?.error?.message ?? out?.error ?? `http ${r.status}`).slice(0, 200);
      await db.from("vision_calls").insert({ who: me.who, user_id: me.user, kind: tool, model, ok: false, ms: Date.now() - t0, tokens_in: tin, tokens_out: tout, cost_usd: cost, error: err });
    } catch (e) {
      err = e instanceof Error ? e.message.slice(0, 200) : "fetch";
      await db.from("vision_calls").insert({ who: me.who, user_id: me.user, kind: tool, model, ok: false, ms: Date.now() - t0, error: err });
    }
    tried.push(`${model}: ${err}`);
  }
  return json({ ok: false, error: "ai", tried: me.staff ? tried : undefined });
});
