// House of Venus — deep readings of the HOV APP (Supabase Edge Function `hov-deep`, verify_jwt off: it checks the
// member's token itself).
// POST { kind: "matrix"|"compat"|"tarot"|"solar"|"scan", subject?: string, lang: "pl"|"en"|"it", data: {...} }
//   → { ok, id, title, body, credits }  or  { ok: false, error: "auth"|"join"|"off"|"limit"|"premium"|"credits"|"closed"|"ai", cost?, credits? }
// The Venus Point are taken on the server by `app_unlock("deep.<kind>", <unique key>)` (Admin › HOV APP › Access ›
// Deep readings; testers and admins free). If every AI model fails, they are given back (ledger reason "refund").
// The reading is saved in `app_deep_readings` (the member reads and deletes her own). Calls are logged in
// `vision_calls` (kind "deep:<kind>"), like the other AI calls of the house. Text models: site_settings `ai`.models.write.

import { createClient } from "jsr:@supabase/supabase-js@2";
import { venusGuide, venusIn } from "../_shared/guide.ts";
import { loadKeys, billingOf, chat, costOf, route, type Sub } from "./providers.ts";
import { fixModel, modelChain, normalizePolicy, styleRules } from "../../../apps/web/src/lib/gen-policy.ts";
import { cleanReport, langCheck, type GenLang } from "../../../apps/web/src/lib/gen-text.ts";

const URL = Deno.env.get("SUPABASE_URL")!;
const db = createClient(URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const KINDS = ["matrix", "compat", "tarot", "solar", "scan"] as const;
type Kind = (typeof KINDS)[number];
const WRITE = ["gemini:gemini-flash-latest", "ovh:DeepSeek-V4.1-Flash-1017", "pollinations:mistralai/mistral-large-4", "arliai:Qwen3.8-27B", "nano:google/gemma-4-31b-it"];
const PER_DAY = 6;
const LANG: Record<string, string> = { pl: "Polish", en: "English", it: "Italian" };
const WHAT: Record<Kind, string> = {
  matrix: "the Destiny Matrix of this person (the numbers and chapters given): character, gifts, love, money, purpose, karmic lessons, and how all this shows in her style and wardrobe",
  compat: "the compatibility of these two people (signs, Venus, Mars, Moon and the scores given): attraction, communication, values, conflicts and how to live them well, and how each one can dress for the other",
  tarot: "this tarot spread (the cards and positions given, with the question if there is one): card by card, then the story they tell together and concrete advice for the coming weeks",
  solar: "this solar return (the year from the birthday given, with the placements given): the themes of the year, month by month where possible, love, work, health of the spirit, and the style of the year",
  scan: "this colour and style scan (season, palette, contrast, body line, Venus sign given): the person's palette explained, what to wear and avoid, fabrics, metals, make-up, hair, and a capsule wardrobe of 12 pieces",
};

async function aiCfg(): Promise<{ on?: boolean; models?: Record<string, string[]>; off?: string[]; subs?: Sub[]; brain?: { on?: boolean; knowledge?: string } }> {
  const { data } = await db.from("site_settings").select("value").eq("key", "ai").maybeSingle();
  return (data?.value ?? {}) as never;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  await loadKeys(); // keys pasted in the admin (Vault), once a minute
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return json({ ok: false, error: "auth" }, 401);
  const user = createClient(URL, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: u } = await user.auth.getUser();
  const uid = u?.user?.id;
  if (!uid) return json({ ok: false, error: "auth" }, 401);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ ok: false, error: "json" }, 400); }
  const kind = (KINDS as readonly string[]).includes(String(body.kind)) ? (String(body.kind) as Kind) : null;
  if (!kind) return json({ ok: false, error: "kind" }, 400);
  const lang = ["pl", "en", "it"].includes(String(body.lang)) ? String(body.lang) : "en";
  const subject = String(body.subject ?? "").slice(0, 120);
  const data = JSON.stringify(body.data ?? {}).slice(0, 6000);

  const cfg = await aiCfg();
  if (cfg.on === false) return json({ ok: false, error: "off" });
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await db.from("app_deep_readings").select("id", { count: "exact", head: true }).eq("user_id", uid).gte("created_at", since);
  // The staff have no daily limit (Admin › AI › «Staff without limits», on by default).
  const { data: roleRow } = await db.from("profiles").select("role").eq("id", uid).maybeSingle();
  const unlimited = !!roleRow && (roleRow as { role?: string }).role !== "customer" && (cfg as { staffUnlimited?: boolean }).staffUnlimited !== false;
  if ((count ?? 0) >= PER_DAY && !unlimited) return json({ ok: false, error: "limit" });

  // Pay first (on the server, with the member's own token: app_unlock reads auth.uid()).
  const key = crypto.randomUUID();
  const { data: pay, error: payErr } = await user.rpc("app_unlock", { p_kind: `deep.${kind}`, p_key: key });
  if (payErr) return json({ ok: false, error: payErr.message.includes("join") ? "join" : "pay" });
  const p = (pay ?? {}) as { ok?: boolean; need?: string; cost?: number; credits?: number; premium?: boolean; free?: boolean; test?: boolean; admin?: boolean };
  if (!p.ok) return json({ ok: false, error: p.need === "premium" ? "premium" : p.need === "closed" ? "closed" : "credits", cost: p.cost, credits: p.credits });
  const charged = typeof p.cost === "number" && p.cost > 0 ? p.cost : 0;

  const { data: prof } = await db.from("app_profiles").select("display_name, birth_date, sun_sign, moon_sign, venus_sign").eq("id", uid).maybeSingle();
  const know = cfg.brain?.on !== false && cfg.brain?.knowledge?.trim() ? `\nAbout the house:\n${cfg.brain.knowledge.trim().slice(0, 2000)}` : "";
  const vs = venusIn({ venus_sign: prof?.venus_sign }) ?? venusIn(data);
  const guide = vs ? await venusGuide(vs) : "";
  const system = `You are the senior astrologer and stylist of House of Venus (houseofvenus.pl), a boutique of one-of-a-kind vintage and couture pieces guided by the natal Venus. You write deep, personal, warm and precise readings for the members of the HOV APP. Write in ${LANG[lang]}, addressing the person as "you". Use only the data given (never invent dates, numbers or placements); where the data is thin, say what it suggests, not more. Structure: a short opening paragraph, then 5–8 sections, each starting with a line "## Title", 2–4 paragraphs each, and a final section with 3–5 concrete suggestions. 900–1400 words. No medical, legal or financial advice; no predictions of death, illness or disasters. Plain text with the "## " headings only (no other markdown, no emojis).${know}${guide}`;
  const prompt = `Write the deep reading of ${WHAT[kind]}.\n${subject ? `Subject: ${subject}\n` : ""}Member: ${JSON.stringify({ name: prof?.display_name ?? null, born: prof?.birth_date ?? null, sun: prof?.sun_sign ?? null, moon: prof?.moon_sign ?? null, venus: prof?.venus_sign ?? null })}\nData of the reading: ${data}`;

  const off = Array.isArray(cfg.off) ? cfg.off.map(String) : [];
  const subs = Array.isArray(cfg.subs) ? cfg.subs : [];
  // The house writing rules (Admin › AI › Generators › AI rules): models, style, language, cleaning.
  const { data: gs } = await db.from("site_settings").select("value").eq("key", "ai_gen").maybeSingle();
  const pol = normalizePolicy((gs?.value as { policy?: unknown } | null)?.policy ?? {});
  const house = Array.isArray(cfg.models?.write) ? cfg.models!.write : [];
  const all = [...new Set([...pol.models, ...house, ...WRITE])];
  const bill = new Map(await Promise.all(all.map(async (m) => [m, await billingOf(m, subs).catch(() => "paid")] as const)));
  const chain = modelChain(pol, { product: [], house, fallback: WRITE }, (m) => bill.get(m) !== "paid", off, (m) => (bill.get(m) === "free" ? 0 : bill.get(m) === "sub" ? 1 : 2));
  const sys2 = system + "\n" + styleRules(pol, LANG[lang] ?? "Polish");
  // The member waits for the answer: stay well inside the server time limit, so the refund below always runs.
  const deadline = Date.now() + 115_000;
  const job = `deep:${kind}`;
  const ev = (level: string, step: string, x: { model?: string; ms?: number; msg?: string } = {}) => db.from("gen_events").insert({ job, level, step, model: x.model ?? null, ms: x.ms ?? null, msg: x.msg?.slice(0, 600) ?? null, detail: { user: uid } }).then(() => {}, () => {});
  const errors: string[] = [];
  for (const model of chain.map(fixModel)) {
    const t0 = Date.now();
    if (deadline - t0 < 25_000) { errors.push(`${model}: no time left`); break; }
    const mo = pol.opts?.[model] ?? {};
    try {
      const r = await chat(model, { messages: [{ role: "system", content: sys2 }, { role: "user", content: prompt }], temperature: mo.temperature ?? 0.75, max_tokens: mo.maxTokens ?? 3200, ...(mo.reasoning ? { reasoning_effort: mo.reasoning } : {}) }, Math.min(mo.timeout ?? 80, 80), "nano", deadline, { src: "hov-deep", kind: job, uid });
      const text = pol.clean ? cleanReport(r.text) : r.text.replace(/\r/g, "").replace(/^```[a-z]*\n?|```$/g, "").trim();
      if (text.length < 400) throw new Error("short");
      // A text in another language (or titles in one, text in another) goes to the next model; the last one is kept.
      if (pol.langCheck && model !== chain[chain.length - 1] && !langCheck(text, lang as GenLang).ok) throw new Error("language");
      const c = await costOf(model, r.tin, r.tout, r.cost, subs).catch(() => null);
      await db.from("vision_calls").insert({ who: `u:${uid}`, user_id: uid, kind: `deep:${kind}`, model, ok: true, ms: Date.now() - t0, tokens_in: r.tin, tokens_out: r.tout, provider: route(model).p, real_model: r.real, billing: c?.billing ?? null, cost_usd: c?.real ?? null, est_usd: c?.est ?? null }).then(() => {}, () => {});
      const first = text.split("\n").find((l) => l.trim() && !l.startsWith("## ")) ?? "";
      const title = subject || first.slice(0, 90);
      const { data: row } = await db.from("app_deep_readings").insert({ user_id: uid, kind, subject, lang, title, body: text, model: r.real || model, cost: charged }).select("id").single();
      return json({ ok: true, id: row?.id ?? null, title, body: text, credits: p.credits ?? null, cost: charged });
    } catch (e) {
      const msg = (e instanceof Error ? e.message : "error").slice(0, 200);
      errors.push(`${model}: ${msg}`);
      await db.from("vision_calls").insert({ who: `u:${uid}`, user_id: uid, kind: `deep:${kind}`, model, ok: false, ms: Date.now() - t0, error: msg, provider: route(model).p }).then(() => {}, () => {});
      await ev("error", "failed", { model, ms: Date.now() - t0, msg });
    }
  }
  // Every model failed: the Venus Point go back, the member and the admins are told (Admin › AI reports › Problems).
  if (charged > 0) await db.rpc("app_deep_refund", { p_user: uid, p_n: charged, p_ref: `refund:deep.${kind}:${key}` });
  await ev("error", "gave-up", { msg: `every model failed${charged > 0 ? `; ${charged} Venus Point given back` : ""}: ${errors.join(" · ").slice(0, 400)}` });
  if (charged > 0) await db.from("notifications").insert({ user_id: uid, kind: "deep_refunded", href: "/hovapp", icon: "bell",
    title: { pl: "Zwróciliśmy Twoje Venus Point", en: "Your Venus Point are back", it: "Ti abbiamo restituito i Venus Point" },
    body: { pl: `Odczyt się nie udał, więc ${charged} Venus Point wróciło na Twoje konto. Spróbuj ponownie za chwilę.`, en: `The reading did not work, so ${charged} Venus Point are back in your account. Try again in a moment.`, it: `La lettura non è riuscita: ${charged} Venus Point sono tornati nel tuo account. Riprova tra poco.` } }).then(() => {}, () => {});
  const { data: admins } = await db.rpc("gen_admin_targets");
  for (const a of (admins ?? []) as { user_id: string }[]) await db.from("notifications").insert({ user_id: a.user_id, kind: "gen_admin_deep", href: "/admin/reports?g=problems", icon: "shield",
    title: { pl: "Głęboki odczyt nie powiódł się", en: "A deep reading failed", it: "Una lettura profonda non è riuscita" },
    body: { pl: `${kind}: wszystkie modele zawiodły`, en: `${kind}: every model failed`, it: `${kind}: tutti i modelli hanno fallito` } }).then(() => {}, () => {});
  return json({ ok: false, error: "ai", refunded: charged });
});
