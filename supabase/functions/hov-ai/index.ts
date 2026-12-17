// House of Venus — the text AI of the dashboard (Supabase Edge Function `hov-ai`, verify_jwt off: it checks the
// caller itself and answers only staff accounts).
// POST { task: "agent"|"write"|"translate"|"summary", messages: [{ role, content, images?: [dataUrl] }], lang, model? }
//   → { ok, reply, model, real, steps: [{ tool, args, ok }], ms, tokensIn, tokensOut, tried }
//   Messages with photos use the `vision` chain (models that see images) unless `model` is given.
// POST { op: "providers" } → every provider: ready, free, secret names found (never the values).
// POST { op: "models", provider } → catalogue of one provider (with vision/free flags when known).
// POST { op: "ping", model } → a short test answer and its time.
// POST { op: "image", prompt, model?, size?, negative?, n?, steps?, cfg?, sampler?, seed?, init?, strength?, raw?, album? }
//   → creates 1–4 images (img2img with `init`), saves them in Storage media/ai/… and in the table ai_images → { images: [{ id, url }] }.
// POST { op: "imgModels", provider } → image catalogue (NanoGPT and ArliAI live, uncensored flag, price, defaults).
// POST { op: "gallery", q?, fav?, album?, limit? } → images of the table ai_images (older files of Storage too).
// POST { op: "imgUpdate", id, favorite?, album?, nsfw? } / { op: "imgDelete", id } / { op: "upscale", id|url, factor }
// POST { op: "saveImage", data, prompt?, model?, parent? } → saves an image edited in the studio (effects) as a new one.
// Chat extras: system? (persona of the chat), temperature?, maxTokens?, plain? (no tools), task "uncensored".
// Providers and keys: providers.ts (copy of supabase/functions/_shared/providers.ts). Settings: site_settings key `ai`.
// Every call is logged in `vision_calls` (kind = task, "image" or "ping"). The agent only READS the shop.

import { createClient } from "jsr:@supabase/supabase-js@2";
import { chat, imageModels, IMG_PROV, keyNames, listModels, makeImages, PROV, ready, upscale } from "./providers.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// Keep in step with apps/web/src/lib/ai-settings.ts (AI_DEFAULT).
const DEFAULTS = {
  on: true,
  models: {
    agent: ["ovh:DeepSeek-V4.1-Flash-1017", "gemini:gemini-flash-latest", "pollinations:deepseek/deepseek-v4.1-flash-1017", "nano:deepseek/deepseek-v4.1-flash", "arliai:Qwen3.8-27B", "ovh:Meta-Llama-3_3-70B-Instruct"],
    write: ["gemini:gemini-flash-latest", "ovh:DeepSeek-V4.1-Flash-1017", "pollinations:mistralai/mistral-large-4", "arliai:Qwen3.8-27B", "nano:google/gemma-4-31b-it"],
    translate: ["ovh:Meta-Llama-3_3-70B-Instruct", "gemini:gemini-flash-latest", "ovh:DeepSeek-V4.1-Flash-1017", "arliai:Qwen3.8-27B"],
    summary: ["ovh:DeepSeek-V4.1-Flash-1017", "gemini:gemini-flash-latest", "ovh:Meta-Llama-3_3-70B-Instruct", "arliai:Qwen3.8-27B"],
    vision: ["gemini:gemini-flash-latest", "nano:google/gemma-4-31b-it", "pollinations:openai", "openrouter:google/gemma-4-31b-it:free", "arliai:Qwen3.8-27B", "ovh:qwen3-vl-30b-a3b"],
    uncensored: ["nano:deepseek/deepseek-v4.1-flash-uncensored", "nano:qwen/qwen3.8-27b-uncensored", "nano:z-ai/glm-5.3-flash-uncensored", "arliai:Qwen3.8-27B", "nano:huihui-ai/Llama-3.3-70B-Instruct-abliterated"],
    image: ["arliai:Z-Image", "pollinations:zimage", "gemini:gemini-2.5-flash-image", "ovh:stable-diffusion-xl-base-v10", "llm7:z-image-turbo", "pollinations:flux-2-flex"],
  } as Record<string, string[]>,
  persona: "",
  temperature: 0.5,
  maxTokens: 1800,
  timeout: 45,
  imageSize: "1024x1024",
  imageStyle: "",
  tools: { stats: true, orders: true, products: true, catalog: true, members: true, readings: true, app: true, ai: true, wiki: true } as Record<string, boolean>,
};
type Cfg = typeof DEFAULTS;

async function settings(): Promise<Cfg> {
  const { data } = await db.from("site_settings").select("value").eq("key", "ai").maybeSingle();
  const v = (data?.value ?? {}) as Partial<Cfg>;
  return { ...DEFAULTS, ...v, models: { ...DEFAULTS.models, ...(v.models ?? {}) }, tools: { ...DEFAULTS.tools, ...(v.tools ?? {}) } };
}

async function staff(req: Request) {
  const auth = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (auth.split(".").length !== 3) return null;
  const { data } = await db.auth.getUser(auth);
  if (!data?.user) return null;
  const { data: prof } = await db.from("profiles").select("role, full_name").eq("id", data.user.id).maybeSingle();
  if (!prof || prof.role === "customer") return null;
  return { id: data.user.id, role: String(prof.role), name: String(prof.full_name ?? "") };
}

// ——— the agent's tools (read only) ———
const since = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
const TOOLS: Record<string, { help: string; run: (a: Record<string, unknown>) => Promise<unknown> }> = {
  catalog: {
    help: 'catalog {} — the shop in numbers: pieces by status and by category, average price, pieces on sale.',
    run: async () => {
      const { data } = await db.from("products").select("status,category,price,sale_price").limit(5000);
      const byStatus: Record<string, number> = {}, byCat: Record<string, number> = {};
      let sum = 0, n = 0, sale = 0;
      (data ?? []).forEach((x) => {
        byStatus[x.status] = (byStatus[x.status] ?? 0) + 1;
        byCat[x.category] = (byCat[x.category] ?? 0) + 1;
        if (x.price) { sum += Number(x.price); n++; }
        if (x.sale_price) sale++;
      });
      return { total: data?.length ?? 0, byStatus, byCategory: byCat, avgPricePln: n ? Math.round(sum / n) : 0, onSale: sale };
    },
  },
  wiki: {
    help: 'wiki {"query":"Christian Dior New Look","lang":"en"} — short summary from Wikipedia (fashion history, designers, fabrics, astrology). lang en|it|pl.',
    run: async (a) => {
      const lang = ["en", "it", "pl"].includes(String(a.lang)) ? String(a.lang) : "en";
      const q = encodeURIComponent(String(a.query ?? "").slice(0, 120));
      const s = await fetch(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${q}&srlimit=3&format=json&origin=*`).then((r) => r.json()).catch(() => null);
      const hits = (s?.query?.search ?? []) as { title: string }[];
      const out = [];
      for (const h of hits.slice(0, 2)) {
        const j = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(h.title)}`).then((r) => r.json()).catch(() => null);
        if (j?.extract) out.push({ title: j.title, text: String(j.extract).slice(0, 1500), url: j.content_urls?.desktop?.page });
      }
      return out.length ? out : { none: true };
    },
  },
  stats: {
    help: 'stats {"days":30} — orders (count, revenue PLN, by status), new members, readings, HOV APP members and purchases in the last N days (test orders excluded).',
    run: async (a) => {
      const d = Math.max(1, Math.min(365, Number(a.days) || 30));
      const [o, p, r, ap, ao] = await Promise.all([
        db.from("orders").select("status,total,currency").gte("created_at", since(d)).eq("is_test", false),
        db.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", since(d)),
        db.from("readings").select("status,price").gte("created_at", since(d)).eq("is_test", false),
        db.from("app_profiles").select("id", { count: "exact", head: true }).gte("created_at", since(d)),
        db.from("app_orders").select("status,amount_pln").gte("created_at", since(d)).eq("is_test", false),
      ]);
      const by: Record<string, number> = {};
      (o.data ?? []).forEach((x) => (by[x.status] = (by[x.status] ?? 0) + 1));
      return {
        days: d,
        orders: o.data?.length ?? 0,
        ordersByStatus: by,
        revenue: (o.data ?? []).filter((x) => !["cancelled", "refunded", "pending"].includes(x.status)).reduce((s, x) => s + Number(x.total ?? 0), 0),
        newMembers: p.count ?? 0,
        readings: r.data?.length ?? 0,
        appNewMembers: ap.count ?? 0,
        appPurchases: ao.data?.length ?? 0,
        appRevenuePln: (ao.data ?? []).filter((x) => x.status === "paid").reduce((s, x) => s + Number(x.amount_pln ?? 0), 0),
      };
    },
  },
  orders: {
    help: 'orders {"status":"pending","limit":10} — latest shop orders (number, status, total, e-mail, date). status optional.',
    run: async (a) => {
      let q = db.from("orders").select("number,status,total,currency,email,created_at,shipping_method,tracking,is_test").order("created_at", { ascending: false }).limit(Math.min(30, Number(a.limit) || 10));
      if (a.status) q = q.eq("status", String(a.status));
      return (await q).data ?? [];
    },
  },
  products: {
    help: 'products {"query":"blazer","status":"published","limit":10} — pieces of the shop (title, slug, price PLN/EUR, category, era, colour, status). All fields optional.',
    run: async (a) => {
      let q = db.from("products").select("title,slug,price,price_eur,sale_price,category,era,year,color,size,condition,status,venus,created_at").order("created_at", { ascending: false }).limit(Math.min(40, Number(a.limit) || 10));
      if (a.query) q = q.or(`title.ilike.%${String(a.query).replace(/[%,()]/g, "")}%,maker.ilike.%${String(a.query).replace(/[%,()]/g, "")}%`);
      if (a.status) q = q.eq("status", String(a.status));
      const { data } = await q;
      const { count } = await db.from("products").select("id", { count: "exact", head: true });
      return { total: count, items: data ?? [] };
    },
  },
  members: {
    help: 'members {"query":"anna","limit":10} — site members (name, e-mail, role, sun and Venus sign, joined). query optional.',
    run: async (a) => {
      let q = db.from("profiles").select("full_name,email,role,sun_sign,venus_sign,locale,created_at,blocked").order("created_at", { ascending: false }).limit(Math.min(30, Number(a.limit) || 10));
      if (a.query) q = q.or(`full_name.ilike.%${String(a.query).replace(/[%,()]/g, "")}%,email.ilike.%${String(a.query).replace(/[%,()]/g, "")}%`);
      const { data } = await q;
      const { count } = await db.from("profiles").select("id", { count: "exact", head: true });
      return { total: count, items: data ?? [] };
    },
  },
  readings: {
    help: 'readings {"status":"pending","limit":10} — astrology readings ordered (number, kind, status, price, date).',
    run: async (a) => {
      let q = db.from("readings").select("number,kind,status,price,currency,created_at,is_test").order("created_at", { ascending: false }).limit(Math.min(30, Number(a.limit) || 10));
      if (a.status) q = q.eq("status", String(a.status));
      return (await q).data ?? [];
    },
  },
  app: {
    help: 'app {"limit":10} — HOV APP: members, credits, Premium, latest purchases.',
    run: async (a) => {
      const n = Math.min(30, Number(a.limit) || 10);
      const [m, o] = await Promise.all([
        db.from("app_profiles").select("display_name,email,credits,premium_until,venus_sign,origin,created_at").order("created_at", { ascending: false }).limit(n),
        db.from("app_orders").select("kind,credits,amount_pln,status,method,created_at,is_test").order("created_at", { ascending: false }).limit(n),
      ]);
      const { count } = await db.from("app_profiles").select("id", { count: "exact", head: true });
      return { members: count, latestMembers: m.data ?? [], latestPurchases: o.data ?? [] };
    },
  },
  ai: {
    help: 'ai {"days":7} — use of the AI: calls by tool and model, answered %, cost USD.',
    run: async (a) => {
      const { data } = await db.from("vision_calls").select("kind,model,ok,cost_usd").gte("at", since(Math.min(90, Number(a.days) || 7)));
      const g: Record<string, { n: number; ok: number; usd: number }> = {};
      (data ?? []).forEach((x) => {
        const k = `${x.kind} · ${x.model}`;
        g[k] ??= { n: 0, ok: 0, usd: 0 };
        g[k].n++;
        if (x.ok) g[k].ok++;
        g[k].usd += Number(x.cost_usd ?? 0);
      });
      return g;
    },
  },
};

const LANG: Record<string, string> = { it: "Italian", en: "English", pl: "Polish" };
function system(task: string, lang: string, cfg: Cfg, who: { name: string; role: string }) {
  const L = LANG[lang] ?? "English";
  const now = new Date().toLocaleString("en-GB", { timeZone: "Europe/Warsaw", dateStyle: "full", timeStyle: "short" });
  const house = "House of Venus (houseofvenus.pl) is a vintage clothing boutique in Poland joined with astrology: every piece is matched to a Venus sign; there is a community and an app, the HOV APP. Prices are in PLN (EUR shown too).";
  const persona = cfg.persona.trim() ? `\nHouse style: ${cfg.persona.trim().slice(0, 1500)}` : "";
  if (task === "translate") return `You translate texts for ${house} Keep meaning, tone, names and formatting (markdown, line breaks); never add comments, quotes or notes. Reply with the translation only.${persona}`;
  if (task === "summary") return `You summarise texts for the team of ${house} Short, clear, in ${L}, with the key facts first.${persona}`;
  if (task === "write") return `You are the copywriter of ${house} Elegant, warm, precise; no clichés, no invented facts (measurements, brands, years) beyond what is given. Answer in ${L} unless asked otherwise. When asked for JSON, reply with JSON only.${persona}`;
  const tools = Object.entries(TOOLS).filter(([k]) => cfg.tools[k] !== false);
  return `You are Venus Assistant, the internal assistant of the team of ${house} Now: ${now} (Warsaw). You are talking with ${who.name || "a team member"} (role: ${who.role}). Answer in ${L}, clearly, with short paragraphs, lists or small tables (markdown).
You can READ live data with tools. To use one, reply with ONLY a block like:
\`\`\`tool
{"name":"stats","args":{"days":30}}
\`\`\`
Then you receive the result and continue. Use at most 4 tools per question. Never invent numbers: if you need data, use a tool. You cannot change anything in the shop: when asked to change something, explain where in the dashboard it is done (Admin › Pieces, Orders, Users, HOV APP, AI, Settings…) or write a ready draft. You can also look at photos the user attaches, write texts, translate, brainstorm and plan.
Tools:
${tools.map(([, t]) => `- ${t.help}`).join("\n")}${persona}`;
}

type InMsg = { role: string; content: string; images?: string[] };
const IMG = /^data:image\/(jpeg|png|webp|gif);base64,/;

function toMessages(history: InMsg[]) {
  const last = history.length - 1;
  return history.map((m, i) => {
    const imgs = i === last && m.role === "user" ? (m.images ?? []).filter((x) => typeof x === "string" && IMG.test(x) && x.length < 2_800_000).slice(0, 4) : [];
    if (!imgs.length) return { role: m.role, content: m.content };
    return { role: m.role, content: [{ type: "text", text: m.content || "Describe this image." }, ...imgs.map((url) => ({ type: "image_url", image_url: { url } }))] };
  });
}

const log = (row: Record<string, unknown>) => db.from("vision_calls").insert(row).then(() => {}, () => {});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  // deno-lint-ignore no-explicit-any
  let body: Record<string, any>;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: "body" }, 400);
  }
  const me = await staff(req);
  if (!me) return json({ ok: false, error: "forbidden" }, 403);

  if (body.op === "providers") {
    return json({
      ok: true,
      providers: Object.fromEntries(Object.entries(PROV).map(([k, p]) => [k, { name: p.name, site: p.site, kind: p.kind, secret: p.envs[0], prefixes: p.prefixes ?? [], ready: ready(k), nokey: !!p.nokey, keys: keyNames(k), image: (IMG_PROV as readonly string[]).includes(k) }])),
      imageKeyArliai: !!Deno.env.get("ARLIAI_API_KEY_IMAGE"),
    });
  }
  if (body.op === "models") {
    const k = String(body.provider ?? "");
    const r = await listModels(k);
    return json({ ok: r.ok, error: r.error, models: r.models.map((m) => `${k}:${m.id}`), info: r.models.map((m) => ({ id: `${k}:${m.id}`, vision: m.vision, free: m.free })) });
  }
  const cfg = await settings();

  if (body.op === "ping") {
    const model = String(body.model ?? "").trim();
    if (!model) return json({ ok: false, error: "model" }, 400);
    const t0 = Date.now();
    try {
      const r = await chat(model, { messages: [{ role: "user", content: "Reply with one short friendly sentence in Italian about vintage fashion." }], temperature: 0.4, max_tokens: 400 }, Math.min(60, cfg.timeout || 45));
      await log({ who: `u:${me.id}`, user_id: me.id, kind: "ping", model, ok: true, ms: Date.now() - t0, tokens_in: r.tin, tokens_out: r.tout });
      return json({ ok: true, ms: Date.now() - t0, reply: r.text.slice(0, 300), real: r.real, key: r.key });
    } catch (e) {
      const err = e instanceof Error ? e.message : "error";
      await log({ who: `u:${me.id}`, user_id: me.id, kind: "ping", model, ok: false, ms: Date.now() - t0, error: err.slice(0, 200) });
      return json({ ok: false, ms: Date.now() - t0, error: err });
    }
  }

  const save = async (bytes: Uint8Array, mime: string, row: Record<string, unknown>) => {
    const ext = mime.includes("jpeg") ? "jpg" : mime.includes("webp") ? "webp" : "png";
    const path = `ai/${new Date().toISOString().slice(0, 7)}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const up = await db.storage.from("media").upload(path, bytes, { contentType: mime, upsert: false });
    if (up.error) throw new Error(`storage: ${up.error.message}`);
    const url = db.storage.from("media").getPublicUrl(path).data.publicUrl;
    const { data } = await db.from("ai_images").insert({ path, url, created_by: me.id, ...row }).select("id").maybeSingle();
    return { id: data?.id ?? null, url, path };
  };
  const num = (v: unknown, lo: number, hi: number) => (v === undefined || v === null || v === "" || !Number.isFinite(Number(v)) ? undefined : Math.max(lo, Math.min(hi, Number(v))));

  if (body.op === "imgModels") {
    const k = String(body.provider ?? "");
    const ps = k === "all" ? [...IMG_PROV] : [k];
    const all = await Promise.all(ps.map((x) => imageModels(x)));
    return json({ ok: all.some((r) => r.ok), error: all.find((r) => !r.ok)?.error, models: all.flatMap((r) => r.models) });
  }

  if (body.op === "image") {
    const prompt = String(body.prompt ?? "").trim().slice(0, 3000);
    if (!prompt) return json({ ok: false, error: "prompt" }, 400);
    const size = /^\d{3,4}x\d{3,4}$/.test(String(body.size)) ? String(body.size) : cfg.imageSize || "1024x1024";
    const full = !body.raw && cfg.imageStyle?.trim() ? `${prompt}. Style: ${cfg.imageStyle.trim().slice(0, 500)}` : prompt;
    const init = typeof body.init === "string" && /^data:image\//.test(body.init) && body.init.length < 6_000_000 ? body.init : undefined;
    const opts = { prompt: full, negative: String(body.negative ?? "").slice(0, 1500) || undefined, size, n: num(body.n, 1, 4), steps: num(body.steps, 1, 80), cfg: num(body.cfg, 0, 30), sampler: body.sampler ? String(body.sampler).slice(0, 60) : undefined, seed: num(body.seed, -1, 4294967295), init, strength: num(body.strength, 0, 1) };
    const chain = typeof body.model === "string" && body.model.trim() ? [body.model.trim()] : cfg.models.image ?? DEFAULTS.models.image!;
    const tried: string[] = [];
    for (const model of chain) {
      const t0 = Date.now();
      try {
        const imgs = await makeImages(model, opts);
        const [w, h] = size.split("x").map(Number);
        const out = [];
        for (const img of imgs) out.push(await save(img.bytes, img.mime, { prompt, model, provider: model.split(":")[0], params: { negative: opts.negative, size, steps: opts.steps, cfg: opts.cfg, sampler: opts.sampler, seed: opts.seed, strength: init ? opts.strength : undefined, img2img: !!init, style: !body.raw && !!cfg.imageStyle }, width: w, height: h, nsfw: !!body.nsfw, album: String(body.album ?? "").slice(0, 60) }));
        await log({ who: `u:${me.id}`, user_id: me.id, kind: init ? "image+img" : "image", model, ok: true, ms: Date.now() - t0 });
        return json({ ok: true, url: out[0]!.url, path: out[0]!.path, images: out, model, real: imgs[0]!.real, ms: Date.now() - t0, tried });
      } catch (e) {
        const err = e instanceof Error ? e.message.slice(0, 200) : "error";
        tried.push(`${model}: ${err}`);
        await log({ who: `u:${me.id}`, user_id: me.id, kind: "image", model, ok: false, ms: Date.now() - t0, error: err });
      }
    }
    return json({ ok: false, error: "ai", tried });
  }

  if (body.op === "gallery") {
    let q = db.from("ai_images").select("id, url, path, prompt, model, provider, params, width, height, favorite, nsfw, album, created_at").order("created_at", { ascending: false }).limit(Math.min(500, Number(body.limit) || 200));
    if (body.fav) q = q.eq("favorite", true);
    if (body.album) q = q.eq("album", String(body.album));
    if (body.q) q = q.ilike("prompt", `%${String(body.q).replace(/[%_]/g, "").slice(0, 80)}%`);
    const { data } = await q;
    const rows = (data ?? []).map((r) => ({ ...r, at: r.created_at }));
    if (!body.fav && !body.album && !body.q) {
      const known = new Set(rows.map((r) => r.path));
      const { data: months } = await db.storage.from("media").list("ai", { limit: 12, sortBy: { column: "name", order: "desc" } });
      for (const m of months ?? []) {
        const { data: files } = await db.storage.from("media").list(`ai/${m.name}`, { limit: 200, sortBy: { column: "created_at", order: "desc" } });
        for (const f of files ?? []) {
          const path = `ai/${m.name}/${f.name}`;
          if (!known.has(path)) rows.push({ id: null, path, url: db.storage.from("media").getPublicUrl(path).data.publicUrl, prompt: "", model: "", provider: "", params: {}, width: null, height: null, favorite: false, nsfw: false, album: "", created_at: String(f.created_at ?? ""), at: String(f.created_at ?? "") } as never);
        }
      }
    }
    return json({ ok: true, images: rows });
  }

  if (body.op === "imgUpdate" && body.id) {
    const patch: Record<string, unknown> = {};
    if (typeof body.favorite === "boolean") patch.favorite = body.favorite;
    if (typeof body.nsfw === "boolean") patch.nsfw = body.nsfw;
    if (typeof body.album === "string") patch.album = body.album.slice(0, 60);
    const { error } = await db.from("ai_images").update(patch).eq("id", String(body.id));
    return json({ ok: !error, error: error?.message });
  }

  if (body.op === "imgDelete") {
    const path = String(body.path ?? "");
    let p = path;
    if (body.id) {
      const { data } = await db.from("ai_images").select("path").eq("id", String(body.id)).maybeSingle();
      p = data?.path ?? path;
      await db.from("ai_images").delete().eq("id", String(body.id));
    }
    if (p.startsWith("ai/")) await db.storage.from("media").remove([p]);
    return json({ ok: true });
  }

  if (body.op === "upscale" || body.op === "saveImage") {
    const t0 = Date.now();
    try {
      let src = String(body.data ?? "");
      let parent: Record<string, unknown> | null = null;
      if (body.id) {
        const { data } = await db.from("ai_images").select("*").eq("id", String(body.id)).maybeSingle();
        parent = data;
        if (!src && data?.url) src = String(data.url);
      }
      if (!src && body.url) src = String(body.url);
      if (!src.startsWith("data:")) {
        const r = await fetch(src);
        if (!r.ok) throw new Error(`image ${r.status}`);
        const by = new Uint8Array(await r.arrayBuffer());
        let bin = "";
        for (let i = 0; i < by.length; i += 32768) bin += String.fromCharCode(...by.subarray(i, i + 32768));
        src = `data:${r.headers.get("content-type") ?? "image/png"};base64,${btoa(bin)}`;
      }
      let bytes: Uint8Array, mime: string;
      if (body.op === "upscale") {
        const up = await upscale(src, Number(body.factor) || 2, String(body.upscaler ?? ""));
        bytes = up.bytes; mime = up.mime;
      } else {
        const b = atob(src.split(",")[1]!);
        bytes = new Uint8Array(b.length);
        for (let i = 0; i < b.length; i++) bytes[i] = b.charCodeAt(i);
        mime = src.slice(5, src.indexOf(";")) || "image/png";
      }
      const saved = await save(bytes, mime, { prompt: String(body.prompt ?? parent?.prompt ?? "").slice(0, 3000), model: body.op === "upscale" ? "arliai:upscale" : String(body.model ?? "studio:edit"), provider: body.op === "upscale" ? "arliai" : "studio", params: { ...(parent?.params as object ?? {}), parent: parent?.id ?? body.parent ?? null, [body.op]: body.op === "upscale" ? Number(body.factor) || 2 : String(body.effects ?? "") }, album: String(parent?.album ?? body.album ?? ""), nsfw: !!(parent?.nsfw ?? body.nsfw) });
      await log({ who: `u:${me.id}`, user_id: me.id, kind: body.op, model: body.op === "upscale" ? "arliai:upscale" : "studio", ok: true, ms: Date.now() - t0 });
      return json({ ok: true, ...saved, images: [saved], ms: Date.now() - t0 });
    } catch (e) {
      const err = e instanceof Error ? e.message.slice(0, 200) : "error";
      await log({ who: `u:${me.id}`, user_id: me.id, kind: String(body.op), model: "arliai:upscale", ok: false, ms: Date.now() - t0, error: err });
      return json({ ok: false, error: err });
    }
  }

  if (!cfg.on) return json({ ok: false, error: "off" });
  const task = ["agent", "write", "translate", "summary", "uncensored"].includes(String(body.task)) ? String(body.task) : "agent";
  const plain = !!body.plain || task === "uncensored";
  const lang = ["it", "en", "pl"].includes(String(body.lang)) ? String(body.lang) : "en";
  const history = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m: InMsg) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-24)
    .map((m: InMsg) => ({ role: m.role, content: m.content.slice(0, 16000), images: Array.isArray(m.images) ? m.images : undefined }));
  if (!history.length) return json({ ok: false, error: "empty" }, 400);
  const hasImg = history.some((m: InMsg, i: number) => i === history.length - 1 && m.images?.length);
  const chain = typeof body.model === "string" && body.model.trim() ? [body.model.trim()] : hasImg ? cfg.models.vision ?? DEFAULTS.models.vision! : cfg.models[task] ?? DEFAULTS.models[task]!;
  const extra = typeof body.system === "string" && body.system.trim() ? `\n\nInstructions for this chat:\n${body.system.trim().slice(0, 4000)}` : "";
  const sys = task === "uncensored" ? `You are a free, direct assistant for the team of House of Venus (an adult team, private tool). Answer in ${LANG[lang] ?? "English"}, clearly and completely.${extra}` : system(plain && task === "agent" ? "write" : task, lang, cfg, me) + extra;
  const msgs: unknown[] = [{ role: "system", content: sys }, ...toMessages(history)];
  const steps: { tool: string; args: unknown; ok: boolean }[] = [];
  const t0 = Date.now();
  let tin = 0, tout = 0;
  const tried: string[] = [];
  const opts = { temperature: Math.max(0, Math.min(1.8, Number(body.temperature ?? cfg.temperature) || 0.5)), max_tokens: Math.max(256, Math.min(16000, Number(body.maxTokens ?? cfg.maxTokens) || 1800)) };

  for (const model of chain) {
    const m0 = Date.now();
    try {
      let convo = [...msgs];
      for (let round = 0; round < 6; round++) {
        const r = await chat(model, { messages: convo, ...opts }, cfg.timeout || 45);
        tin += r.tin ?? 0;
        tout += r.tout ?? 0;
        const call = task === "agent" && !plain ? r.text.match(/```tool\s*([\s\S]*?)```/) : null;
        if (!call || round === 5) {
          await log({ who: `u:${me.id}`, user_id: me.id, kind: hasImg ? `${task}+img` : task, model, ok: true, ms: Date.now() - m0, tokens_in: tin || null, tokens_out: tout || null });
          return json({ ok: true, reply: r.text.replace(/```tool[\s\S]*?```/g, "").trim(), model, real: r.real, steps, ms: Date.now() - t0, tokensIn: tin, tokensOut: tout, tried });
        }
        let name = "", args: Record<string, unknown> = {}, result: unknown;
        try {
          const j = JSON.parse(call[1]!.trim());
          name = String(j.name ?? "");
          args = (j.args ?? {}) as Record<string, unknown>;
          if (!TOOLS[name] || cfg.tools[name] === false) throw new Error(`unknown tool ${name}`);
          result = await TOOLS[name]!.run(args);
          steps.push({ tool: name, args, ok: true });
        } catch (e) {
          result = { error: e instanceof Error ? e.message : "tool" };
          steps.push({ tool: name || "?", args, ok: false });
        }
        convo = [...convo, { role: "assistant", content: r.text }, { role: "user", content: `TOOL RESULT ${name}:\n${JSON.stringify(result).slice(0, 12000)}\nNow answer the question (or use another tool).` }];
      }
    } catch (e) {
      const err = e instanceof Error ? e.message.slice(0, 200) : "error";
      tried.push(`${model}: ${err}`);
      await log({ who: `u:${me.id}`, user_id: me.id, kind: task, model, ok: false, ms: Date.now() - m0, error: err });
    }
  }
  return json({ ok: false, error: "ai", tried });
});
