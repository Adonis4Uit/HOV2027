// House of Venus — AI generators (Supabase Edge Function `hov-gen`, verify_jwt off: it checks the token itself).
// Products (reports): site_settings `ai_gen`.products (Admin › AI › Generators). Orders: table `gen_orders`, made by
// RPC `gen_order` (it takes the Venus Point, or leaves the order pending until the house marks the transfer paid).
//   POST { op: "generate", id }   the member (or the house) asks to write a paid order → { ok, status: "generating" }
//        (the text is written in the background; the page reads the order again until it is "ready" or "failed")
//   POST { op: "test", product, input, lang, voice, model? }   staff only: writes a preview, saves nothing
// The text model chain: the product's own `models`, else site_settings `ai`.models.write, else WRITE below.
// Every call is logged in `vision_calls` (kind "gen:<product>"). When the text is ready an e-mail goes to the buyer
// (Resend key from Vault, like hov-mail) unless the product has `email: false`.

import { createClient } from "jsr:@supabase/supabase-js@2";
import { billingOf, chat, costOf, route, type Sub } from "./providers.ts";
import { allowedInput, modelChain, normalizePolicy, productPolicy, styleRules, type GenPolicy } from "../../../apps/web/src/lib/gen-policy.ts";
import { cleanReport, langCheck, type GenLang } from "../../../apps/web/src/lib/gen-text.ts";
// The default products (the same file the site uses); what the house saved in `ai_gen` goes on top.
import DEF from "../../../apps/web/src/lib/gen-defaults.json" with { type: "json" };

const URL = Deno.env.get("SUPABASE_URL")!;
const db = createClient(URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const SITE = "https://houseofvenus.pl";
const WRITE = ["gemini:gemini-flash-latest", "ovh:DeepSeek-V4.1-Flash-1017", "pollinations:mistralai/mistral-large-4", "arliai:Qwen3.8-27B", "nano:google/gemma-4-31b-it"];
const LANG: Record<string, string> = { pl: "Polish", en: "English", it: "Italian" };
const VOICE: Record<string, string> = {
  f: "Address the reader as a woman (feminine grammatical forms where the language has them).",
  m: "Address the reader as a man (masculine grammatical forms where the language has them).",
  n: "Address the reader in a gender-neutral way.",
};

type L = { pl?: string; en?: string; it?: string };
type Product = {
  active?: boolean; title?: L; brief?: string; sections?: string; words?: [number, number]; models?: string[];
  temperature?: number; maxTokens?: number; minLength?: number; system?: string; email?: boolean; calc?: string;
  fields?: { k: string; l?: L }[]; policy?: Partial<GenPolicy>;
};
type Order = { id: string; number: number; user_id: string | null; email: string | null; product: string; lang: string; input: Record<string, unknown>; voice: string; gift: Record<string, string> | null; status: string; tries: number; is_test: boolean; updated_at: string };

async function cfg() {
  const [{ data: a }, { data: g }] = await Promise.all([
    db.from("site_settings").select("value").eq("key", "ai").maybeSingle(),
    db.from("site_settings").select("value").eq("key", "ai_gen").maybeSingle(),
  ]);
  return { ai: (a?.value ?? {}) as { on?: boolean; models?: Record<string, string[]>; off?: string[]; subs?: Sub[]; brain?: { on?: boolean; knowledge?: string } }, gen: (g?.value ?? {}) as { on?: boolean; products?: Record<string, Product>; policy?: Partial<GenPolicy> } };
}

const t = (x: L | undefined, lang: string) => (x ? (x as Record<string, string>)[lang] || x.en || x.pl || "" : "");

function prompts(p: Product, o: Pick<Order, "lang" | "input" | "voice" | "gift">, know: string, pol: GenPolicy = normalizePolicy({})) {
  const lang = LANG[o.lang] ?? "Polish";
  const w0 = Array.isArray(p.words) ? p.words : [1500, 2500];
  const words = [Math.round((w0[0] * pol.length) / 100), Math.round((w0[1] * pol.length) / 100)];
  const sections = String(p.sections ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  const gift = pol.know.gift && o.gift && (o.gift.to || o.gift.message) ? `\nThis report is a gift${o.gift.to ? ` for ${String(o.gift.to).slice(0, 60)}` : ""}${o.gift.from ? ` from ${String(o.gift.from).slice(0, 60)}` : ""}. Start with one short warm line of dedication${o.gift.message ? ` that includes this message: "${String(o.gift.message).slice(0, 300)}"` : ""}, then write the report to the person it is for.` : "";
  const base = `You are the senior astrologer, numerologist and stylist of House of Venus (houseofvenus.pl), a boutique of one-of-a-kind vintage and couture pieces guided by the natal Venus. You write deep, personal, warm and precise reports for its clients. Write in ${lang}, addressing the person as "you". ${VOICE[o.voice] ?? VOICE.f} Use only the data given: never invent numbers, dates or placements; if a number is given, explain it, do not recompute it. Where the data is thin, say what it suggests, not more. No medical, legal or financial advice; no predictions of death, illness or disasters. Plain text: each section starts with a line "## Title" (titles in ${lang}).`;
  const system = (p.system?.trim() ? p.system.trim() : base) + know + "\n" + styleRules(pol, lang);
  const fields: Record<string, unknown> = {};
  const seen = allowedInput(pol, o.input);
  for (const f of p.fields ?? []) if (seen[f.k] != null && seen[f.k] !== "") fields[t(f.l, "en") || f.k] = seen[f.k];
  const prompt = `Write ${p.brief || "a personal report"}\n${sections.length ? `Sections, in this order (translate the titles): ${sections.join(" | ")}\n` : ""}Length: ${words[0]}–${words[1]} words.${gift}\nThe person: ${JSON.stringify(fields).slice(0, 3000)}\nThe numbers (already computed, explain them): ${JSON.stringify(o.input.calc ?? {}).slice(0, 7000)}`;
  return { system, prompt };
}

async function write(p: Product, key: string, o: Pick<Order, "lang" | "input" | "voice" | "gift">, who: string, uid: string | null, ai: Awaited<ReturnType<typeof cfg>>["ai"], only?: string, housePol?: Partial<GenPolicy>) {
  const pol = productPolicy(normalizePolicy(housePol ?? {}), p.policy);
  const know = pol.know.house && ai.brain?.on !== false && ai.brain?.knowledge?.trim() ? `\nAbout the house:\n${ai.brain.knowledge.trim().slice(0, 2000)}` : "";
  const { system, prompt } = prompts(p, o, know, pol);
  const off = Array.isArray(ai.off) ? ai.off.map(String) : [];
  const own = Array.isArray(p.models) ? p.models.filter(Boolean) : [];
  const house = Array.isArray(ai.models?.write) ? ai.models!.write : [];
  const subs = Array.isArray(ai.subs) ? ai.subs : [];
  const all = [...new Set([...pol.models, ...own, ...house, ...WRITE])];
  const bill = new Map(await Promise.all(all.map(async (m) => [m, await billingOf(m, subs).catch(() => "paid")] as const)));
  const chain = only ? [only] : modelChain(pol, { product: own, house, fallback: WRITE }, (m) => bill.get(m) !== "paid", off);
  const min = Math.max(300, Number(p.minLength) || Math.round((Array.isArray(p.words) ? p.words[0] : 800) * 3 * (pol.length / 100)));
  const lang = (["pl", "en", "it"].includes(o.lang) ? o.lang : "pl") as GenLang;
  const errors: string[] = [];
  const log = (model: string, t0: number, extra: Record<string, unknown>) => db.from("vision_calls").insert({ who, user_id: uid, kind: `gen:${key}`, model, ms: Date.now() - t0, provider: route(model).p, ...extra }).then(() => {}, () => {});
  for (const model of chain) {
    const t0 = Date.now();
    try {
      const body = { messages: [{ role: "system", content: system }, { role: "user", content: prompt }], temperature: Number(p.temperature ?? 0.75), max_tokens: Math.min(16000, Math.max(800, Number(p.maxTokens) || 5000)) };
      const r = await chat(model, body, 150);
      let text = pol.clean ? cleanReport(r.text) : r.text.replace(/\r/g, "").replace(/^```[a-z]*\n?|```$/g, "").replace(/\*\*/g, "").trim();
      if (text.length < Math.min(min, 1200)) throw new Error(`short (${text.length})`);
      let tin = r.tin, tout = r.tout;
      // The whole report in the language asked: a mixed text is translated once by the same model, else next model.
      if (pol.langCheck && !langCheck(text, lang).ok) {
        const c0 = langCheck(text, lang);
        const tr = await chat(model, { messages: [{ role: "system", content: `You translate texts into ${LANG[lang]}. Keep every line that starts with "## " as a title line (translate the title). Translate everything, change nothing else, add nothing.` }, { role: "user", content: text }], temperature: 0.2, max_tokens: body.max_tokens }, 150);
        const t2 = pol.clean ? cleanReport(tr.text) : tr.text.trim();
        if (!langCheck(t2, lang).ok || t2.length < text.length * 0.6) throw new Error(`language (${c0.titles ?? "?"}/${c0.body ?? "?"} instead of ${lang})`);
        text = t2;
        tin = (tin ?? 0) + (tr.tin ?? 0);
        tout = (tout ?? 0) + (tr.tout ?? 0);
      }
      const c = await costOf(model, tin, tout, r.cost, subs).catch(() => null);
      await log(model, t0, { ok: true, tokens_in: tin, tokens_out: tout, real_model: r.real, billing: c?.billing ?? null, cost_usd: c?.real ?? null, est_usd: c?.est ?? null });
      return { ok: true as const, text, model: r.real || model, ms: Date.now() - t0, cost: c?.real ?? c?.est ?? null, tried: errors };
    } catch (e) {
      const msg = (e instanceof Error ? e.message : "error").slice(0, 200);
      errors.push(`${model}: ${msg}`);
      await log(model, t0, { ok: false, error: msg });
    }
  }
  return { ok: false as const, error: errors.join(" · ").slice(0, 900) || "no model (check the policy: models, exclusions, free only)" };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const MAIL: Record<string, { s: string; h: string; p: string; b: string }> = {
  pl: { s: "Twój raport jest gotowy", h: "Twój raport jest gotowy", p: "Napisaliśmy go specjalnie dla ciebie. Przeczytasz go i zapiszesz jako PDF na swoim koncie.", b: "Otwórz raport" },
  en: { s: "Your report is ready", h: "Your report is ready", p: "We wrote it just for you. Read it and save it as PDF in your account.", b: "Open the report" },
  it: { s: "Il tuo report è pronto", h: "Il tuo report è pronto", p: "L'abbiamo scritto apposta per te. Leggilo e salvalo in PDF nel tuo account.", b: "Apri il report" },
};
async function mailReady(o: Order, title: string) {
  if (!o.email || /@test\.houseofvenus\.pl$|\.(test|invalid|example)$/i.test(o.email)) return;
  const { data: key } = await db.rpc("mail_secret", { p_name: "resend_api_key" });
  if (!key) return;
  const { data: es } = await db.from("site_settings").select("value").eq("key", "emails").maybeSingle();
  const s = (es?.value ?? {}) as { from?: string; replyTo?: string };
  const m = MAIL[o.lang] ?? MAIL.pl!;
  const url = `${SITE}/${o.lang}/account/reports/${o.id}`;
  const html = `<div style="background:#120d1a;padding:32px 16px;font-family:Georgia,serif"><div style="max-width:520px;margin:0 auto;background:#1c1424;border:1px solid #3a2a44;border-radius:18px;padding:32px;color:#f3e9dc"><p style="letter-spacing:.3em;text-transform:uppercase;color:#c9a45c;font:11px Arial,sans-serif;margin:0 0 12px">House of Venus</p><h1 style="font-size:26px;line-height:1.2;margin:0 0 12px">${esc(m.h)}</h1><p style="font-size:18px;color:#e6c98c;margin:0 0 16px">${esc(title)}</p><p style="font-size:15px;line-height:1.6;color:#d9cfe3;margin:0 0 24px">${esc(m.p)}</p><a href="${url}" style="display:inline-block;background:#c9a45c;color:#1c1424;text-decoration:none;padding:12px 22px;border-radius:999px;font:bold 14px Arial,sans-serif">${esc(m.b)}</a></div></div>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: s.from || "House of Venus <hello@houseofvenus.pl>", to: [o.email], reply_to: s.replyTo || undefined, subject: `${m.s}: ${title}`, html }),
  }).catch(() => null);
  await db.from("email_log").insert({ kind: "gen_ready", to_email: o.email, locale: o.lang, status: r?.ok ? "sent" : "error", ref: `gen:${o.id}`, error: r && !r.ok ? `http ${r.status}` : null }).then(() => {}, () => {});
}

async function run(o: Order, p: Product, ai: Awaited<ReturnType<typeof cfg>>["ai"], pol?: Partial<GenPolicy>) {
  const r = await write(p, o.product, o, o.user_id ? `u:${o.user_id}` : "gen", o.user_id, ai, undefined, pol);
  const name = String(o.gift?.to || o.input.name || o.input.brand || o.input.surname || "").slice(0, 60);
  const title = `${t(p.title, o.lang) || o.product}${name ? ` · ${name}` : ""}`;
  if (r.ok) {
    await db.from("gen_orders").update({ status: "ready", title, body: r.text, model: r.model, error: null, ready_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", o.id);
    if (p.email !== false) await mailReady(o, title).catch(() => {});
  } else {
    await db.from("gen_orders").update({ status: "failed", error: r.error, updated_at: new Date().toISOString() }).eq("id", o.id);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return json({ ok: false, error: "auth" }, 401);
  const user = createClient(URL, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: u } = await user.auth.getUser();
  const uid = u?.user?.id;
  if (!uid) return json({ ok: false, error: "auth" }, 401);
  const { data: staff } = await user.rpc("is_staff");

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ ok: false, error: "json" }, 400); }
  const { ai, gen } = await cfg();
  if (ai.on === false || gen.on === false) return json({ ok: false, error: "off" });
  const def = (DEF as { products: Record<string, Product> }).products;
  const products: Record<string, Product> = {};
  for (const k of new Set([...Object.keys(def), ...Object.keys(gen.products ?? {})])) products[k] = { ...(def[k] ?? {}), ...((gen.products ?? {})[k] ?? {}) };

  if (body.op === "test") {
    if (!staff) return json({ ok: false, error: "forbidden" }, 403);
    const key = String(body.product ?? "");
    const p = (body.def && typeof body.def === "object" ? body.def : products[key]) as Product | undefined;
    if (!p) return json({ ok: false, error: "product" });
    const lang = ["pl", "en", "it"].includes(String(body.lang)) ? String(body.lang) : "pl";
    const o = { lang, input: (body.input ?? {}) as Record<string, unknown>, voice: String(body.voice ?? "f"), gift: (body.gift ?? null) as Record<string, string> | null };
    const housePol = body.policy && typeof body.policy === "object" ? (body.policy as Partial<GenPolicy>) : gen.policy;
    if (body.show) return json({ ok: true, ...prompts(p, o, "", productPolicy(normalizePolicy(housePol ?? {}), p.policy)) });
    if (body.chain) {
      const pol = productPolicy(normalizePolicy(housePol ?? {}), p.policy);
      const subs = Array.isArray(ai.subs) ? ai.subs : [];
      const own = Array.isArray(p.models) ? p.models.filter(Boolean) : [];
      const house = Array.isArray(ai.models?.write) ? ai.models!.write : [];
      const all = [...new Set([...pol.models, ...own, ...house, ...WRITE])];
      const bill = new Map(await Promise.all(all.map(async (m) => [m, await billingOf(m, subs).catch(() => "paid")] as const)));
      const chain = modelChain(pol, { product: own, house, fallback: WRITE }, (m) => bill.get(m) !== "paid", Array.isArray(ai.off) ? ai.off.map(String) : []);
      return json({ ok: true, chain: chain.map((m) => ({ m, billing: bill.get(m) ?? "paid" })) });
    }
    const r = await write(p, key || "test", o, `u:${uid}`, uid, ai, body.model ? String(body.model) : undefined, housePol);
    return json(r);
  }

  if (body.op === "generate") {
    const id = String(body.id ?? "");
    const { data: row } = await db.from("gen_orders").select("*").eq("id", id).maybeSingle();
    const o = row as Order | null;
    if (!o || (o.user_id !== uid && !staff)) return json({ ok: false, error: "order" });
    const was = o.status;
    const again = !!staff && body.again === true;
    // A writer that died (time limit) leaves "generating": after 10 minutes it counts as failed.
    if (o.status === "generating" && Date.now() - new Date(o.updated_at).getTime() > 600_000) o.status = "failed";
    if (!["paid", "failed"].includes(o.status) && !(again && o.status === "ready")) return json({ ok: true, status: o.status });
    if (o.status === "failed" && o.tries >= 4 && !staff) return json({ ok: false, error: "tries" });
    const p = products[o.product];
    if (!p) return json({ ok: false, error: "product" });
    // Claim the order (only one writer at a time).
    const { data: claimed } = await db.from("gen_orders").update({ status: "generating", tries: o.tries + 1, updated_at: new Date().toISOString() }).eq("id", o.id).eq("status", was).select("id");
    if (!claimed?.length) return json({ ok: true, status: "generating" });
    // @ts-ignore EdgeRuntime exists on Supabase
    EdgeRuntime.waitUntil(run(o, p, ai, gen.policy).catch(async (e) => { await db.from("gen_orders").update({ status: "failed", error: String(e).slice(0, 300) }).eq("id", o.id); }));
    return json({ ok: true, status: "generating" });
  }
  return json({ ok: false, error: "op" }, 400);
});
