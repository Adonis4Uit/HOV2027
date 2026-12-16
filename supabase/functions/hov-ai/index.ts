// House of Venus — the text AI of the dashboard (Supabase Edge Function `hov-ai`, verify_jwt off: it checks the
// caller itself and answers only staff accounts for now).
// POST { task: "agent" | "write" | "translate" | "summary", messages: [{ role, content }], lang, model? }
//   → { ok, reply, model, steps: [{ tool, args, ok }], ms, tokensIn, tokensOut }
// POST { op: "providers" } → which keys are set and which providers work without a key.
// POST { op: "models", provider } → the catalogue of one provider.
// Models are written "provider:model" (nano:, arliai:, ovh:, kilo:, groq:, gemini:, openrouter:, mistral:).
// Settings: site_settings key `ai` (Admin › AI › Assistant). Calls are logged in `vision_calls` (kind = task).
// The agent can READ the shop (stats, orders, pieces, members, readings, HOV APP, AI usage): it never writes.

import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

/** Every provider is OpenAI-compatible. `env` = name of the secret (empty = works without a key). */
const PROV: Record<string, { url: string; env: string; list?: string }> = {
  nano: { url: "https://nano-gpt.com/api/v1", env: "NANOGPT_API_KEY" },
  arliai: { url: "https://api.arliai.com/v1", env: "ARLIAI_API_KEY_TEXT" },
  ovh: { url: "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1", env: "" },
  kilo: { url: "https://api.kilo.ai/api/gateway", env: "" },
  groq: { url: "https://api.groq.com/openai/v1", env: "GROQ_API_KEY" },
  gemini: { url: "https://generativelanguage.googleapis.com/v1beta/openai", env: "GEMINI_API_KEY" },
  openrouter: { url: "https://openrouter.ai/api/v1", env: "OPENROUTER_API_KEY" },
  mistral: { url: "https://api.mistral.ai/v1", env: "MISTRAL_API_KEY" },
};
const keyOf = (p: string) => (PROV[p]?.env ? Deno.env.get(PROV[p]!.env) ?? "" : "");
function route(m: string) {
  const i = m.indexOf(":");
  const p = i > 0 && PROV[m.slice(0, i)] ? m.slice(0, i) : "nano";
  return { p, model: p === "nano" && !m.startsWith("nano:") ? m : m.slice(i + 1), ...PROV[p]!, key: keyOf(p) };
}

// Keep in step with apps/web/src/lib/ai-settings.ts (AI_DEFAULT).
const DEFAULTS = {
  on: true,
  models: {
    agent: ["ovh:DeepSeek-V4.1-Flash-1017", "nano:deepseek/deepseek-v4.1-flash", "arliai:Qwen3.8-27B", "ovh:Meta-Llama-3_3-70B-Instruct"],
    write: ["ovh:DeepSeek-V4.1-Flash-1017", "arliai:Qwen3.8-27B", "nano:google/gemma-4-31b-it"],
    translate: ["ovh:Meta-Llama-3_3-70B-Instruct", "ovh:DeepSeek-V4.1-Flash-1017", "arliai:Qwen3.8-27B"],
    summary: ["ovh:DeepSeek-V4.1-Flash-1017", "ovh:Meta-Llama-3_3-70B-Instruct", "arliai:Qwen3.8-27B"],
  } as Record<string, string[]>,
  persona: "",
  temperature: 0.5,
  maxTokens: 1800,
  timeout: 45,
  tools: { stats: true, orders: true, products: true, members: true, readings: true, app: true, ai: true } as Record<string, boolean>,
};
type Cfg = typeof DEFAULTS;

async function settings(): Promise<Cfg> {
  const { data } = await db.from("site_settings").select("value").eq("key", "ai").maybeSingle();
  const v = (data?.value ?? {}) as Partial<Cfg>;
  return {
    ...DEFAULTS,
    ...v,
    models: { ...DEFAULTS.models, ...(v.models ?? {}) },
    tools: { ...DEFAULTS.tools, ...(v.tools ?? {}) },
  };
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
  const house = "House of Venus (houseofvenus.pl) is a vintage clothing boutique in Poland joined with astrology: every piece is matched to a Venus sign; there is a community and an app, the HOV APP. Prices are in PLN (EUR shown too).";
  const persona = cfg.persona.trim() ? `\nHouse style: ${cfg.persona.trim().slice(0, 1500)}` : "";
  if (task === "translate") return `You translate texts for ${house} Keep meaning, tone and formatting; never add comments. Reply with the translation only.${persona}`;
  if (task === "summary") return `You summarise texts for the team of ${house} Short, clear, in ${L}.${persona}`;
  if (task === "write") return `You are the copywriter of ${house} Elegant, warm, precise; no clichés, no invented facts (measurements, brands, years) beyond what is given. Answer in ${L} unless asked otherwise.${persona}`;
  const tools = Object.entries(TOOLS).filter(([k]) => cfg.tools[k] !== false);
  return `You are Venus Assistant, the internal assistant of the team of ${house} You are talking with ${who.name || "a team member"} (role: ${who.role}). Answer in ${L}, clearly, with short paragraphs or lists.
You can READ live data with tools. To use one, reply with ONLY a block like:
\`\`\`tool
{"name":"stats","args":{"days":30}}
\`\`\`
Then you receive the result and continue. Use at most 4 tools per question. Never invent numbers: if you need data, use a tool. You cannot change anything in the shop: when asked to change something, explain where in the dashboard it is done (Admin › Pieces, Orders, Users, HOV APP, AI, Settings…) or write a draft.
Tools:
${tools.map(([, t]) => `- ${t.help}`).join("\n")}${persona}`;
}

function clean(text: string) {
  return text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
}

async function complete(model: string, messages: { role: string; content: string }[], cfg: Cfg) {
  const P = route(model);
  if (PROV[P.p]!.env && !P.key) throw new Error("nokey");
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), Math.max(10, Math.min(90, Number(cfg.timeout) || 45)) * 1000);
  try {
    const r = await fetch(`${P.url}/chat/completions`, {
      method: "POST",
      signal: ctl.signal,
      headers: { "Content-Type": "application/json", ...(P.key ? { Authorization: `Bearer ${P.key}` } : {}) },
      body: JSON.stringify({ model: P.model, messages, temperature: cfg.temperature, max_tokens: Math.max(256, Math.min(8000, Number(cfg.maxTokens) || 1800)) }),
    });
    const out = await r.json().catch(() => null);
    const text = out?.choices?.[0]?.message?.content;
    if (!r.ok || typeof text !== "string" || !clean(text)) throw new Error(r.ok ? "empty" : String(out?.error?.message ?? out?.error ?? `http ${r.status}`).slice(0, 200));
    return { text: clean(text), tin: Number(out?.usage?.prompt_tokens) || null, tout: Number(out?.usage?.completion_tokens) || null, real: String(out?.model ?? P.model) };
  } finally {
    clearTimeout(timer);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  let body: { op?: string; provider?: string; task?: string; messages?: { role: string; content: string }[]; lang?: string; model?: string };
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: "body" }, 400);
  }
  const me = await staff(req);
  if (!me) return json({ ok: false, error: "forbidden" }, 403);

  if (body.op === "providers") {
    return json({ ok: true, providers: Object.fromEntries(Object.entries(PROV).map(([k, p]) => [k, { url: p.url, secret: p.env, ready: !p.env || !!keyOf(k), nokey: !p.env }])) });
  }
  if (body.op === "models") {
    const k = String(body.provider ?? "");
    const P = PROV[k];
    if (!P) return json({ ok: false, error: "provider" }, 400);
    try {
      const key = keyOf(k);
      const r = await fetch(`${P.url}/models`, { headers: key ? { Authorization: `Bearer ${key}` } : {} });
      const j = await r.json();
      const ids = ((Array.isArray(j) ? j : j?.data ?? []) as { id?: string }[]).map((m) => String(m.id ?? "")).filter(Boolean).sort();
      return json({ ok: r.ok, models: ids.map((m) => `${k}:${m}`) });
    } catch (e) {
      return json({ ok: false, error: e instanceof Error ? e.message : "fetch" });
    }
  }

  const cfg = await settings();
  if (!cfg.on) return json({ ok: false, error: "off" });
  const task = ["agent", "write", "translate", "summary"].includes(String(body.task)) ? String(body.task) : "agent";
  const lang = ["it", "en", "pl"].includes(String(body.lang)) ? String(body.lang) : "en";
  const history = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-24)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 12000) }));
  if (!history.length) return json({ ok: false, error: "empty" }, 400);
  const chain = typeof body.model === "string" && body.model.trim() ? [body.model.trim()] : cfg.models[task] ?? DEFAULTS.models[task]!;
  const msgs = [{ role: "system", content: system(task, lang, cfg, me) }, ...history];
  const steps: { tool: string; args: unknown; ok: boolean }[] = [];
  const t0 = Date.now();
  let tin = 0, tout = 0;
  const tried: string[] = [];

  for (const model of chain) {
    const m0 = Date.now();
    try {
      let convo = [...msgs];
      for (let round = 0; round < 6; round++) {
        const r = await complete(model, convo, cfg);
        tin += r.tin ?? 0;
        tout += r.tout ?? 0;
        const call = task === "agent" ? r.text.match(/```tool\s*([\s\S]*?)```/) : null;
        if (!call || round === 5) {
          await db.from("vision_calls").insert({ who: `u:${me.id}`, user_id: me.id, kind: task, model, ok: true, ms: Date.now() - m0, tokens_in: tin || null, tokens_out: tout || null });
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
      await db.from("vision_calls").insert({ who: `u:${me.id}`, user_id: me.id, kind: task, model, ok: false, ms: Date.now() - m0, error: err });
    }
  }
  return json({ ok: false, error: "ai", tried });
});
