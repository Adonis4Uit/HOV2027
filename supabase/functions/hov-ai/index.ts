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
// Private vault (owners of ai_vault.vault.owners only, with the vault password): { op: "vaultInfo" } → { owner };
//   vaultCheck, vaultList, vaultAdd (public → private), vaultPublic (private → public), vaultDelete, vaultPass, vaultOwners,
//   vaultStore (counts), vaultToServer / vaultToSupabase (copy the vault, the other copy stays as `backup`).
//   image / upload / saveImage / upscale with { private: true, password } save in the bucket `ai-private` (never public).
// Studio gate: { op: "gate", password } → { ok } (password of ai_vault.gate; the switch is site_settings ai.studio.gate).
// Chat extras: system? (persona of the chat), temperature?, maxTokens?, plain? (no tools), task "uncensored".
// Providers and keys: providers.ts (copy of supabase/functions/_shared/providers.ts). Settings: site_settings key `ai`.
// Every call is logged in `vision_calls` (kind = task, "image" or "ping"). The agent only READS the shop.

import { createClient } from "jsr:@supabase/supabase-js@2";
import { loadKeys, whileLive, arliaiLists, billingOf, chat, costOf, imageCost, imageModels, IMG_PROV, keyNames, keysOf, listModels, makeImages, priceBook, priceOf, PROV, ready, route, type Sub, upscale } from "./providers.ts";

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
  /** Active subscriptions (editable in the dashboard). Prices checked 17/12/2026: NanoGPT Pro $12/month; ArliAI Core $15, Plus $20, Pro $30, Max $160. */
  subs: [{ p: "nano", plan: "Pro", usd: 12, on: true }, { p: "arliai", plan: "Core", usd: 15, on: true }] as Sub[],
  // «Venus + AI» (knows the house) or «Pure AI», per place (keep in step with apps/web/src/lib/ai-settings.ts).
  adminSite: true,
  adminApp: true,
  brain: { on: true, knowledge: "", toggle: true, places: { chat: "venus", text: "venus", image: "venus", vision: "venus", quick: "venus", uncensored: "pure" } as Record<string, string> },
  /** Services switched off (no subscription or credits): their models are skipped everywhere until switched on again. */
  off: [] as string[],
};
type Cfg = typeof DEFAULTS;

async function settings(): Promise<Cfg> {
  const { data } = await db.from("site_settings").select("value").eq("key", "ai").maybeSingle();
  const v = (data?.value ?? {}) as Partial<Cfg>;
  return { ...DEFAULTS, ...v, models: { ...DEFAULTS.models, ...(v.models ?? {}) }, tools: { ...DEFAULTS.tools, ...(v.tools ?? {}) }, subs: Array.isArray(v.subs) ? v.subs : DEFAULTS.subs, off: Array.isArray(v.off) ? v.off.map(String) : [], brain: { ...DEFAULTS.brain, ...(v.brain ?? {}), places: { ...DEFAULTS.brain.places, ...(v.brain?.places ?? {}) } } };
}

async function staff(req: Request) {
  const auth = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (auth.split(".").length !== 3) return null;
  const { data } = await db.auth.getUser(auth);
  if (!data?.user) return null;
  const { data: prof } = await db.from("profiles").select("role, full_name, team_scope, desks, blocked").eq("id", data.user.id).maybeSingle();
  // A person with only a panel of her own (N90) may ask for a text, never for the tools, the services or the pictures of the administration.
  const desk = prof?.role === "customer" && !prof.blocked && (!!prof.team_scope || (Array.isArray(prof.desks) && prof.desks.length > 0));
  if (!prof || (prof.role === "customer" && !desk)) return null;
  return { id: data.user.id, desk, role: desk ? "team" : String(prof.role), name: String(prof.full_name ?? ""), email: String(data.user.email ?? "").toLowerCase() };
}

// ——— private vault and studio gate (passwords kept as salt + sha256 in the table ai_vault, service role only) ———
const hex = async (t: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))), (b) => b.toString(16).padStart(2, "0")).join("");
type VaultRow = { salt?: string; hash?: string; owners?: string[]; n?: number; at?: number };
const vrow = async (key: string): Promise<VaultRow> => ((await db.from("ai_vault").select("value").eq("key", key).maybeSingle()).data?.value ?? {}) as VaultRow;
const vput = (key: string, value: VaultRow) => db.from("ai_vault").upsert({ key, value, updated_at: new Date().toISOString() });
/** Checks a password; 8 wrong tries in 10 minutes lock that person out for 10 minutes. */
async function passOk(key: "vault" | "gate", pw: unknown, uid: string): Promise<boolean | "locked"> {
  const v = await vrow(key);
  if (!v.hash || !v.salt || typeof pw !== "string" || !pw || pw.length > 200) return false;
  const fk = `fails:${key}:${uid}`;
  const f = await vrow(fk);
  const fresh = f.at && Date.now() - f.at < 600_000;
  if (fresh && (f.n ?? 0) >= 8) return "locked";
  const ok = (await hex(`${v.salt}:${pw}`)) === v.hash;
  if (ok) { if (f.n) await db.from("ai_vault").delete().eq("key", fk); return true; }
  await vput(fk, { n: (fresh ? f.n ?? 0 : 0) + 1, at: fresh ? f.at : Date.now() });
  await new Promise((r) => setTimeout(r, 600));
  return false;
}
async function setPass(key: "vault" | "gate", pw: string) {
  const salt = crypto.randomUUID().replace(/-/g, "");
  await vput(key, { ...(await vrow(key)), salt, hash: await hex(`${salt}:${pw}`) });
}
// The owner of the house (only she gives access to the vault to other accounts, and only she changes its passwords).
const PRIMARY = (Deno.env.get("VAULT_PRIMARY") ?? "adonis.gagliardi@gmail.com").toLowerCase();
const isOwner = async (email: string) => !!email && (email.toLowerCase() === PRIMARY || ((await vrow("vault")).owners ?? []).map((x) => String(x).toLowerCase()).includes(email.toLowerCase()));
// ——— the file store on the site server (Admin › File manager › «Where to save»: ai = "server") ———
// Rows stored there have a path that starts with "srv:"; public files are at <site>/files/<path>, private ones only
// through a signed link <site>/api/files/p/<path>?e=&s= (HMAC with the Vault key hov_files_key).
const SITE = (Deno.env.get("HOV_SITE_URL") ?? "https://houseofvenus.pl").replace(/\/$/, "");
let FKEY = "";
const fkey = async () => (FKEY ||= String((await db.rpc("files_key")).data ?? ""));
const enc = (p: string) => p.split("/").map(encodeURIComponent).join("/");
const isSrv = (p: string) => p.startsWith("srv:");
const srvRel = (p: string) => p.replace(/^srv:/, "");
async function filesMode(priv = false): Promise<"supabase" | "server"> {
  const { data } = await db.from("site_settings").select("value").eq("key", "files").maybeSingle();
  const v = (data?.value ?? null) as { ai?: string; vault?: string } | null;
  return (priv ? v?.vault : v?.ai) === "server" ? "server" : "supabase";
}
async function srvPut(rel: string, bytes: Uint8Array, priv: boolean): Promise<string> {
  const r = await fetch(`${SITE}/api/files/put`, { method: "POST", headers: { "x-hov-files-key": await fkey(), "x-path": rel, "x-private": priv ? "1" : "0", "Content-Type": "application/octet-stream" }, body: bytes });
  const j = (await r.json().catch(() => ({}))) as { ok?: boolean; path?: string; error?: string };
  if (!j.ok || !j.path) throw new Error(`server store: ${j.error ?? r.status}`);
  return j.path;
}
async function srvGet(rel: string, priv: boolean): Promise<Uint8Array> {
  const r = await fetch(`${SITE}/api/files/put?path=${encodeURIComponent(rel)}&private=${priv ? 1 : 0}`, { headers: { "x-hov-files-key": await fkey() } });
  if (!r.ok) throw new Error(`server store: ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
}
async function srvDel(rel: string, priv: boolean) {
  await fetch(`${SITE}/api/files/put?path=${encodeURIComponent(rel)}&private=${priv ? 1 : 0}`, { method: "DELETE", headers: { "x-hov-files-key": await fkey() } }).catch(() => null);
}
async function srvSign(rel: string, ttl = 3600) {
  const e = Math.floor(Date.now() / 1000) + ttl;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(await fkey()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${rel}:${e}`)));
  return `${SITE}/api/files/p/${enc(rel)}?e=${e}&s=${[...sig].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}
const slugPart = (v: unknown, f: string) => String(v ?? "").toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || f;

const sign = async (path: string) => (isSrv(path) ? srvSign(srvRel(path)) : (await db.storage.from("ai-private").createSignedUrl(path, 3600)).data?.signedUrl ?? "");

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
  const house = "House of Venus (houseofvenus.pl) is a vintage clothing boutique in Poland joined with astrology: every piece is matched to a Venus sign; there is a community and an app, the HOV APP. Prices are in PLN (EUR shown too). The brand is always written «House of Venus», in every language: never «the house», «la casa», «la maison» or «dom» for the brand.";
  const know = cfg.brain?.knowledge?.trim() ? `\nWhat you know about House of Venus (always stay coherent with it):\n${cfg.brain.knowledge.trim().slice(0, 6000)}` : "";
  const persona = (cfg.persona.trim() ? `\nStyle of House of Venus: ${cfg.persona.trim().slice(0, 1500)}` : "") + know;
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

const raw = (row: Record<string, unknown>) => db.from("vision_calls").insert(row).then(() => {}, () => {});
let SUBS: Sub[] = DEFAULTS.subs;
/** Logs a call with its real cost (what was paid) and its hypothetical cost (list price of the same tokens). */
const log = async (row: Record<string, unknown> & { model?: string; tokens_in?: number | null; tokens_out?: number | null }, reported: number | null = null, realModel?: string) => {
  const m = String(row.model ?? "");
  try {
    const c = m && !m.startsWith("studio") ? await costOf(m, row.tokens_in ?? null, row.tokens_out ?? null, reported, SUBS) : null;
    await raw({ ...row, provider: m ? route(m).p : null, real_model: realModel ?? null, billing: c?.billing ?? null, cost_usd: row.cost_usd ?? (c ? c.real : null), est_usd: row.est_usd ?? (c ? c.est : null) });
  } catch { await raw(row); }
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  await loadKeys(); // keys pasted in the admin (Vault), once a minute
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
  if (me.desk && (body.op || !["write", "translate", "summary"].includes(String(body.task)))) return json({ ok: false, error: "forbidden" }, 403);

  if (body.op === "gate") {
    const r = await passOk("gate", body.password, me.id);
    return json({ ok: r === true, error: r === "locked" ? "locked" : r ? undefined : "password" });
  }
  const owner = await isOwner(me.email);
  if (body.op === "vaultInfo") return json({ ok: true, owner, primary: owner && me.email.toLowerCase() === PRIMARY });
  /** True when the caller owns the vault and sent its password. */
  const vaultOk = async () => (owner ? (await passOk("vault", body.password, me.id)) === true : false);
  if (typeof body.op === "string" && body.op.startsWith("vault")) {
    if (!owner) return json({ ok: false, error: "forbidden" }, 403);
    const pr = await passOk("vault", body.password, me.id);
    if (pr !== true) return json({ ok: false, error: pr === "locked" ? "locked" : "password" });
    if (body.op === "vaultCheck") return json({ ok: true, owners: (await vrow("vault")).owners ?? [] });
    // File manager: 1-hour links to private files kept on the site server (only owner + vault password).
    if (body.op === "vaultSign") {
      const paths = (Array.isArray(body.paths) ? body.paths : []).map((x: unknown) => String(x).replace(/^srv:/, "").replace(/\.\.+/g, "")).slice(0, 200);
      return json({ ok: true, urls: await Promise.all(paths.map((p: string) => srvSign(p))) });
    }
    if ((body.op === "vaultPass" || body.op === "vaultOwners") && me.email.toLowerCase() !== PRIMARY) return json({ ok: false, error: "primary" }, 403);
    if (body.op === "vaultPass") {
      const next = String(body.next ?? "");
      if (next.length < 6 || next.length > 100) return json({ ok: false, error: "short" });
      await setPass(body.which === "gate" ? "gate" : "vault", next);
      return json({ ok: true });
    }
    if (body.op === "vaultOwners") {
      const list = [...new Set([PRIMARY, ...(Array.isArray(body.owners) ? body.owners : []).map((x: unknown) => String(x).trim().toLowerCase()).filter((x: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x))])].slice(0, 10);
      await vput("vault", { ...(await vrow("vault")), owners: list });
      return json({ ok: true, owners: list });
    }
    if (body.op === "vaultList") {
      let q = db.from("ai_images").select("id, path, prompt, model, provider, params, width, height, favorite, nsfw, album, kind, source, tags, cost_usd, est_usd, created_at").eq("private", true).order("created_at", { ascending: false }).limit(Math.min(600, Number(body.limit) || 300));
      if (body.q) q = q.ilike("prompt", `%${String(body.q).replace(/[%_]/g, "").slice(0, 80)}%`);
      if (body.album) q = q.eq("album", String(body.album));
      if (body.fav) q = q.eq("favorite", true);
      if (body.kind) q = q.eq("kind", String(body.kind));
      if (body.source) q = q.eq("source", String(body.source));
      const { data } = await q;
      const rows = data ?? [];
      const sup = rows.filter((r) => !isSrv(r.path));
      const signedSup = sup.length ? (await db.storage.from("ai-private").createSignedUrls(sup.map((r) => r.path), 3600)).data ?? [] : [];
      const byPath = new Map(sup.map((r, i) => [r.path, signedSup[i]?.signedUrl ?? ""]));
      const urls = await Promise.all(rows.map((r) => (isSrv(r.path) ? srvSign(srvRel(r.path)) : Promise.resolve(byPath.get(r.path) ?? ""))));
      return json({ ok: true, images: rows.map((r, i) => ({ ...r, private: true, at: r.created_at, url: urls[i] ?? "" })) });
    }
    // Where the vault lives: how many private images are on the site server and how many on Supabase.
    if (body.op === "vaultStore") {
      const { data } = await db.from("ai_images").select("path, backup").eq("private", true).limit(5000);
      const rows = data ?? [];
      return json({ ok: true, server: rows.filter((r) => isSrv(r.path)).length, supabase: rows.filter((r) => !isSrv(r.path)).length, backups: rows.filter((r) => isSrv(r.path) && r.backup).length });
    }
    // Copies private images from Supabase to the site server (private folder vault/), in batches; the Supabase file
    // stays as a backup (column backup) and the vault shows the server copy from now on.
    if (body.op === "vaultToServer") {
      const { data } = await db.from("ai_images").select("id, path").eq("private", true).not("path", "like", "srv:%").limit(20);
      let moved = 0;
      const errors: string[] = [];
      for (const r of data ?? []) {
        try {
          const dl = await db.storage.from("ai-private").download(r.path);
          if (dl.error || !dl.data) throw new Error(dl.error?.message ?? "download");
          const np = await srvPut(`vault/${r.path.split("/").slice(-2).join("/")}`, new Uint8Array(await dl.data.arrayBuffer()), true);
          const { error } = await db.from("ai_images").update({ path: `srv:${np}`, backup: r.path }).eq("id", r.id);
          if (error) throw new Error(error.message);
          moved++;
        } catch (e) {
          errors.push(`${r.path}: ${(e as Error).message}`);
        }
      }
      const { count } = await db.from("ai_images").select("id", { count: "exact", head: true }).eq("private", true).not("path", "like", "srv:%");
      return json({ ok: true, moved, left: count ?? 0, errors: errors.slice(0, 5) });
    }
    // Back to Supabase: the rows point to their Supabase backup again (or the server file is uploaded there).
    if (body.op === "vaultToSupabase") {
      const { data } = await db.from("ai_images").select("id, path, backup").eq("private", true).like("path", "srv:%").limit(20);
      let moved = 0;
      const errors: string[] = [];
      for (const r of data ?? []) {
        try {
          let path = r.backup as string | null;
          if (!path) {
            const bytes = await srvGet(srvRel(r.path), true);
            path = `vault/${srvRel(r.path).split("/").slice(-2).join("/")}`;
            const up = await db.storage.from("ai-private").upload(path, bytes, { contentType: "image/png", upsert: true });
            if (up.error) throw new Error(up.error.message);
          }
          const { error } = await db.from("ai_images").update({ path, backup: r.path }).eq("id", r.id);
          if (error) throw new Error(error.message);
          moved++;
        } catch (e) {
          errors.push(`${r.path}: ${(e as Error).message}`);
        }
      }
      const { count } = await db.from("ai_images").select("id", { count: "exact", head: true }).eq("private", true).like("path", "srv:%");
      return json({ ok: true, moved, left: count ?? 0, errors: errors.slice(0, 5) });
    }
    const { data: row } = await db.from("ai_images").select("id, path, private, backup").eq("id", String(body.id ?? "")).maybeSingle();
    if (!row) return json({ ok: false, error: "notfound" });
    if (body.op === "vaultUpdate") {
      const patch: Record<string, unknown> = {};
      if (typeof body.favorite === "boolean") patch.favorite = body.favorite;
      if (typeof body.album === "string") patch.album = body.album.slice(0, 60);
      if (Array.isArray(body.tags)) patch.tags = body.tags.map((x: unknown) => String(x).slice(0, 40)).slice(0, 20);
      await db.from("ai_images").update(patch).eq("id", row.id).eq("private", true);
      return json({ ok: true });
    }
    if (body.op === "vaultDelete") {
      if (!row.private) return json({ ok: false, error: "notprivate" });
      if (isSrv(row.path)) await srvDel(srvRel(row.path), true);
      else await db.storage.from("ai-private").remove([row.path]);
      // The other copy (backup) goes too.
      if (row.backup) { if (isSrv(row.backup)) await srvDel(srvRel(row.backup), true); else await db.storage.from("ai-private").remove([row.backup]); }
      await db.from("ai_images").delete().eq("id", row.id);
      return json({ ok: true });
    }
    if (body.op === "vaultAdd" || body.op === "vaultPublic") {
      const toPriv = body.op === "vaultAdd";
      if (row.private === toPriv) return json({ ok: true });
      // A backup copy only makes sense inside the vault: it is removed when the image changes side.
      if (row.backup) {
        if (isSrv(row.backup)) await srvDel(srvRel(row.backup), true); else await db.storage.from("ai-private").remove([row.backup]);
        await db.from("ai_images").update({ backup: null }).eq("id", row.id);
      }
      if (isSrv(row.path)) {
        // On the site server: copy to the other folder (public ↔ private), then remove the old copy.
        const rel = srvRel(row.path);
        const bytes = await srvGet(rel, !toPriv).catch(() => null);
        if (!bytes) return json({ ok: false, error: "server store: download" });
        const np = await srvPut(`${toPriv ? "vault" : "ai"}/${rel.split("/").slice(1).join("/")}`, bytes, toPriv);
        const url = toPriv ? "" : `${SITE}/files/${enc(np)}`;
        const { error } = await db.from("ai_images").update({ private: toPriv, path: `srv:${np}`, url }).eq("id", row.id);
        if (error) return json({ ok: false, error: error.message });
        await srvDel(rel, !toPriv);
        // A public copy with the same name may still sit in Storage (made before the server store): remove it too.
        if (toPriv) await db.storage.from("media").remove([`ai/${rel.split("/").slice(1).join("/")}`]).catch(() => null);
        return json({ ok: true, id: row.id, path: `srv:${np}`, url: toPriv ? await srvSign(np) : url, private: toPriv });
      }
      const from = toPriv ? "media" : "ai-private", to = toPriv ? "ai-private" : "media";
      const dl = await db.storage.from(from).download(row.path);
      if (dl.error || !dl.data) return json({ ok: false, error: `storage: ${dl.error?.message ?? "download"}` });
      const name = row.path.split("/").slice(-2).join("/");
      const path = `${toPriv ? "vault" : "ai"}/${name}`;
      const up = await db.storage.from(to).upload(path, new Uint8Array(await dl.data.arrayBuffer()), { contentType: dl.data.type || "image/png", upsert: true });
      if (up.error) return json({ ok: false, error: `storage: ${up.error.message}` });
      const url = toPriv ? "" : db.storage.from("media").getPublicUrl(path).data.publicUrl;
      const { error } = await db.from("ai_images").update({ private: toPriv, path, url }).eq("id", row.id);
      if (error) return json({ ok: false, error: error.message });
      await db.storage.from(from).remove([row.path]);
      return json({ ok: true, id: row.id, path, url: toPriv ? await sign(path) : url, private: toPriv });
    }
    return json({ ok: false, error: "op" }, 400);
  }

  if (body.op === "providers") {
    return json({
      ok: true,
      providers: Object.fromEntries(Object.entries(PROV).map(([k, p]) => [k, { name: p.name, site: p.site, kind: p.kind, secret: p.envs[0], prefixes: p.prefixes ?? [], ready: ready(k), nokey: !!p.nokey, keys: keyNames(k), image: (IMG_PROV as readonly string[]).includes(k) }])),
      imageKeyArliai: !!Deno.env.get("ARLIAI_API_KEY_IMAGE"),
    });
  }
  if (body.op === "modelInfo" || body.op === "costs" || body.op === "prices") {
    const c0 = await settings();
    SUBS = c0.subs;
    if (body.op === "prices") { const B = await priceBook(true); return json({ ok: true, nano: B.nano.size, openrouter: B.or.size, at: B.at }); }
    const days = Math.max(1, Math.min(365, Number(body.days) || 30));
    const from = new Date(Date.now() - days * 86_400_000).toISOString();
    if (body.op === "modelInfo") {
      const model = String(body.model ?? "").trim();
      if (!model) return json({ ok: false, error: "model" }, 400);
      const { p, model: id } = route(model);
      const [price, billing, rows] = await Promise.all([priceOf(model).catch(() => null), billingOf(model, SUBS), db.from("vision_calls").select("at,kind,ok,ms,tokens_in,tokens_out,cost_usd,est_usd,real_model,error").eq("model", model).gte("at", from).order("at", { ascending: false }).limit(2000)]);
      const L = rows.data ?? [];
      const ok = L.filter((x) => x.ok);
      const sum = (k: "tokens_in" | "tokens_out" | "cost_usd" | "est_usd") => L.reduce((a, x) => a + Number(x[k] ?? 0), 0);
      const P = PROV[p];
      return json({
        ok: true, model, provider: p, providerName: P?.name ?? p, site: P?.site, kind: P?.kind, id, billing, price, sub: SUBS.find((x) => x.p === p && x.on) ?? null,
        keys: keyNames(p), ready: ready(p),
        stats: { calls: L.length, ok: ok.length, tin: sum("tokens_in"), tout: sum("tokens_out"), real: sum("cost_usd"), est: sum("est_usd"), ms: ok.length ? Math.round(ok.reduce((a, x) => a + Number(x.ms ?? 0), 0) / ok.length) : null, last: L[0]?.at ?? null, realModels: [...new Set(L.map((x) => x.real_model).filter(Boolean))].slice(0, 5), kinds: [...new Set(L.map((x) => x.kind))], errors: L.filter((x) => !x.ok).slice(0, 5).map((x) => ({ at: x.at, error: x.error })) },
        days,
      });
    }
    const { data } = await db.from("vision_calls").select("model,provider,billing,ok,tokens_in,tokens_out,cost_usd,est_usd,kind").gte("at", from).limit(20000);
    const by: Record<string, { model: string; provider: string; billing: string; calls: number; ok: number; tin: number; tout: number; real: number; est: number }> = {};
    for (const x of data ?? []) {
      const m = String(x.model ?? "—");
      const b = (by[m] ??= { model: m, provider: String(x.provider ?? route(m).p), billing: String(x.billing ?? ""), calls: 0, ok: 0, tin: 0, tout: 0, real: 0, est: 0 });
      b.calls++; if (x.ok) b.ok++;
      b.tin += Number(x.tokens_in ?? 0); b.tout += Number(x.tokens_out ?? 0); b.real += Number(x.cost_usd ?? 0); b.est += Number(x.est_usd ?? 0);
      if (!b.billing && x.billing) b.billing = String(x.billing);
    }
    const models = Object.values(by).sort((a, b) => b.calls - a.calls);
    for (const m of models) if (!m.billing && m.model !== "—") m.billing = await billingOf(m.model, SUBS).catch(() => "free");
    const subsMonth = SUBS.filter((x) => x.on && (x.mode ?? "sub") === "sub").reduce((a, x) => a + Number(x.usd || 0), 0);
    return json({ ok: true, days, subs: SUBS, subsMonth, subsPeriod: (subsMonth / 30) * days, models, real: models.reduce((a, m) => a + m.real, 0), est: models.reduce((a, m) => a + m.est, 0), tin: models.reduce((a, m) => a + m.tin, 0), tout: models.reduce((a, m) => a + m.tout, 0) });
  }
  if (body.op === "balance") {
    // The credit left on a service, where its API tells it (OpenRouter, DeepSeek); the others are typed by hand.
    const p = String(body.provider ?? "");
    const key = keysOf(p)[0];
    if (!key) return json({ ok: false, error: "nokey" });
    try {
      if (p === "openrouter") {
        const r = await fetch("https://openrouter.ai/api/v1/credits", { headers: { Authorization: `Bearer ${key}` } });
        const j = await r.json().catch(() => null);
        if (!r.ok) return json({ ok: false, error: `http ${r.status}` });
        return json({ ok: true, usd: Math.round(((Number(j?.data?.total_credits) || 0) - (Number(j?.data?.total_usage) || 0)) * 100) / 100 });
      }
      if (p === "deepseek") {
        const r = await fetch("https://api.deepseek.com/user/balance", { headers: { Authorization: `Bearer ${key}` } });
        const j = await r.json().catch(() => null);
        if (!r.ok) return json({ ok: false, error: `http ${r.status}` });
        const b = (j?.balance_infos ?? []) as { currency: string; total_balance: string }[];
        const usd = b.find((x) => x.currency === "USD") ?? b[0];
        return json({ ok: true, usd: usd ? Number(usd.total_balance) : 0, currency: usd?.currency ?? "USD" });
      }
      return json({ ok: false, error: "manual" });
    } catch (e) {
      return json({ ok: false, error: String((e as Error).message ?? e).slice(0, 120) });
    }
  }
  if (body.op === "models") {
    const k = String(body.provider ?? "");
    const r = await listModels(k);
    // How each model is paid with the subscriptions of the house: free / sub (included) / paid (per use).
    const subs0 = (await settings().catch(() => null))?.subs ?? [];
    const bills = await Promise.all(r.models.map((m) => billingOf(`${k}:${m.id}`, subs0).catch(() => null)));
    return json({ ok: r.ok, error: r.error, models: r.models.map((m) => `${k}:${m.id}`), info: r.models.map((m, i) => ({ id: `${k}:${m.id}`, vision: m.vision, free: m.free, billing: m.free ? "free" : bills[i] })) });
  }
  const cfg = await settings();
  SUBS = cfg.subs;

  // Switches: on = AI total (off everywhere, admins too); adminSite / adminApp = AI in the two admin panels.
  const where = body.where === "app" ? "app" : "site";
  const blocked = !cfg.on ? "off" : where === "app" ? (cfg.adminApp === false ? "off_app" : "") : cfg.adminSite === false ? "off_admin" : "";
  if (blocked && ["ping", "image", "upscale", "chat"].includes(String(body.op ?? "chat"))) return json({ ok: false, error: blocked });

  const isOff = (m: string) => cfg.off.includes(route(m).p);
  const offOf = (m: string, fb = "nano") => cfg.off.includes(route(m, fb).p);
  if (body.op === "ping") {
    const model = String(body.model ?? "").trim();
    if (!model) return json({ ok: false, error: "model" }, 400);
    if (isOff(model)) return json({ ok: false, error: "provider_off" });
    const t0 = Date.now();
    try {
      const r = await chat(model, { messages: [{ role: "user", content: "Reply with one short friendly sentence in Italian about vintage fashion." }], temperature: 0.4, max_tokens: 400 }, Math.min(60, cfg.timeout || 45));
      await log({ who: `u:${me.id}`, user_id: me.id, kind: "ping", model, ok: true, ms: Date.now() - t0, tokens_in: r.tin, tokens_out: r.tout }, r.cost, r.real);
      const c = await costOf(model, r.tin, r.tout, r.cost, SUBS);
      return json({ ok: true, ms: Date.now() - t0, reply: r.text.slice(0, 300), real: r.real, key: r.key, tokensIn: r.tin, tokensOut: r.tout, cost: c.real, est: c.est, billing: c.billing });
    } catch (e) {
      const err = e instanceof Error ? e.message : "error";
      await log({ who: `u:${me.id}`, user_id: me.id, kind: "ping", model, ok: false, ms: Date.now() - t0, error: err.slice(0, 200) });
      return json({ ok: false, ms: Date.now() - t0, error: err });
    }
  }

  const save = async (bytes: Uint8Array, mime: string, row: Record<string, unknown>, priv = false) => {
    const ext = mime.includes("jpeg") ? "jpg" : mime.includes("webp") ? "webp" : mime.includes("gif") ? "gif" : "png";
    if ((await filesMode(priv)) === "server") {
      // Organised on the site server: ai|vault / service / model / month / file. If the server does not answer,
      // the image goes to Supabase below (nothing lost; the File manager can move it later).
      const m = String(row.model ?? "");
      const prov = slugPart(row.provider ?? m.split(":")[0], "other");
      const rel0 = `${priv ? "vault" : "ai"}/${prov}/${slugPart(m.split(":").slice(1).join("-") || m || row.kind, "image")}/${new Date().toISOString().slice(0, 7)}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const rel = await srvPut(rel0, bytes, priv).catch(() => "");
      if (rel) {
        const url = priv ? await srvSign(rel) : `${SITE}/files/${enc(rel)}`;
        const { data } = await db.from("ai_images").insert({ path: `srv:${rel}`, url: priv ? "" : url, private: priv, created_by: me.id, ...row }).select("id").maybeSingle();
        return { id: data?.id ?? null, url, path: `srv:${rel}`, private: priv };
      }
    }
    const bucket = priv ? "ai-private" : "media";
    const path = `${priv ? "vault" : "ai"}/${new Date().toISOString().slice(0, 7)}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const up = await db.storage.from(bucket).upload(path, bytes, { contentType: mime, upsert: false });
    if (up.error) throw new Error(`storage: ${up.error.message}`);
    const url = priv ? await sign(path) : db.storage.from("media").getPublicUrl(path).data.publicUrl;
    const { data } = await db.from("ai_images").insert({ path, url: priv ? "" : url, private: priv, created_by: me.id, ...row }).select("id").maybeSingle();
    return { id: data?.id ?? null, url, path, private: priv };
  };
  // A private save needs the owner of the vault and its password.
  const wantPriv = !!body.private;
  if (wantPriv && ["image", "upload", "saveImage", "upscale"].includes(String(body.op)) && !(await vaultOk())) return json({ ok: false, error: "vault" });
  const num = (v: unknown, lo: number, hi: number) => (v === undefined || v === null || v === "" || !Number.isFinite(Number(v)) ? undefined : Math.max(lo, Math.min(hi, Number(v))));

  if (body.op === "arliaiLists") return json({ ok: true, ...(await arliaiLists()) });

  if (body.op === "imgModels") {
    const k = String(body.provider ?? "");
    const ps = k === "all" ? [...IMG_PROV] : [k];
    const all = await Promise.all(ps.map((x) => imageModels(x)));
    return json({ ok: all.some((r) => r.ok), error: all.find((r) => !r.ok)?.error, models: all.flatMap((r) => r.models) });
  }

  if (body.op === "image") {
    const { data: cap } = await db.rpc("ai_allow", { p_kind: "image" });
    if (cap && cap !== "ok") return json({ ok: false, error: `cap_${cap}` });
    const prompt = String(body.prompt ?? "").trim().slice(0, 3000);
    if (!prompt) return json({ ok: false, error: "prompt" }, 400);
    const size = /^\d{3,4}x\d{3,4}$/.test(String(body.size)) ? String(body.size) : cfg.imageSize || "1024x1024";
    const imgPure = body.mode === "pure" || (body.mode !== "venus" && (!cfg.brain.on || cfg.brain.places.image === "pure"));
    const full = !body.raw && !imgPure && cfg.imageStyle?.trim() ? `${prompt}. Style: ${cfg.imageStyle.trim().slice(0, 500)}` : prompt;
    const init = typeof body.init === "string" && /^data:image\//.test(body.init) && body.init.length < 6_000_000 ? body.init : undefined;
    const mask = init && typeof body.mask === "string" && /^data:image\//.test(body.mask) && body.mask.length < 6_000_000 ? body.mask : undefined;
    const hs = num(body.hiresScale, 1, 2);
    const opts = { prompt: full, negative: String(body.negative ?? "").slice(0, 1500) || undefined, size, n: num(body.n, 1, 4), steps: num(body.steps, 1, 80), cfg: num(body.cfg, 0, 30), sampler: body.sampler ? String(body.sampler).slice(0, 60) : undefined, seed: num(body.seed, -1, 4294967295), init, strength: num(body.strength, 0, 1),
      mask, maskBlur: num(body.maskBlur, 0, 64), inpaintFill: num(body.inpaintFill, 0, 3), fullRes: body.fullRes !== false, clipSkip: num(body.clipSkip, 0, 12), flowShift: num(body.flowShift, 0, 20),
      hires: hs && hs > 1 ? { scale: hs, upscaler: body.hiresUpscaler ? String(body.hiresUpscaler).slice(0, 60) : undefined, steps: num(body.hiresSteps, 0, 60), denoise: num(body.hiresDenoise, 0, 1) } : undefined,
      faces: !!body.faces, tiling: !!body.tiling, variation: num(body.variation, 0, 1), subseed: num(body.subseed, -1, 4294967295), timeoutSec: 140 };
    const chain = (typeof body.model === "string" && body.model.trim() ? [body.model.trim()] : cfg.models.image ?? DEFAULTS.models.image!).filter((m) => !offOf(m, "pollinations"));
    if (!chain.length) return json({ ok: false, error: "provider_off" });
    const tried: string[] = [];
    for (const model of chain) {
      const t0 = Date.now();
      try {
        const imgs = await whileLive({ src: "hov-ai", kind: init ? "image+img" : "image", uid: me.id }, model, { chars: String(opts.prompt ?? "").length, wait: 140 }, () => makeImages(model, opts));
        const [w, h] = size.split("x").map(Number);
        const out = [];
        let real = 0, est: number | null = null, billing = "";
        for (const img of imgs) {
          const c = await imageCost(model, img.cost ?? null, SUBS);
          real += c.real ?? 0; if (c.est != null) est = (est ?? 0) + c.est; billing = c.billing;
          out.push({ seed: img.seed ?? null, ...await save(img.bytes, img.mime, { kind: init ? "edit" : "gen", source: String(body.source ?? "studio").slice(0, 20), cost_usd: c.real, est_usd: c.est, prompt, model, provider: model.split(":")[0], params: { negative: opts.negative, size, steps: opts.steps, cfg: opts.cfg, sampler: opts.sampler, seed: img.seed ?? opts.seed, strength: init ? opts.strength : undefined, img2img: !!init, inpaint: !!mask, clipSkip: opts.clipSkip, flowShift: opts.flowShift, hires: opts.hires, faces: opts.faces || undefined, tiling: opts.tiling || undefined, style: !body.raw && !imgPure && !!cfg.imageStyle }, width: w, height: h, nsfw: !!body.nsfw, album: String(body.album ?? "").slice(0, 60) }, wantPriv) });
        }
        await log({ who: `u:${me.id}`, user_id: me.id, kind: init ? "image+img" : "image", model, ok: true, ms: Date.now() - t0, cost_usd: real, est_usd: est, billing });
        return json({ ok: true, url: out[0]!.url, path: out[0]!.path, images: out, model, real: imgs[0]!.real, ms: Date.now() - t0, cost: real, est, billing, tried });
      } catch (e) {
        const err = e instanceof Error ? e.message.slice(0, 200) : "error";
        tried.push(`${model}: ${err}`);
        await log({ who: `u:${me.id}`, user_id: me.id, kind: "image", model, ok: false, ms: Date.now() - t0, error: err });
      }
    }
    return json({ ok: false, error: "ai", tried });
  }

  if (body.op === "upload") {
    const data = String(body.data ?? "");
    if (!/^data:image\/(jpeg|png|webp|gif);base64,/.test(data) || data.length > 14_000_000) return json({ ok: false, error: "image" }, 400);
    const b = atob(data.split(",")[1]!);
    const bytes = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) bytes[i] = b.charCodeAt(i);
    const saved = await save(bytes, data.slice(5, data.indexOf(";")), { kind: "upload", source: String(body.source ?? "studio").slice(0, 20), prompt: String(body.name ?? "").slice(0, 300), model: "", provider: "upload", params: {}, album: String(body.album ?? "").slice(0, 60), nsfw: !!body.nsfw }, wantPriv);
    return json({ ok: true, ...saved, images: [saved] });
  }

  if (body.op === "gallery") {
    let q = db.from("ai_images").select("id, url, path, prompt, model, provider, params, width, height, favorite, nsfw, album, kind, source, tags, cost_usd, est_usd, created_at").eq("private", false).order("created_at", { ascending: false }).limit(Math.min(500, Number(body.limit) || 200));
    if (body.fav) q = q.eq("favorite", true);
    if (body.album) q = q.eq("album", String(body.album));
    if (body.kind) q = q.eq("kind", String(body.kind));
    if (body.source) q = q.eq("source", String(body.source));
    if (body.q) q = q.ilike("prompt", `%${String(body.q).replace(/[%_]/g, "").slice(0, 80)}%`);
    const { data } = await q;
    const rows = (data ?? []).map((r) => ({ ...r, at: r.created_at }));
    if (!body.fav && !body.album && !body.q && (!body.kind || body.kind === "gen") && !body.source) {
      const known = new Set(rows.map((r) => r.path));
      // Never list as «loose files» the copies of images that have a row (above all the private ones: their public
      // leftovers must not come back in the library).
      const { data: all } = await db.from("ai_images").select("path").limit(20000);
      const names = new Set((all ?? []).map((r) => String(r.path ?? "").split("/").pop()).filter(Boolean));
      const { data: months } = await db.storage.from("media").list("ai", { limit: 12, sortBy: { column: "name", order: "desc" } });
      for (const m of months ?? []) {
        const { data: files } = await db.storage.from("media").list(`ai/${m.name}`, { limit: 200, sortBy: { column: "created_at", order: "desc" } });
        for (const f of files ?? []) {
          const path = `ai/${m.name}/${f.name}`;
          if (!known.has(path) && !names.has(f.name)) rows.push({ id: null, path, url: db.storage.from("media").getPublicUrl(path).data.publicUrl, prompt: "", model: "", provider: "", params: {}, width: null, height: null, favorite: false, nsfw: false, album: "", kind: "gen", source: "", tags: [], cost_usd: null, est_usd: null, created_at: String(f.created_at ?? ""), at: String(f.created_at ?? "") } as never);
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
    if (Array.isArray(body.tags)) patch.tags = body.tags.map((x: unknown) => String(x).slice(0, 40)).slice(0, 20);
    const { error } = await db.from("ai_images").update(patch).eq("id", String(body.id)).eq("private", false);
    return json({ ok: !error, error: error?.message });
  }

  if (body.op === "imgDelete") {
    const path = String(body.path ?? "");
    let p = path;
    if (body.id) {
      const { data } = await db.from("ai_images").select("path, private").eq("id", String(body.id)).maybeSingle();
      if (data?.private) return json({ ok: false, error: "forbidden" }, 403);
      p = data?.path ?? path;
      await db.from("ai_images").delete().eq("id", String(body.id));
    }
    if (isSrv(p)) await srvDel(srvRel(p), false);
    else if (p.startsWith("ai/")) await db.storage.from("media").remove([p]);
    return json({ ok: true });
  }

  if (body.op === "upscale" && cfg.off.includes("arliai")) return json({ ok: false, error: "provider_off" });
  if (body.op === "upscale" || body.op === "saveImage") {
    const t0 = Date.now();
    try {
      let src = String(body.data ?? "");
      let parent: Record<string, unknown> | null = null;
      if (body.id) {
        const { data } = await db.from("ai_images").select("*").eq("id", String(body.id)).maybeSingle();
        parent = data;
        if (data?.private) {
          if (!wantPriv) return json({ ok: false, error: "vault" });
          if (!src) src = await sign(String(data.path));
        } else if (!src && data?.url) src = String(data.url);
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
      const saved = await save(bytes, mime, { kind: "edit", source: String(body.source ?? "studio").slice(0, 20), prompt: String(body.prompt ?? parent?.prompt ?? "").slice(0, 3000), model: body.op === "upscale" ? "arliai:upscale" : String(body.model ?? "studio:edit"), provider: body.op === "upscale" ? "arliai" : "studio", params: { ...(parent?.params as object ?? {}), parent: parent?.id ?? body.parent ?? null, [body.op]: body.op === "upscale" ? Number(body.factor) || 2 : String(body.effects ?? "") }, album: String(parent?.album ?? body.album ?? ""), nsfw: !!(parent?.nsfw ?? body.nsfw) }, wantPriv);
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
  const PLACES = ["chat", "text", "image", "vision", "quick", "uncensored"];
  // Ceilings of the spending (F14) and the emergency switch (F5): lib/ai-caps.ts, function ai_allow of the database.
  const logKind = body.live === true ? "live" : task, cap = await db.rpc("ai_allow", { p_kind: logKind });
  if (cap.data && cap.data !== "ok") return json({ ok: false, error: `cap_${cap.data}` });
  const place = PLACES.includes(String(body.place)) ? String(body.place) : task === "uncensored" ? "uncensored" : task === "agent" ? "chat" : "text";
  const chosen = body.mode === "venus" || body.mode === "pure" ? (cfg.brain.toggle || place === "chat" ? body.mode : null) : null;
  const mode = !cfg.brain.on ? "pure" : chosen ?? cfg.brain.places[place] ?? "venus";
  const plain = !!body.plain || task === "uncensored" || mode === "pure";
  const lang = ["it", "en", "pl"].includes(String(body.lang)) ? String(body.lang) : "en";
  const history = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m: InMsg) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-24)
    .map((m: InMsg) => ({ role: m.role, content: m.content.slice(0, 16000), images: Array.isArray(m.images) ? m.images : undefined }));
  if (!history.length) return json({ ok: false, error: "empty" }, 400);
  const hasImg = history.some((m: InMsg, i: number) => i === history.length - 1 && m.images?.length);
  const chain = (typeof body.model === "string" && body.model.trim() ? [body.model.trim()] : hasImg ? cfg.models.vision ?? DEFAULTS.models.vision! : cfg.models[task] ?? DEFAULTS.models[task]!).filter((m) => !isOff(m) && !(Array.isArray(body.skip) && body.skip.includes(m)));
  if (!chain.length) return json({ ok: false, error: "provider_off" });
  const extra = typeof body.system === "string" && body.system.trim() ? `\n\nInstructions for this chat:\n${body.system.trim().slice(0, 4000)}` : "";
  const L = LANG[lang] ?? "English";
  const pure = task === "translate" ? `You are a precise translator. Keep meaning, tone and formatting; reply with the translation only.` : task === "summary" ? `You summarise texts: short, clear, key facts first, in ${L}.` : `You are a helpful, honest, general-purpose AI assistant. Answer in ${L} unless asked otherwise, clearly and completely (markdown is fine).`;
  const sys = mode === "pure"
    ? (task === "uncensored" ? `You are a free, direct assistant (adult team, private tool). Answer in ${L}, clearly and completely.` : pure) + extra
    : task === "uncensored" ? `You are a free, direct assistant for the team of House of Venus (an adult team, private tool). Answer in ${L}, clearly and completely.${cfg.brain?.knowledge?.trim() ? `\nAbout House of Venus:\n${cfg.brain.knowledge.trim().slice(0, 6000)}` : ""}${extra}` : system(plain && task === "agent" ? "write" : task, lang, cfg, me) + extra;
  const msgs: unknown[] = [{ role: "system", content: sys }, ...toMessages(history)];
  const steps: { tool: string; args: unknown; ok: boolean }[] = [];
  const t0 = Date.now();
  let tin = 0, tout = 0, paid: number | null = null;
  const tried: string[] = [];
  const opts = { temperature: Math.max(0, Math.min(1.8, Number(body.temperature ?? cfg.temperature) || 0.5)), max_tokens: Math.max(256, Math.min(16000, Number(body.maxTokens ?? cfg.maxTokens) || 1800)) };

  for (const model of chain) {
    const m0 = Date.now();
    try {
      let convo = [...msgs];
      for (let round = 0; round < 6; round++) {
        const r = await chat(model, { messages: convo, ...opts }, cfg.timeout || 45, "nano", { src: "hov-ai", kind: logKind, uid: me.id });
        tin += r.tin ?? 0;
        tout += r.tout ?? 0;
        if (r.cost != null) paid = (paid ?? 0) + r.cost;
        const call = task === "agent" && !plain ? r.text.match(/```tool\s*([\s\S]*?)```/) : null;
        if (!call || round === 5) {
          await log({ who: `u:${me.id}`, user_id: me.id, kind: hasImg ? `${logKind}+img` : logKind, model, ok: true, ms: Date.now() - m0, tokens_in: tin || null, tokens_out: tout || null }, paid, r.real);
          const c = await costOf(model, tin || null, tout || null, paid, SUBS);
          return json({ ok: true, reply: r.text.replace(/```tool[\s\S]*?```/g, "").trim(), model, real: r.real, steps, ms: Date.now() - t0, tokensIn: tin, tokensOut: tout, cost: c.real, est: c.est, billing: c.billing, mode, tried });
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
      await log({ who: `u:${me.id}`, user_id: me.id, kind: logKind, model, ok: false, ms: Date.now() - m0, error: err });
    }
  }
  return json({ ok: false, error: "ai", tried });
});
