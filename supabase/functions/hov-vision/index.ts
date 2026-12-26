// House of Venus — photos read by an AI that sees images (Supabase Edge Function `hov-vision`, verify_jwt off:
// the HOV APP scanners also work for guests, so the function checks callers itself).
// POST { kind: "garment" | "face", image: "data:image/jpeg;base64,…", lang: "it" | "en" | "pl" }
// POST { op: "status" } (staff) → which secrets are set, spend of the last 24 h, the settings in force.
// POST { op: "models" } → the vision models each provider offers (names only, for the Admin).
//   → { ok, model, data }  or  { ok: false, error: "off" | "limit" | "image" | "ai" | … }
// The photo is sent to the models of the chain (providers.ts: NanoGPT, ArliAI, Gemini, Pollinations, OVHcloud…) and never stored. Logged in
// `vision_calls` (who, kind, model, time, tokens, cost) for the limits and the admin page.
// Settings: site_settings key `vision` (Admin › HOV APP › AI vision): on, garment, face, models (tried in order),
// guestDay / userDay (photos per day), minConf (face), dayBudget (USD per 24 h), timeout, extraGarment / extraFace.
// `use: "site"` = the public site (not the app): needs the switch `site` (off by default).
// kind "tarot" (E37): the cards of a spread photographed on a table → { cards: [{ n, rev, x, y }] }; own switch `tarot_rooms`.<room>.photo, off by default.
// Staff-only test kinds: "outfit" (a full look: pieces, Venus sign, style), "venus" (one piece → Venus signs), "ask" (free question, text answer).
// `use: "wardrobe"` marks a garment photo from the wardrobe scanner (own switch, logged as kind "wardrobe").

import { createClient } from "jsr:@supabase/supabase-js@2";
import { venusGuide } from "../_shared/guide.ts";
import { loadKeys, chat, costOf, keysOf, listModels, PROV, ready, route, type Sub } from "./providers.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
// Models: "provider:model" (providers.ts); a model without prefix goes to NanoGPT.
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

const VENUS = "aries, taurus, gemini, cancer, leo, virgo, libra, scorpio, sagittarius, capricorn, aquarius, pisces";
function prompt(kind: string, lang: string, extra: string, question = "") {
  const L = LANG[lang] ?? "English";
  const add = extra.trim() ? `\nExtra instructions from the shop (follow them, but keep the JSON shape): ${extra.trim().slice(0, 800)}` : "";
  if (kind === "tarot") return `The photo shows tarot cards that somebody laid on a table to read them${question ? ` (${question} cards are expected)` : ""}. Say which cards they are.
Any deck can be there: the Rider-Waite-Smith deck of 1909, a deck inspired by it, a Marseilles deck, a modern one. Use the number or name printed on the card when it can be read, else the picture.
Answer ONLY with one JSON object, no other text:
{"cards":[{"card":"the_moon","reversed":false,"side":false,"x":50,"y":50}]}
card = for the 22 major arcana one of: the_fool, the_magician, the_high_priestess, the_empress, the_emperor, the_hierophant, the_lovers, the_chariot, strength, the_hermit, wheel_of_fortune, justice, the_hanged_man, death, temperance, the_devil, the_tower, the_star, the_moon, the_sun, judgement, the_world;
for the 56 minor ones «<rank>_of_<suit>»: rank ace, two, three, four, five, six, seven, eight, nine, ten, page, knight, queen, king; suit cups, wands, pentacles, swords (coins = pentacles, batons or staves = wands).
reversed = the card lies upside down for who looks at the photo (a card lying on its side is not reversed). side = the card lies on its side, across the others. x, y = the middle of the card in percent of the picture, from the top left corner.
Every card once, only cards lying face up. If a card can't be recognised, leave it out: never guess. No cards in the photo: {"cards":[]}.`;
  if (kind === "ask") return `You are the fashion, colour and style expert of House of Venus, a vintage boutique joined with astrology (Venus signs). Look at the photo and answer the question in ${L}, clearly, with short paragraphs or a list. Do not identify people. Question: ${question.slice(0, 1500) || "Describe what you see and what is useful for a vintage fashion shop."}`;
  if (kind === "outfit") {
    return `You are the stylist of House of Venus: vintage fashion read through the Venus sign (the sign of Venus in a birth chart says how a person loves beauty and dresses). Look at the WHOLE outfit in the photo (do not identify the person, no age or ethnicity).
Answer ONLY with one JSON object, no other text:
{"is_outfit":true,"look":"name of the look, e.g. 70s bohemian","pieces":[{"type":"","colors":["#RRGGBB"],"era":""}],"palette":[{"hex":"#RRGGBB","name":""}],
"venus":[{"sign":"one of: ${VENUS}","score":0.0,"why":"one sentence"}],"occasion":"","works":["what works"],"change":["what to change"],"summary":"two sentences"}
Rules: venus = the 3 Venus signs this look suits best, score 0–1, best first; colours of the clothes only. If there is no outfit, answer {"is_outfit":false,"summary":"what you see"}. Text in ${L}; sign names in English.${add}`;
  }
  if (kind === "venus") {
    return `You are the stylist of House of Venus. Look at ONE piece of clothing or accessory and say for which Venus signs it is made (Venus in a birth chart: ${VENUS}).
Answer ONLY with one JSON object, no other text:
{"is_garment":true,"type":"","colors":[{"hex":"#RRGGBB","name":""}],"style":"","era":"","venus":[{"sign":"","score":0.0,"why":"one sentence"}],"element":"fire|earth|air|water","mood":["3 words"],"title":"a poetic product title","description":"60 words for the shop page","summary":"two sentences"}
Rules: venus = 3 signs, best first, score 0–1. Text in ${L}; sign and element names in English.${add}`;
  }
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
/** The cards of House of Venus: 1–22 the major arcana (8 Justice, 11 Strength, 22 the Fool), 23–36 cups, 37–50 wands, 51–64 pentacles, 65–78 swords (as in apps/web/src/lib/deck-face.ts). */
const MAJOR = ["magician", "priestess", "empress", "emperor", "hierophant", "lover", "chariot", "justice", "hermit", "wheel", "strength", "hanged", "death", "temperance", "devil", "tower", "star", "moon", "sun", "judg", "world", "fool"];
const RANK = ["ace", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "page", "knight", "queen", "king"], SUIT = ["cup", "wand", "pentacle", "sword"];
function cardNumber(v: unknown): number {
  const s = String(v ?? "").toLowerCase().replace(/coins?/, "pentacles").replace(/batons?|staves|staffs?/, "wands").replace(/\bjack\b|\bprincess\b|\bknave\b/, "page"), su = SUIT.findIndex((x) => s.includes(x));
  if (su >= 0) { const w = s.split(/[^a-z0-9]+/), r = RANK.findIndex((x, i) => w.includes(x) || w.includes(String(i + 1))); return r < 0 ? 0 : 23 + su * 14 + r; }
  return MAJOR.findIndex((x) => s.includes(x)) + 1;
}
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
  if (kind === "tarot") {
    const pc = (v: unknown) => Math.max(0, Math.min(100, Number(v) || 0)), seen = new Set<number>();
    return { cards: (Array.isArray(d.cards) ? d.cards : []).slice(0, 24).flatMap((c: Record<string, unknown>) => { const n = cardNumber(c?.card); if (!n || seen.has(n)) return []; seen.add(n); return [{ n, rev: c.reversed === true, x: pc(c.x), y: pc(c.y), side: c.side === true }]; }) };
  }
  if (kind === "outfit" || kind === "venus" || kind === "ask") return d;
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

/** Active subscriptions (site_settings `ai`.subs) — they decide whether a call is paid or included. */
type Brain = { on?: boolean; knowledge?: string; places?: Record<string, string> };
async function aiCfg(): Promise<{ subs?: Sub[]; brain?: Brain }> {
  const { data } = await db.from("site_settings").select("value").eq("key", "ai").maybeSingle();
  return (data?.value ?? {}) as { subs?: Sub[]; brain?: Brain };
}
async function subsOf(): Promise<Sub[]> {
  const v = await aiCfg();
  return Array.isArray(v.subs) ? v.subs : [{ p: "nano", plan: "Pro", usd: 12, on: true }, { p: "arliai", plan: "Core", usd: 15, on: true }];
}
/** «Venus + AI» for the photo tools: a short line about the house goes before the brief (off = Pure AI). */
async function houseLine(): Promise<string> {
  const b = (await aiCfg()).brain ?? {};
  if (b.on === false || b.places?.vision === "pure") return "";
  const k = (b.knowledge ?? "").trim();
  return `Context: you work for House of Venus (houseofvenus.pl), a boutique of one-of-a-kind vintage and couture pieces guided by the natal Venus sign, with an app (HOV APP) for members.${k ? `\nMore about House of Venus:\n${k.slice(0, 2500)}` : ""}\n\n`;
}

async function settings(): Promise<Cfg> {
  const { data } = await db.from("site_settings").select("value").eq("key", "vision").maybeSingle();
  const v = (data?.value ?? {}) as Partial<Cfg>;
  for (const k of ["on", "face", "garment", "wardrobe", "site"] as const) if (typeof v[k] !== "boolean") delete v[k];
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
  await loadKeys(); // keys pasted in the admin (Vault), once a minute
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  let body: { kind?: string; image?: string; lang?: string; op?: string; use?: string; model?: string; question?: string; admin?: boolean; where?: string; mode?: string; count?: number; room?: string };
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: "body" }, 400);
  }
  if ((body as { op?: string }).op === "models") {
    const vis = async (k: string) => {
      const r = await listModels(k);
      return { ok: r.ok, error: r.error ?? "", models: r.models.filter((m) => k === "arliai" || m.vision !== false).map((m) => (k === "nano" ? m.id : `${k}:${m.id}`)) };
    };
    const ks = ["nano", "arliai", "gemini", "openrouter", "pollinations", "llm7", "ovh"];
    const res = await Promise.all(ks.map(vis));
    return json({ ok: true, ...Object.fromEntries(ks.map((k, i) => [k, res[i]])) });
  }
  if (body.op === "status") {
    const me = await who(req);
    if (!me.staff) return json({ ok: false, error: "forbidden" }, 403);
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const { data: day } = await db.from("vision_calls").select("cost_usd").gte("at", since);
    const spent = (day ?? []).reduce((a, r) => a + Number(r.cost_usd ?? 0), 0);
    return json({ ok: true, keys: { nanogpt: keysOf("nano").length > 0, arliaiText: keysOf("arliai").length > 0, arliaiImage: !!Deno.env.get("ARLIAI_API_KEY_IMAGE"), gemini: keysOf("gemini").length, openrouter: keysOf("openrouter").length > 0, pollinations: keysOf("pollinations").length > 0, llm7: keysOf("llm7").length > 0 }, ready: Object.fromEntries(Object.keys(PROV).map((k) => [k, ready(k)])), spent24h: spent, calls24h: day?.length ?? 0, settings: await settings() });
  }
  const kind = ["face", "garment", "outfit", "venus", "ask", "tarot"].includes(String(body.kind)) ? String(body.kind) : "";
  if (!kind) return json({ ok: false, error: "kind" }, 400);
  const img = String(body.image ?? "");
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(img) || img.length > 2_800_000) return json({ ok: false, error: "image" }, 400);
  const cfg = await settings();
  const me = await who(req);
  // Admins can always try (the test box in the admin), even with the feature switched off.
  const tool = kind === "garment" && body.use === "wardrobe" ? "wardrobe" : kind;
  if (!me.staff && !["face", "garment", "wardrobe", "tarot"].includes(tool)) return json({ ok: false, error: "forbidden" }, 403);
  // E37: the photo of a spread has its own switch in the options of the reading room (Admin › Tarot rooms), off until switched on.
  if (tool === "tarot" && !me.staff) {
    const { data } = await db.from("site_settings").select("value").eq("key", "tarot_rooms").maybeSingle(), r = (data?.value ?? {}) as Record<string, { photo?: boolean }>;
    if (!cfg.on || r[body.room === "couture" ? "couture" : "classic"]?.photo !== true) return json({ ok: false, error: "off" });
  } else if (!me.staff && (!cfg.on || !cfg[tool as "face"] || (body.use === "site" && !cfg.site))) return json({ ok: false, error: "off" });
  // AI total switch (site_settings ai.on) and AI in the admin panels: they stop the photo tools for everyone, staff too.
  const aiS = (await aiCfg().catch(() => ({}))) as { on?: boolean; adminSite?: boolean; adminApp?: boolean; staffUnlimited?: boolean };
  if (aiS.on === false) return json({ ok: false, error: "off" });
  if (me.staff && body.admin && ((body.where === "app" && aiS.adminApp === false) || (body.where !== "app" && aiS.adminSite === false))) return json({ ok: false, error: "off_admin" });
  // Ceilings of the spending and the emergency switch (Admin, Control).
  const { data: cap } = await db.rpc("ai_allow", { p_kind: tool });
  if (cap && cap !== "ok") return json({ ok: false, error: "budget" });
  // Limits: for everyone but the staff (Admin › AI › «Staff without limits», on by default).
  if (!me.staff || aiS.staffUnlimited === false) {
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
  // Services switched off in the dashboard (e.g. a subscription that ended) are skipped; the free ones keep working.
  const offP = (((await aiCfg().catch(() => ({}))) as { off?: string[] }).off ?? []);
  const chain = (me.staff && typeof body.model === "string" && body.model.trim() ? [body.model.trim().slice(0, 120)] : cfg.models).filter((m: string) => !offP.includes(route(m).p));
  if (!chain.length) return json({ ok: false, error: "provider_off" });
  const house = body.mode === "pure" ? "" : (await houseLine().catch(() => "")) + (kind === "garment" || kind === "outfit" || kind === "venus" ? await venusGuide() : "");
  for (const model of chain) {
    const t0 = Date.now();
    let err = "";
    try {
      const prompt0 = house + prompt(kind, lang, kind === "face" ? String(cfg.extraFace ?? "") : String(cfg.extraGarment ?? ""), kind === "tarot" ? String(Math.max(0, Math.min(20, Math.round(Number(body.count) || 0))) || "") : String(body.question ?? ""));
      const r0 = await chat(model, { temperature: kind === "ask" ? 0.5 : 0.2, max_tokens: kind === "ask" ? 2500 : 1600, messages: [{ role: "user", content: [{ type: "text", text: prompt0 }, { type: "image_url", image_url: { url: img } }] }] }, Math.max(8, Math.min(60, Number(cfg.timeout) || 30)), "nano", { src: "hov-vision", kind: String(kind), uid: me.user });
      const { text, tin, tout } = r0;
      const subs = await subsOf();
      const cc = await costOf(model, tin, tout, r0.cost, subs).catch(() => null);
      const cost = cc ? cc.real : null;
      const extraCols = { est_usd: cc?.est ?? null, billing: cc?.billing ?? null, provider: route(model).p, real_model: r0.real };
      const parsed = kind === "ask" ? (text.trim() ? { answer: text.replace(/<think>[\s\S]*?<\/think>/g, "").trim().slice(0, 8000) } : null) : parse(text);
      if (parsed) {
        await db.from("vision_calls").insert({ who: me.who, user_id: me.user, kind: tool, model, ok: true, ms: Date.now() - t0, tokens_in: tin, tokens_out: tout, cost_usd: cost, ...extraCols });
        return json({ ok: true, model, tried, ms: Date.now() - t0, tokensIn: tin, tokensOut: tout, cost, est: cc?.est ?? null, billing: cc?.billing ?? null, real: r0.real, minConf: cfg.minConf, data: clean(kind, parsed), raw: me.staff ? String(text).slice(0, 4000) : undefined });
      }
      err = "parse";
      await db.from("vision_calls").insert({ who: me.who, user_id: me.user, kind: tool, model, ok: false, ms: Date.now() - t0, tokens_in: tin, tokens_out: tout, cost_usd: cost, ...extraCols, error: err });
    } catch (e) {
      err = e instanceof Error ? e.message.slice(0, 200) : "fetch";
      await db.from("vision_calls").insert({ who: me.who, user_id: me.user, kind: tool, model, ok: false, ms: Date.now() - t0, error: err });
    }
    tried.push(`${model}: ${err}`);
  }
  return json({ ok: false, error: "ai", tried: me.staff ? tried : undefined });
});
