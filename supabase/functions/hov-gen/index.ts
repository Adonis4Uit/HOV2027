// House of Venus — AI generators (Supabase Edge Function `hov-gen`, verify_jwt off: it checks the token itself).
// Products (reports): site_settings `ai_gen`.products (Admin › AI › Generators). Orders: table `gen_orders`, made by
// RPC `gen_order` (it takes the Venus Point, or leaves the order pending until the house marks the transfer paid).
//   POST { op: "generate", id }   the member (or the house) asks to write a paid order → { ok, status: "generating" }
//        (the text is written in the background; the page reads the order again until it is "ready" or "failed")
//   POST { op: "test", product, input, lang, voice, model? }   staff only: writes a preview, saves nothing
//   POST { op: "sweep" } + header x-hov-key   the database clock (cron hov-gen-sweep, every minute): starts automatic
//        retries, writers the server stopped, paid orders never started
//   POST { op: "generate", id, again?, model? } / { op: "notify"|"refund"|"resolve", id }   the house (Admin › Problems)
// Recovery (ai_gen.recovery, Admin › Generators › Problems): a writer works at most `budget` seconds and goes on from the
// model where the last one stopped; a failed pass over the whole chain waits `backoff` minutes; after `rounds` passes it
// stops, gives the Venus Point back (money: «refund to do» for the house) and tells the buyer and the admins.
// Every step is written in `gen_events` (the terminal of Admin › Problems).
// The text model chain: the product's own `models`, else site_settings `ai`.models.write, else WRITE below.
// Every call is logged in `vision_calls` (kind "gen:<product>"). When the text is ready an e-mail goes to the buyer
// (Resend key from Vault, like hov-mail) unless the product has `email: false`.

import { createClient } from "jsr:@supabase/supabase-js@2";
import { venusGuide, venusIn } from "../_shared/guide.ts";
import { brainNotes } from "../_shared/brain.ts";
import { loadKeys, billingOf, chat, costOf, route, type Sub } from "./providers.ts";
import { allowedInput, fixModel, modelChain, normalizePolicy, productPolicy, styleRules, type GenPolicy } from "../../../apps/web/src/lib/gen-policy.ts";
import { normalizeRules, rulesLine } from "../../../apps/web/src/lib/brain-rules.ts";
import { explainSystem, fillReport, normalizeReportPrompts } from "../../../apps/web/src/lib/ai-prompts.ts";
import { cleanReport, fixElision, langCheck, type GenLang } from "../../../apps/web/src/lib/gen-text.ts";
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
/** The second person of a couple report (input.voice2): how to refer to them. Same-sex couples are written as such. */
const VOICE2: Record<string, string> = {
  f: "Refer to {name} as a woman (she / her, feminine forms where the language has them).",
  m: "Refer to {name} as a man (he / him, masculine forms where the language has them).",
  n: "Refer to {name} in a gender-neutral way (by name or neutral forms; no she or he).",
};

type L = { pl?: string; en?: string; it?: string };
type Product = {
  active?: boolean; title?: L; brief?: string; sections?: string; words?: [number, number]; models?: string[];
  temperature?: number; maxTokens?: number; minLength?: number; system?: string; email?: boolean; calc?: string;
  fields?: { k: string; l?: L }[]; policy?: Partial<GenPolicy>;
};
type Order = { id: string; number: number; user_id: string | null; email: string | null; product: string; lang: string; input: Record<string, unknown>; voice: string; gift: Record<string, string> | null; status: string; tries: number; is_test: boolean; updated_at: string; rounds: number; chain_pos: number; warned_at: string | null; alerted_at: string | null; paid_at: string | null; created_at: string; next_at: string | null };

async function cfg() {
  const [{ data: a }, { data: g }] = await Promise.all([
    db.from("site_settings").select("value").eq("key", "ai").maybeSingle(),
    db.from("site_settings").select("value").eq("key", "ai_gen").maybeSingle(),
  ]);
  return { ai: (a?.value ?? {}) as { on?: boolean; models?: Record<string, string[]>; off?: string[]; subs?: Sub[]; brain?: { on?: boolean; knowledge?: string } }, gen: (g?.value ?? {}) as { on?: boolean; prompts?: unknown; products?: Record<string, Product>; policy?: Partial<GenPolicy>; recovery?: Partial<Recovery>; look?: { explain?: boolean; explainModel?: string } } };
}

const t = (x: L | undefined, lang: string) => (x ? (x as Record<string, string>)[lang] || x.en || x.pl || "" : "");

function prompts(p: Product, o: Pick<Order, "lang" | "input" | "voice" | "gift">, know: string, pol: GenPolicy = normalizePolicy({}), texts?: unknown) {
  const lang = LANG[o.lang] ?? "Polish";
  const w0 = Array.isArray(p.words) ? p.words : [1500, 2500];
  const words = [Math.round((w0[0] * pol.length) / 100), Math.round((w0[1] * pol.length) / 100)];
  const sections = String(p.sections ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  const gift = pol.know.gift && o.gift && (o.gift.to || o.gift.message) ? `\nThis report is a gift${o.gift.to ? ` for ${String(o.gift.to).slice(0, 60)}` : ""}${o.gift.from ? ` from ${String(o.gift.from).slice(0, 60)}` : ""}. Start with one short warm line of dedication${o.gift.message ? ` that includes this message: "${String(o.gift.message).slice(0, 300)}"` : ""}, then write the report to the person it is for.` : "";
  const fields: Record<string, unknown> = {};
  const seen = allowedInput(pol, o.input);
  for (const f of p.fields ?? []) if (seen[f.k] != null && seen[f.k] !== "") fields[t(f.l, "en") || f.k] = seen[f.k];
  // The two texts are in lib/ai-prompts.ts and can be changed in Admin › Reports › AI rules › Prompts (ai_gen.prompts).
  const v2 = VOICE2[String(o.input?.voice2 ?? "")];
  const f = fillReport(normalizeReportPrompts(texts), p.system ?? "", {
    language: lang, voice: `${VOICE[o.voice] ?? VOICE.f}${v2 ? ` ${v2.replace("{name}", String(o.input.name2 || "the other person"))}` : ""}`, brief: p.brief || "a personal report",
    sections: sections.length ? `Sections, in this order (translate the titles): ${sections.join(" | ")}\n` : "", min: String(words[0]), max: String(words[1]), gift,
    person: JSON.stringify(fields).slice(0, 3000), numbers: JSON.stringify(o.input.calc ?? {}).slice(0, 7000),
  });
  const system = f.system + know + "\n" + styleRules(pol, lang), prompt = f.ask;
  return { system, prompt };
}

// ─── Recovery: how stuck jobs are retried, who is told, what is refunded (Admin › AI › Generators › Problems) ───
export type Recovery = {
  /** Full passes over the model chain before giving up. */ rounds: number;
  /** Minutes to wait before pass 2, 3, 4… */ backoff: number[];
  /** Seconds one writer may work (the server stops a background task at about 150 s). */ budget: number;
  /** After how many failed passes the buyer gets «it takes longer, we try again». 0 = never. */ warnUser: number;
  /** After how many failed passes the admins get an alert (e-mail + notification). 0 = never. */ alertAdmin: number;
  /** Give the Venus Point back by itself when it finally fails. */ autoRefund: boolean;
  /** E-mails for the alerts, comma separated (empty = every admin). */ adminEmails: string;
  /** E-mails to the buyer about retries and refunds. */ mailUser: boolean;
  /** Seconds a model may take to send its first word (stream); 0 = off (wait the whole answer). */ first: number;
  /** Most seconds one model may write the whole report (a model's own ⚙ «timeout» wins). */ modelWait: number;
  /** When a writer runs out of time, start the next one at once (otherwise the minute clock does it). */ chainNow: boolean;
};
export const RECOVERY: Recovery = { rounds: 4, backoff: [2, 10, 30, 60], budget: 130, warnUser: 1, alertAdmin: 1, autoRefund: true, adminEmails: "", mailUser: true, first: 25, modelWait: 120, chainNow: true };
const recoveryOf = (g: { recovery?: Partial<Recovery> }): Recovery => {
  const r = { ...RECOVERY, ...(g.recovery ?? {}) };
  return { ...r, rounds: Math.max(1, Math.min(10, Number(r.rounds) || 4)), budget: Math.max(40, Math.min(380, Number(r.budget) || 130)), first: Math.max(0, Math.min(90, Number(r.first ?? 25) || 0)), modelWait: Math.max(20, Math.min(140, Number(r.modelWait) || 120)), chainNow: r.chainNow !== false, backoff: (Array.isArray(r.backoff) && r.backoff.length ? r.backoff : RECOVERY.backoff).map((n) => Math.max(1, Number(n) || 5)) };
};

/** One line of the job's terminal (Admin › Problems). Never throws. */
function ev(orderId: string | null, job: string, level: "info" | "ok" | "warn" | "error", step: string, x: { model?: string; ms?: number; msg?: string; detail?: Record<string, unknown> } = {}) {
  return db.from("gen_events").insert({ order_id: orderId, job, level, step, model: x.model ?? null, ms: x.ms ?? null, msg: x.msg?.slice(0, 600) ?? null, detail: x.detail ?? null }).then(() => {}, () => {});
}

type WriteOut = { ok: true; text: string; model: string; ms: number; cost: number | null; tried: string[] } | { ok: false; error: string; timeUp?: boolean; next?: number; tried?: string[] };

async function write(p: Product, key: string, o: Pick<Order, "lang" | "input" | "voice" | "gift">, who: string, uid: string | null, ai: Awaited<ReturnType<typeof cfg>>["ai"], only?: string, housePol?: Partial<GenPolicy>, job?: { id: string; from: number; deadline: number; first?: number; modelWait?: number }, texts?: unknown) {
  const pol = productPolicy(normalizePolicy(housePol ?? {}), p.policy);
  const know = pol.know.house && ai.brain?.on !== false && ai.brain?.knowledge?.trim() ? `\nAbout House of Venus:\n${ai.brain.knowledge.trim().slice(0, 2000)}` : "";
  // Colours and fabrics of the person's Venus sign, as set in the dashboard.
  const vs = pol.know.house ? venusIn(o.input) : null;
  const guide = vs ? await venusGuide(vs) : "";
  // What the knowledge base says about these numbers, arcana and signs. Only the facts the rules let the AI see.
  const notes = pol.know.house ? await brainNotes(allowedInput(pol, o.input), o.lang, /style|wardrobe|venus/.test(key)) : "";
  // The words the owner does not want (Admin › Astro › Studio of the readings › Check of the texts).
  const { data: br } = await db.from("site_settings").select("value").eq("key", "brain_rules").maybeSingle(), ban = rulesLine(normalizeRules(br?.value), (["pl", "en", "it"].includes(o.lang) ? o.lang : "pl") as "pl" | "en" | "it");
  const { system: sys0, prompt } = prompts(p, o, know + guide + notes, pol, texts), system = sys0 + ban;
  const off = Array.isArray(ai.off) ? ai.off.map(String) : [];
  const own = Array.isArray(p.models) ? p.models.filter(Boolean).map(fixModel) : [];
  const house = Array.isArray(ai.models?.write) ? ai.models!.write.map(fixModel) : [];
  const subs = Array.isArray(ai.subs) ? ai.subs : [];
  const all = [...new Set([...pol.models, ...own, ...house, ...WRITE])];
  const bill = new Map(await Promise.all(all.map(async (m) => [m, await billingOf(m, subs).catch(() => "paid")] as const)));
  const chain = only ? [fixModel(only)] : modelChain(pol, { product: own, house, fallback: WRITE }, (m) => bill.get(m) !== "paid", off, (m) => (bill.get(m) === "free" ? 0 : bill.get(m) === "sub" ? 1 : 2));
  const words = Array.isArray(p.words) ? p.words : [1500, 2500];
  const min = Math.max(300, Number(p.minLength) || Math.round(words[0] * 3 * (pol.length / 100)));
  // A report shorter than 60% of what was asked is not accepted (a model that stopped half-way): the next model writes it.
  const need = Math.min(min, Math.max(1200, Math.round(min * 0.6)));
  // Enough tokens for the words asked (thinking models spend part of them before writing).
  const maxTok = Math.min(16000, Math.max(800, Number(p.maxTokens) || 5000, Math.round((words[1] * pol.length) / 100 * 3)));
  const lang = (["pl", "en", "it"].includes(o.lang) ? o.lang : "pl") as GenLang;
  const errors: string[] = [];
  const jid = job?.id ?? null;
  const jkind = `gen:${key}`;
  const log = (model: string, t0: number, extra: Record<string, unknown>) => db.from("vision_calls").insert({ who, user_id: uid, kind: jkind, model, ms: Date.now() - t0, provider: route(model).p, ...extra }).then(() => {}, () => {});
  // The exact messages sent to every model of the chain (Admin › Reports › Detailed info).
  if (job) await ev(jid, jkind, "info", "chain", { msg: chain.map((m, i) => `${i + 1}. ${m} (${bill.get(m) ?? "?"})`).join(" · "), detail: { chain: chain.map((m) => ({ m, billing: bill.get(m) ?? "paid" })), from: job.from, minChars: need, maxTokens: maxTok, temperature: Number(p.temperature ?? 0.75), words, policy: { mode: pol.mode, n: pol.n, cost: pol.cost, length: pol.length, fallback: pol.fallback }, system: system.slice(0, 20000), prompt: prompt.slice(0, 40000) } });
  if (!chain.length) return { ok: false as const, error: "no model (check the policy: models, exclusions, free only)", tried: [] } satisfies WriteOut;
  for (let i = job?.from ?? 0; i < chain.length; i++) {
    const model = chain[i]!;
    const left = job ? job.deadline - Date.now() : 999_999;
    // Not enough time for one more model: stop cleanly, the next writer goes on from this model.
    if (left < 35_000) return { ok: false as const, error: errors.join(" · ").slice(0, 900) || "time", timeUp: true, next: i, tried: errors } satisfies WriteOut;
    if (job) await db.from("gen_orders").update({ chain_pos: i, cur_model: model, updated_at: new Date().toISOString() }).eq("id", job.id);
    const t0 = Date.now();
    // The model's own settings (Generators › rules › ⚙ next to the model) win over the product's.
    const mo = pol.opts?.[model] ?? {};
    const opts: Record<string, unknown> = { temperature: mo.temperature ?? Number(p.temperature ?? 0.75), max_tokens: mo.maxTokens ?? roomFor(model, maxTok), ...(mo.reasoning ? { reasoning_effort: mo.reasoning } : {}) };
    const wait = Math.max(10, Math.min(150, mo.timeout ?? job?.modelWait ?? 150));
    const firstSec = job?.first || undefined;
    if (job) await ev(jid, jkind, "info", "try", { model, msg: `${i + 1}/${chain.length} · ${route(model).p} · ${bill.get(model) ?? "?"} · temp ${opts.temperature} · max_tokens ${opts.max_tokens}${mo.reasoning ? ` · thinking ${mo.reasoning}` : ""} · wait ${Math.round(Math.min(wait, left / 1000 - 5))} s${firstSec ? ` · first word ${firstSec} s` : ""} · ~${Math.round((system.length + prompt.length) / 4).toLocaleString("en")} tokens in`, detail: { ...opts, provider: route(model).p, billing: bill.get(model) ?? null, promptChars: system.length + prompt.length, tokensInEst: Math.round((system.length + prompt.length) / 4), firstWord: firstSec ?? null } });
    // Every call to the model, one by one, with its tokens (Admin › Reports › info › Tokens): asked, sent, written, thought, cut, thrown away.
    const passes: Pass[] = [];
    const call = async (why: Pass["why"], b: Record<string, unknown>, first?: number, sentChars = system.length + prompt.length) => {
      const t1 = Date.now(), p0: Pass = { n: passes.length + 1, why, max: Number(b.max_tokens) || null, sentEst: Math.round(sentChars / 4), sent: null, out: null, think: null, total: null, finish: null, chars: null, ms: 0, kept: false, error: null, cost: null };
      passes.push(p0);
      try {
        const x = await chat(model, b, wait, "nano", job?.deadline, first, { src: "hov-gen", kind: `${jkind}${why === "first" ? "" : `:${why}`}`, uid, order: jid });
        const u = (x.raw as { usage?: { total_tokens?: number; completion_tokens_details?: { reasoning_tokens?: number } }; choices?: { finish_reason?: string }[] } | null) ?? {};
        Object.assign(p0, { sent: x.tin, out: x.tout, total: Number(u.usage?.total_tokens) || null, finish: u.choices?.[0]?.finish_reason ?? null, chars: x.text.length, ms: Date.now() - t1, cost: x.cost ?? null });
        // Some providers say how many tokens went into thinking; for others it is what is left of the total.
        p0.think = Number(u.usage?.completion_tokens_details?.reasoning_tokens) || (p0.total && p0.sent != null && p0.out != null && p0.total - p0.sent - p0.out > 0 ? p0.total - p0.sent - p0.out : null);
        if (job) await ev(jid, jkind, p0.finish === "length" ? "warn" : "info", "tokens", { model, ms: p0.ms, msg: `call ${p0.n} (${why}) · max ${p0.max ?? "?"} · sent ${p0.sent ?? `~${p0.sentEst}`} · written ${p0.out ?? "?"}${p0.think ? ` · thinking ${p0.think}` : ""}${p0.total ? ` · total ${p0.total}` : ""} · ${p0.chars} characters · end: ${p0.finish ?? "?"}`, detail: { pass: { ...p0 } } });
        return x;
      } catch (e) {
        p0.ms = Date.now() - t1; p0.error = (e instanceof Error ? e.message : "error").slice(0, 200);
        if (job) await ev(jid, jkind, "warn", "tokens", { model, ms: p0.ms, msg: `call ${p0.n} (${why}) · max ${p0.max ?? "?"} · sent ~${p0.sentEst} · nothing usable: ${p0.error}`, detail: { pass: { ...p0 } } });
        throw e;
      }
    };
    try {
      const body = { messages: [{ role: "system", content: system }, { role: "user", content: prompt }], ...opts };
      let r;
      try {
        r = await call("first", body, firstSec);
      } catch (e) {
        // A thinking model that used all its tokens to think: once more with more room and little thinking.
        const m = e instanceof Error ? e.message : "";
        if (!/exhaust|output token limit|reasoning|too long \(more tokens\)/i.test(m)) throw e;
        if (job) await ev(jid, jkind, "warn", "retry-model", { model, msg: `${m.slice(0, 140)} → again with max_tokens 16000, reasoning low` });
        r = await call("room", { ...body, max_tokens: 16000, reasoning_effort: "low" });
      }
      // Cut at the token limit (the end of the report is missing): once more with all the room there is.
      if ((r.raw as { choices?: { finish_reason?: string }[] } | null)?.choices?.[0]?.finish_reason === "length" && Number(body.max_tokens) < 16000) {
        const c1 = passes[passes.length - 1]!;
        if (job) await ev(jid, jkind, "warn", "cut", { model, msg: `stopped at ${body.max_tokens} tokens (text cut after ${c1.chars} characters${c1.think ? `, ${c1.think} tokens went into thinking` : ""}): the piece is thrown away, the whole text is written again with 16000`, detail: { cutAt: body.max_tokens, tokensOut: c1.out, thinkingTokens: c1.think, chars: c1.chars, tail: r.text.slice(-400), next: 16000 } });
        r = await call("cut", { ...body, max_tokens: 16000 });
      }
      passes[passes.length - 1]!.kept = true;
      let text = pol.clean ? cleanReport(r.text) : r.text.replace(/\r/g, "").replace(/^```[a-z]*\n?|```$/g, "").replace(/\*\*/g, "").trim();
      text = fixElision(text, lang);
      if (text.length < need) throw new Error(`short (${text.length} of at least ${need} characters)`);
      let tin = r.tin, tout = r.tout;
      if (pol.langCheck && !langCheck(text, lang).ok) {
        const c0 = langCheck(text, lang);
        if (job) await ev(jid, jkind, "warn", "language", { model, msg: `mixed language (${c0.titles ?? "?"}/${c0.body ?? "?"}): translating once` });
        const tr = await call("language", { messages: [{ role: "system", content: `You translate texts into ${LANG[lang]}. Keep every line that starts with "## " as a title line (translate the title). Translate everything, change nothing else, add nothing.` }, { role: "user", content: text }], temperature: 0.2, max_tokens: body.max_tokens }, undefined, text.length + 260);
        const t2 = pol.clean ? cleanReport(tr.text) : tr.text.trim();
        if (!langCheck(t2, lang).ok || t2.length < text.length * 0.6) throw new Error(`language (${c0.titles ?? "?"}/${c0.body ?? "?"} instead of ${lang})`);
        text = t2;
        passes[passes.length - 1]!.kept = true;
      }
      // What was really spent: every call, also the ones thrown away.
      const sum = (k: "sent" | "out" | "think") => passes.reduce((a, x) => a + (x[k] ?? 0), 0);
      tin = sum("sent") || tin; tout = sum("out") || tout;
      const c = await costOf(model, tin, tout, passes.some((x) => x.cost != null) ? passes.reduce((a, x) => a + (x.cost ?? 0), 0) : r.cost, subs).catch(() => null);
      await log(model, t0, { ok: true, tokens_in: tin, tokens_out: tout, real_model: r.real, billing: c?.billing ?? null, cost_usd: c?.real ?? null, est_usd: c?.est ?? null });
      // What the model really answered, before the house cleaned and laid it out, and its thinking when it sends it.
      const msg0 = (r.raw as { choices?: { finish_reason?: string; message?: { reasoning?: string; reasoning_content?: string } }[] } | null)?.choices?.[0];
      const thinking = String(msg0?.message?.reasoning_content ?? msg0?.message?.reasoning ?? "").slice(0, 30000);
      if (job) await ev(jid, jkind, "ok", "written", { model: r.real || model, ms: Date.now() - t0, msg: `${text.length} characters · ${tout ?? "?"} tokens out${c?.real != null ? ` · $${c.real.toFixed(4)}` : ""}`, detail: { tokensIn: tin, tokensOut: tout, thinkingTokens: sum("think") || null, passes, firstMax: body.max_tokens, finish: msg0?.finish_reason ?? null, cost: c?.real ?? c?.est ?? null, billing: c?.billing ?? null, raw: String(r.text ?? "").slice(0, 60000), thinking: thinking || null, final: text.length } });
      return { ok: true as const, text, model: r.real || model, ms: Date.now() - t0, cost: c?.real ?? c?.est ?? null, tried: errors } satisfies WriteOut;
    } catch (e) {
      const msg = (e instanceof Error ? e.message : "error").slice(0, 200);
      errors.push(`${model}: ${msg}`);
      await log(model, t0, { ok: false, error: msg });
      if (job) await ev(jid, jkind, "error", "failed", { model, ms: Date.now() - t0, msg, detail: { hint: hintOf(msg), passes } });
    }
  }
  return { ok: false as const, error: errors.join(" · ").slice(0, 900) || "no model (check the policy: models, exclusions, free only)", tried: errors } satisfies WriteOut;
}

/** One call to a model. why: first · room = it had no room left for the text · cut = the text was cut · language = translated once. */
type Pass = { n: number; why: "first" | "room" | "cut" | "language"; max: number | null; sentEst: number; sent: number | null; out: number | null; think: number | null; total: number | null; finish: string | null; chars: number | null; ms: number; kept: boolean; error: string | null; cost: number | null };
/** Thinking models count their thoughts in max_tokens: they get room for both, or the text is always cut (Gemini, 22/12). Unused room costs nothing. */
const roomFor = (model: string, max: number) => (/gemini|deepseek|qwen-?3|thinking|-r1|gpt-oss|glm-4\.[5-9]|kimi-k2/i.test(model) ? Math.min(16000, max + 8000) : max);

/** What the admin can do about an error (shown in the terminal). */
function hintOf(msg: string): string {
  if (/\b40[13]\b|invalid.?api.?key|unauthori|permission|nokey/i.test(msg)) return "key: the provider refuses the key (missing, wrong or expired). Admin › AI › Keys.";
  if (/rate.?limit|429|quota|too many/i.test(msg)) return "limit: the free quota of this provider is used up for now. It passes by itself; or move the model down the chain.";
  if (/exhaust|output token|reasoning|more tokens/i.test(msg)) return "tokens: a thinking model needs more max tokens (Generators › Products › Max tokens) or a non-thinking model.";
  if (/short/i.test(msg)) return "short: the model stopped early. Raise max tokens or use a stronger model for this report.";
  if (/timeout|time/i.test(msg)) return "slow: the model did not answer in time. Put a faster model first.";
  if (/language/i.test(msg)) return "language: the model wrote in another language. Use a model that writes this language well.";
  return "see the provider's message.";
}

// ─── E-mails (3 languages, the house look) ───
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
type MailKind = "ready" | "retry" | "refunded" | "refund_due" | "failed";
const MAIL: Record<string, Record<MailKind, { s: string; h: string; p: string; b: string }>> = {
  pl: {
    ready: { s: "Twój raport jest gotowy", h: "Twój raport jest gotowy", p: "Napisaliśmy go specjalnie dla ciebie. Przeczytasz go i zapiszesz jako PDF na swoim koncie.", b: "Otwórz raport" },
    retry: { s: "Twój raport potrzebuje jeszcze chwili", h: "Potrzebujemy jeszcze chwili", p: "Pisanie Twojego raportu trwa dłużej niż zwykle. Próbujemy ponownie automatycznie i napiszemy, gdy będzie gotowy. Nic nie musisz robić.", b: "Zobacz stan" },
    refunded: { s: "Zwróciliśmy Twoje Venus Point", h: "Zwrot wykonany", p: "Nie udało nam się napisać Twojego raportu mimo kilku prób. Venus Point wróciły już na Twoje konto. Przepraszamy, możesz zamówić go ponownie, kiedy chcesz.", b: "Moje raporty" },
    refund_due: { s: "Zwrócimy Ci pieniądze za raport", h: "Zwrócimy Ci pieniądze", p: "Nie udało nam się napisać Twojego raportu mimo kilku prób. Zwrot płatności zlecimy w ciągu 3 dni roboczych. Przepraszamy za kłopot.", b: "Moje raporty" },
    failed: { s: "Twój raport: zajmujemy się tym", h: "Zajmujemy się tym", p: "Pisanie Twojego raportu się nie udało. Nasz zespół już to sprawdza: raport zostanie napisany ponownie albo otrzymasz zwrot.", b: "Zobacz stan" },
  },
  en: {
    ready: { s: "Your report is ready", h: "Your report is ready", p: "We wrote it just for you. Read it and save it as PDF in your account.", b: "Open the report" },
    retry: { s: "Your report needs a little more time", h: "A little more time", p: "Writing your report is taking longer than usual. We are trying again automatically and will write to you when it is ready. You don't need to do anything.", b: "See the status" },
    refunded: { s: "Your Venus Point are back", h: "Refund done", p: "We could not write your report, even after several tries. Your Venus Point are already back in your account. We are sorry; you can order it again whenever you like.", b: "My reports" },
    refund_due: { s: "We will refund your report", h: "We will refund you", p: "We could not write your report, even after several tries. We will send the refund within 3 working days. Sorry for the trouble.", b: "My reports" },
    failed: { s: "Your report: we are on it", h: "We are on it", p: "Writing your report did not work. Our team is already looking at it: the report will be written again or you will get a refund.", b: "See the status" },
  },
  it: {
    ready: { s: "Il tuo report è pronto", h: "Il tuo report è pronto", p: "L’abbiamo scritto apposta per te. Leggilo e salvalo in PDF nel tuo account.", b: "Apri il report" },
    retry: { s: "Il tuo report ha bisogno di un po’ più di tempo", h: "Ancora un momento", p: "La scrittura del tuo report sta richiedendo più tempo del solito. Riproviamo da soli e ti scriviamo appena è pronto. Non devi fare niente.", b: "Vedi lo stato" },
    refunded: { s: "Ti abbiamo restituito i Venus Point", h: "Rimborso fatto", p: "Non siamo riusciti a scrivere il tuo report, nemmeno dopo vari tentativi. I Venus Point sono già tornati nel tuo account. Ci dispiace: puoi ordinarlo di nuovo quando vuoi.", b: "I miei report" },
    refund_due: { s: "Ti rimborsiamo il report", h: "Ti rimborsiamo", p: "Non siamo riusciti a scrivere il tuo report, nemmeno dopo vari tentativi. Faremo il rimborso entro 3 giorni lavorativi. Scusa per il disagio.", b: "I miei report" },
    failed: { s: "Il tuo report: ce ne stiamo occupando", h: "Ce ne stiamo occupando", p: "La scrittura del tuo report non è riuscita. Il nostro team la sta già guardando: il report verrà riscritto oppure riceverai il rimborso.", b: "Vedi lo stato" },
  },
};
const NOTE: Record<MailKind, Record<string, string>> = Object.fromEntries((["ready", "retry", "refunded", "refund_due", "failed"] as MailKind[]).map((k) => [k, { pl: MAIL.pl![k].h, en: MAIL.en![k].h, it: MAIL.it![k].h }])) as Record<MailKind, Record<string, string>>;
const NOTE_BODY: Record<MailKind, Record<string, string>> = Object.fromEntries((["ready", "retry", "refunded", "refund_due", "failed"] as MailKind[]).map((k) => [k, { pl: MAIL.pl![k].p, en: MAIL.en![k].p, it: MAIL.it![k].p }])) as Record<MailKind, Record<string, string>>;

async function resend(to: string[], subject: string, html: string, kind: string, ref: string, locale: string) {
  if (!to.length) return false;
  const { data: key } = await db.rpc("mail_secret", { p_name: "resend_api_key" });
  if (!key) return false;
  const { data: es } = await db.from("site_settings").select("value").eq("key", "emails").maybeSingle();
  const s = (es?.value ?? {}) as { from?: string; replyTo?: string };
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: s.from || "House of Venus <hello@houseofvenus.pl>", to, reply_to: s.replyTo || undefined, subject, html }),
  }).catch(() => null);
  for (const t0 of to) await db.from("email_log").insert({ kind, to_email: t0, locale, status: r?.ok ? "sent" : "error", ref, error: r && !r.ok ? `http ${r.status}` : null }).then(() => {}, () => {});
  return !!r?.ok;
}
const shell = (kicker: string, h: string, sub: string, p: string, url: string, b: string, extra = "") => `<div style="background:#120d1a;padding:32px 16px;font-family:Georgia,serif"><div style="max-width:560px;margin:0 auto;background:#1c1424;border:1px solid #3a2a44;border-radius:18px;padding:32px;color:#f3e9dc"><p style="letter-spacing:.3em;text-transform:uppercase;color:#c9a45c;font:11px Arial,sans-serif;margin:0 0 12px">${esc(kicker)}</p><h1 style="font-size:26px;line-height:1.2;margin:0 0 12px">${esc(h)}</h1>${sub ? `<p style="font-size:18px;color:#e6c98c;margin:0 0 16px">${esc(sub)}</p>` : ""}<p style="font-size:15px;line-height:1.6;color:#d9cfe3;margin:0 0 24px">${esc(p)}</p>${extra}<a href="${url}" style="display:inline-block;background:#c9a45c;color:#1c1424;text-decoration:none;padding:12px 22px;border-radius:999px;font:bold 14px Arial,sans-serif">${esc(b)}</a></div></div>`;
const fake = (e: string | null) => !e || /@test\.houseofvenus\.pl$|\.(test|invalid|example)$/i.test(e);

/** The buyer: e-mail (if allowed) and a notification in the account / app bell. */
async function tellUser(o: Order, kind: MailKind, title: string, mail = true) {
  const href = `/account/reports/${o.id}`;
  if (o.user_id) await db.from("notifications").insert({ user_id: o.user_id, kind: `gen_${kind}`, title: NOTE[kind], body: NOTE_BODY[kind], href, icon: kind === "ready" ? "reading" : kind === "retry" ? "clock" : "bell" }).then(() => {}, () => {});
  if (!mail || fake(o.email)) return;
  const m = MAIL[o.lang]?.[kind] ?? MAIL.pl![kind];
  await resend([o.email!], `${m.s}: ${title}`, shell("House of Venus", m.h, title, m.p, `${SITE}/${o.lang}${href}`, m.b), `gen_${kind}`, `gen:${o.id}`, o.lang);
}

/** The admins: notification + e-mail with what happened and a link to the terminal. */
async function tellAdmins(o: Order, what: "stuck" | "failed" | "refund_due", title: string, rec: Recovery, lines: string[]) {
  const head = { stuck: "Un report non riesce a essere scritto", failed: "Un report non è stato scritto (fine dei tentativi)", refund_due: "Rimborso da fare per un report" }[what];
  const href = `/admin/reports?g=problems&o=${o.id}`;
  const { data: admins } = await db.rpc("gen_admin_targets");
  const list = (admins ?? []) as { user_id: string; email: string }[];
  for (const a of list) await db.from("notifications").insert({ user_id: a.user_id, kind: `gen_admin_${what}`, title: { pl: head, en: head, it: head }, body: { pl: `#${o.number} · ${title}`, en: `#${o.number} · ${title}`, it: `#${o.number} · ${title}` }, href, icon: "shield" }).then(() => {}, () => {});
  const to = rec.adminEmails.split(/[,;\s]+/).map((x) => x.trim()).filter((x) => /@/.test(x));
  const dest = to.length ? to : list.map((a) => a.email);
  const extra = `<pre style="white-space:pre-wrap;background:#0c0910;border:1px solid #3a2a44;border-radius:10px;padding:12px;color:#cfc3dc;font:12px/1.5 Menlo,monospace;margin:0 0 20px">${esc(lines.join("\n").slice(0, 3500))}</pre>`;
  const p = `#${o.number} · ${o.product} · ${o.email ?? "—"} · ${o.is_test ? "TEST" : "cliente"}. ${what === "refund_due" ? "È stato pagato con bonifico / BLIK: fai il rimborso e segnalo come fatto in Admin." : "L'app continua a riprovare da sola secondo le regole di recupero."}`;
  await resend(dest, `[House of Venus] ${head} · #${o.number}`, shell("Admin · AI", head, title, p, `${SITE}/it${href}`, "Apri il terminale", extra), `gen_admin_${what}`, `gen:${o.id}`, "it");
}

async function lastLines(id: string) {
  const { data } = await db.from("gen_events").select("at,level,step,model,msg").eq("order_id", id).order("at", { ascending: false }).limit(14);
  return ((data ?? []) as { at: string; level: string; step: string; model: string | null; msg: string | null }[]).reverse().map((e) => `${e.at.slice(11, 19)} ${e.level.toUpperCase().padEnd(5)} ${e.step}${e.model ? ` [${e.model}]` : ""} ${e.msg ?? ""}`);
}

/** One writer: goes on from the model where the last one stopped, inside its time budget. */
async function run(o: Order, p: Product, ai: Awaited<ReturnType<typeof cfg>>["ai"], gen: Awaited<ReturnType<typeof cfg>>["gen"], opt: { only?: string; reason?: string } = {}) {
  const rec = recoveryOf(gen);
  const deadline = Date.now() + rec.budget * 1000;
  const jkind = `gen:${o.product}`;
  const name = String(o.gift?.to || o.input.name || o.input.brand || o.input.surname || "").slice(0, 60);
  const title = `${t(p.title, o.lang) || o.product}${name ? ` · ${name}` : ""}`;
  await ev(o.id, jkind, "info", "start", { msg: `writer ${o.tries} · pass ${o.rounds + 1}/${rec.rounds} · from model ${o.chain_pos + 1}${opt.reason ? ` · ${opt.reason}` : ""}${opt.only ? ` · only ${opt.only}` : ""}`, detail: { budget: rec.budget, lang: o.lang, test: o.is_test } });
  const r = await write(p, o.product, o, o.user_id ? `u:${o.user_id}` : "gen", o.user_id, ai, opt.only, gen.policy, { id: o.id, from: opt.only ? 0 : o.chain_pos, deadline, first: rec.first, modelWait: rec.modelWait }, gen.prompts) as WriteOut;
  const now = new Date().toISOString();
  if (r.ok) {
    await db.from("gen_orders").update({ status: "ready", title, body: r.text, model: r.model, error: null, ready_at: now, updated_at: now, next_at: null, cur_model: null, chain_pos: 0, refund_due: false, body_ai: null, edited_at: null, resolved_at: o.alerted_at || o.warned_at ? now : null }).eq("id", o.id);
    await ev(o.id, jkind, "ok", "ready", { model: r.model, msg: "saved, buyer told" });
    if (p.email !== false) await tellUser(o, "ready", title).catch(() => {});
    return;
  }
  if (r.timeUp) {
    // Out of time but models are left: the next writer starts in a minute from model r.next.
    await db.from("gen_orders").update({ status: "retry", chain_pos: r.next ?? 0, next_at: now, error: r.error, updated_at: now, cur_model: null }).eq("id", o.id);
    await ev(o.id, jkind, "warn", "continue", { msg: `time budget used (${rec.budget} s): the next writer goes on from model ${(r.next ?? 0) + 1}${rec.chainNow ? " · starting it now" : ""}` });
    // Hand over at once instead of waiting for the minute clock (about 50 s saved per writer).
    if (rec.chainNow) {
      const { data: k } = await db.rpc("mail_secret", { p_name: "hov_mail_key" });
      if (k) await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/hov-gen`, { method: "POST", headers: { "Content-Type": "application/json", "x-hov-key": String(k) }, body: JSON.stringify({ op: "sweep" }), signal: AbortSignal.timeout(8000) }).catch(() => {});
    }
    return;
  }
  await afterPass(o, title, r.error, rec, jkind);
}

/** The whole chain failed once: wait and try again, tell who needs to know, refund at the end. */
async function afterPass(o: Order, title: string, error: string, rec: Recovery, jkind: string) {
  const rounds = o.rounds + 1;
  const now = new Date();
  const lines = await lastLines(o.id);
  if (rounds < rec.rounds) {
    const wait = rec.backoff[Math.min(rounds - 1, rec.backoff.length - 1)]!;
    const next = new Date(now.getTime() + wait * 60_000).toISOString();
    await db.from("gen_orders").update({ status: "retry", rounds, chain_pos: 0, next_at: next, error, updated_at: now.toISOString(), cur_model: null }).eq("id", o.id);
    await ev(o.id, jkind, "warn", "wait", { msg: `pass ${rounds}/${rec.rounds} failed: next try in ${wait} min (${next.slice(11, 16)} UTC)` });
    if (rec.warnUser > 0 && rounds >= rec.warnUser && !o.warned_at) {
      await db.from("gen_orders").update({ warned_at: now.toISOString() }).eq("id", o.id);
      await tellUser(o, "retry", title, rec.mailUser).catch(() => {});
      await ev(o.id, jkind, "info", "told-user", { msg: "buyer told: it takes longer, we try again" });
    }
    if (rec.alertAdmin > 0 && rounds >= rec.alertAdmin && !o.alerted_at) {
      await db.from("gen_orders").update({ alerted_at: now.toISOString() }).eq("id", o.id);
      await tellAdmins(o, "stuck", title, rec, lines).catch(() => {});
      await ev(o.id, jkind, "info", "told-admin", { msg: "admins alerted (notification + e-mail)" });
    }
    return;
  }
  // The last pass failed.
  await db.from("gen_orders").update({ status: "failed", rounds, chain_pos: 0, next_at: null, error, updated_at: now.toISOString(), cur_model: null }).eq("id", o.id);
  await ev(o.id, jkind, "error", "gave-up", { msg: `${rounds} passes failed: stopped` });
  const { data: rf } = rec.autoRefund && !o.is_test ? await db.rpc("gen_refund", { p_id: o.id, p_auto: true }) : { data: null };
  const kind = (rf as { kind?: string } | null)?.kind;
  if (kind === "credits") {
    await ev(o.id, jkind, "ok", "refund", { msg: "Venus Point given back automatically" });
    await tellUser(o, "refunded", title, rec.mailUser).catch(() => {});
    await tellAdmins(o, "failed", title, rec, [...lines, "→ Venus Point restituiti in automatico."]).catch(() => {});
  } else if (kind === "money_due") {
    await ev(o.id, jkind, "warn", "refund-due", { msg: "paid with money: refund to do by hand" });
    await tellUser(o, "refund_due", title, rec.mailUser).catch(() => {});
    await tellAdmins(o, "refund_due", title, rec, lines).catch(() => {});
  } else {
    await tellUser(o, "failed", title, rec.mailUser).catch(() => {});
    await tellAdmins(o, "failed", title, rec, lines).catch(() => {});
  }
}

/** Claim an order for one writer (only one at a time) and start it in the background. */
async function start(o: Order, products: Record<string, Product>, ai: Awaited<ReturnType<typeof cfg>>["ai"], gen: Awaited<ReturnType<typeof cfg>>["gen"], opt: { only?: string; reason?: string; reset?: boolean } = {}) {
  const p = products[o.product];
  if (!p) return { ok: false, error: "product" };
  // Ceilings of the spending and the emergency switch (Admin, Control): the report waits its turn and tries again in an hour. The dashboard can always write.
  if (!opt.reset && !opt.only) {
    const { data: cap } = await db.rpc("ai_allow", { p_kind: `gen:${o.product}` });
    if (cap && cap !== "ok") {
      await db.from("gen_orders").update({ status: "retry", next_at: new Date(Date.now() + 3600_000).toISOString(), updated_at: new Date().toISOString() }).eq("id", o.id).eq("status", o.status);
      if (o.status !== "retry") await ev(o.id, `gen:${o.product}`, "warn", "ceiling", { msg: `ceiling of the AI spending (${cap}): it tries again in an hour` });
      return { ok: true, status: "retry" };
    }
  }
  const patch: Record<string, unknown> = { status: "generating", tries: o.tries + 1, updated_at: new Date().toISOString(), next_at: null };
  if (opt.reset) Object.assign(patch, { rounds: 0, chain_pos: 0 });
  const { data: claimed } = await db.from("gen_orders").update(patch).eq("id", o.id).eq("status", o.status).select("*");
  if (!claimed?.length) return { ok: true, status: "generating" };
  const cur = claimed[0] as Order;
  // @ts-ignore EdgeRuntime exists on Supabase
  EdgeRuntime.waitUntil(run(cur, p, ai, gen, opt).catch(async (e) => {
    await ev(o.id, `gen:${o.product}`, "error", "crash", { msg: String(e).slice(0, 300) });
    await db.from("gen_orders").update({ status: "retry", next_at: new Date(Date.now() + 60_000).toISOString(), error: String(e).slice(0, 300), updated_at: new Date().toISOString() }).eq("id", o.id);
  }));
  return { ok: true, status: "generating" };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  await loadKeys(); // keys pasted in the admin (Vault), once a minute
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ ok: false, error: "json" }, 400); }
  const loadAll = async () => {
    const { ai, gen } = await cfg();
    const def = (DEF as { products: Record<string, Product> }).products;
    const products: Record<string, Product> = {};
    for (const k of new Set([...Object.keys(def), ...Object.keys(gen.products ?? {})])) products[k] = { ...(def[k] ?? {}), ...((gen.products ?? {})[k] ?? {}) };
    return { ai, gen, products };
  };

  // The database clock (every minute): start what is due. Header x-hov-key = Vault hov_mail_key.
  const hov = req.headers.get("x-hov-key");
  if (hov) {
    const { data: key } = await db.rpc("mail_secret", { p_name: "hov_mail_key" });
    if (!key || hov !== key) return json({ ok: false, error: "key" }, 401);
    if (body.op !== "sweep") return json({ ok: false, error: "op" }, 400);
    // «AI at work»: rows left by a function that was stopped half way.
    await db.from("ai_live").delete().lt("at", new Date(Date.now() - 600_000).toISOString()).then(() => {}, () => {});
    const { ai, gen, products } = await loadAll();
    if (ai.on === false || gen.on === false) return json({ ok: true, off: true });
    const rec = recoveryOf(gen);
    const nowIso = new Date().toISOString();
    const dead = new Date(Date.now() - Math.max(240, rec.budget + 90) * 1000).toISOString();
    const never = new Date(Date.now() - 120_000).toISOString();
    const [{ data: due }, { data: stopped }, { data: idle }] = await Promise.all([
      db.from("gen_orders").select("*").eq("status", "retry").lte("next_at", nowIso).order("next_at").limit(4),
      db.from("gen_orders").select("*").eq("status", "generating").lt("updated_at", dead).limit(4),
      db.from("gen_orders").select("*").eq("status", "paid").lt("paid_at", never).limit(4),
    ]);
    const started: number[] = [];
    // A writer the server stopped (time limit) while a model was writing: skip that model and go on.
    for (const o of (stopped ?? []) as (Order & { cur_model: string | null })[]) {
      await ev(o.id, `gen:${o.product}`, "warn", "stopped", { model: o.cur_model ?? undefined, msg: "the server stopped the writer (time limit) while this model was writing: going on with the next model" });
      const { data: fixed } = await db.from("gen_orders").update({ status: "retry", chain_pos: o.chain_pos + 1, next_at: nowIso, updated_at: nowIso }).eq("id", o.id).eq("status", "generating").select("*");
      const f = fixed?.[0] as Order | undefined;
      if (!f) continue;
      (due ?? []).push(f);
    }
    for (const o of [...((due ?? []) as Order[]), ...((idle ?? []) as Order[])].slice(0, 6)) {
      const r = await start(o, products, ai, gen, { reason: o.status === "paid" ? "never started" : "automatic retry" });
      if (r.ok) started.push(o.number);
    }
    return json({ ok: true, started });
  }

  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return json({ ok: false, error: "auth" }, 401);
  const user = createClient(URL, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: u } = await user.auth.getUser();
  const uid = u?.user?.id;
  if (!uid) return json({ ok: false, error: "auth" }, 401);
  const { data: staff } = await user.rpc("is_staff");
  const { ai, gen, products } = await loadAll();
  if (ai.on === false || gen.on === false) return json({ ok: false, error: "off" });

  if (body.op === "test") {
    if (!staff) return json({ ok: false, error: "forbidden" }, 403);
    const key = String(body.product ?? "");
    const p = (body.def && typeof body.def === "object" ? body.def : products[key]) as Product | undefined;
    if (!p) return json({ ok: false, error: "product" });
    const lang = ["pl", "en", "it"].includes(String(body.lang)) ? String(body.lang) : "pl";
    const o = { lang, input: (body.input ?? {}) as Record<string, unknown>, voice: String(body.voice ?? "f"), gift: (body.gift ?? null) as Record<string, string> | null };
    const housePol = body.policy && typeof body.policy === "object" ? (body.policy as Partial<GenPolicy>) : gen.policy;
    if (body.show) return json({ ok: true, ...prompts(p, o, "", productPolicy(normalizePolicy(housePol ?? {}), p.policy), body.prompts ?? gen.prompts) });
    if (body.chain) {
      const pol = productPolicy(normalizePolicy(housePol ?? {}), p.policy);
      const subs = Array.isArray(ai.subs) ? ai.subs : [];
      const own = Array.isArray(p.models) ? p.models.filter(Boolean) : [];
      const house = Array.isArray(ai.models?.write) ? ai.models!.write : [];
      const all = [...new Set([...pol.models, ...own, ...house, ...WRITE])];
      const bill = new Map(await Promise.all(all.map(async (m) => [m, await billingOf(m, subs).catch(() => "paid")] as const)));
      const chain = modelChain(pol, { product: own, house, fallback: WRITE }, (m) => bill.get(m) !== "paid", Array.isArray(ai.off) ? ai.off.map(String) : [], (m) => (bill.get(m) === "free" ? 0 : bill.get(m) === "sub" ? 1 : 2));
      return json({ ok: true, chain: chain.map((m) => ({ m, billing: bill.get(m) ?? "paid" })) });
    }
    const r = await write(p, key || "test", o, `u:${uid}`, uid, ai, body.model ? String(body.model) : undefined, housePol, undefined, body.prompts ?? gen.prompts);
    return json(r);
  }

  const id = String(body.id ?? "");
  const { data: row } = await db.from("gen_orders").select("*").eq("id", id).maybeSingle();
  const o = row as Order | null;
  if (!o || (o.user_id !== uid && !staff)) return json({ ok: false, error: "order" });

  if (body.op === "explain") {
    // «Explain it simply» (idea 49): a part of the buyer's own report, said again in plain words. Only text that is in
    // the report, at most 14 a day per report, free or subscription models first.
    if (o.status !== "ready" || !o.body) return json({ ok: false, error: "order" });
    const part = String(body.part ?? "").slice(0, 5000).trim();
    const norm = (x: string) => x.replace(/\s+/g, " ").trim();
    if (part.length < 40 || !norm(o.body).includes(norm(part).slice(0, 300))) return json({ ok: false, error: "part" });
    // Already explained once (owner, 24/12/2026): the saved answer comes back, nothing is written again. It is kept in gen_questions (kind «explain»).
    const mine = o.user_id === uid, saved = mine ? (await db.from("gen_questions").select("id, quote, answer").eq("order_id", o.id).eq("user_id", uid).eq("kind", "explain").eq("status", "ready")).data ?? [] : [];
    const had = saved.find((x) => norm(String(x.quote)).slice(0, 200) === norm(part).slice(0, 200));
    if (had) { await db.from("gen_questions").update({ folded: false }).eq("id", had.id); return json({ ok: true, text: had.answer, id: had.id, saved: true }); }
    const since = new Date(Date.now() - 86400_000).toISOString();
    const { count } = await db.from("gen_events").select("id", { count: "exact", head: true }).eq("order_id", o.id).eq("step", "explain").eq("level", "ok").gte("at", since);
    if ((count ?? 0) >= 14 && !(staff && (ai as { staffUnlimited?: boolean }).staffUnlimited !== false)) return json({ ok: false, error: "limit" });
    // The switch and the model of «Explain it simply» (Admin › Reports › Look): empty model = like the report.
    if (gen.look?.explain === false) return json({ ok: false, error: "off" });
    const { data: cap } = await db.rpc("ai_allow", { p_kind: `gen:${o.product}:explain` });
    if (cap && cap !== "ok") return json({ ok: false, error: "limit" });
    const lang = (["pl", "en", "it"].includes(o.lang) ? o.lang : "pl") as GenLang;
    const subs = Array.isArray(ai.subs) ? ai.subs : [];
    const own = String(gen.look?.explainModel ?? "").trim();
    const house = Array.isArray(ai.models?.write) ? ai.models!.write.map(fixModel) : [];
    const cands = own ? [fixModel(own)] : [...new Set([...((o as { cur_model?: string | null }).cur_model ? [String((o as { cur_model?: string | null }).cur_model)] : []), ...house, ...WRITE])];
    const bill = new Map(await Promise.all(cands.map(async (m) => [m, await billingOf(m, subs).catch(() => "paid")] as const)));
    const off = Array.isArray(ai.off) ? ai.off.map(String) : [];
    const chain = own ? cands : cands.filter((m) => bill.get(m) !== "paid" && !off.some((x) => m === x || m.startsWith(`${x}:`))).sort((a, b) => (bill.get(a) === "free" ? 0 : 1) - (bill.get(b) === "free" ? 0 : 1));
    for (const model of chain.slice(0, 4)) {
      const t0 = Date.now();
      try {
        const sys = explainSystem(gen.prompts, LANG[lang] ?? "Polish");
        // Thinking models spend part of max_tokens on their reasoning: plenty of room, little thinking; an answer cut at
        // the limit (or not ending a sentence) is never shown, the next model tries.
        let r = await chat(model, { messages: [{ role: "system", content: sys }, { role: "user", content: part }], temperature: 0.5, max_tokens: 6000 }, 40, "nano", Date.now() + 60_000, undefined, { src: "hov-gen", kind: `gen:${o.product}:explain`, uid: o.user_id, order: o.id });
        const cut = () => (r.raw as { choices?: { finish_reason?: string }[] } | null)?.choices?.[0]?.finish_reason === "length";
        if (cut()) r = await chat(model, { messages: [{ role: "system", content: sys }, { role: "user", content: part }], temperature: 0.5, max_tokens: 12000, reasoning_effort: "low" }, 40, "nano", Date.now() + 60_000, undefined, { src: "hov-gen", kind: `gen:${o.product}:explain`, uid: o.user_id, order: o.id });
        const text = fixElision(r.text.replace(/\*\*/g, "").replace(/^#+\s*/gm, "").trim(), lang);
        if (text.length < 200) throw new Error(`short (${text.length} characters${cut() ? ", cut at the token limit" : ""})`);
        if (cut() || !/[.!?…»”")]\s*$/.test(text)) throw new Error("cut: the answer stops in the middle of a sentence");
        const c = await costOf(model, r.tin, r.tout, r.cost, subs).catch(() => null);
        await db.from("vision_calls").insert({ who: `u:${uid}`, user_id: uid, kind: `gen:${o.product}:explain`, model, ms: Date.now() - t0, provider: route(model).p, ok: true, tokens_in: r.tin, tokens_out: r.tout, real_model: r.real, billing: c?.billing ?? null, cost_usd: c?.real ?? null, est_usd: c?.est ?? null }).then(() => {}, () => {});
        const { data: kept } = mine ? await db.from("gen_questions").insert({ order_id: o.id, user_id: uid, kind: "explain", quote: part.slice(0, 3000), question: "", answer: text, status: "ready", credits: 0 }).select("id").maybeSingle() : { data: null };
        await ev(o.id, `gen:${o.product}`, "ok", "explain", { model: r.real || model, ms: Date.now() - t0, msg: `${text.length} characters · ${r.tout ?? "?"} tokens out`, detail: { note: kept?.id ?? null, by: uid, asked: model, provider: route(model).p, billing: c?.billing ?? null, system: sys, part, answer: text, raw: r.text.slice(0, 20000), tokensIn: r.tin, tokensOut: r.tout, cost: c?.real ?? c?.est ?? null } });
        return json({ ok: true, text, id: kept?.id ?? null });
      } catch (e) {
        await ev(o.id, `gen:${o.product}`, "warn", "explain", { model, ms: Date.now() - t0, msg: String((e as Error).message ?? e).slice(0, 160), detail: { by: uid, provider: route(model).p, part } });
      }
    }
    await ev(o.id, `gen:${o.product}`, "error", "explain", { msg: `no model answered (${chain.length} tried)`, detail: { by: uid, part, chain: chain.slice(0, 4) } });
    return json({ ok: false, error: "ai" });
  }

  if (body.op === "generate") {
    const again = !!staff && body.again === true;
    // A writer that died long ago: the sweep would restart it; the page may ask too.
    const stale = o.status === "generating" && Date.now() - new Date(o.updated_at).getTime() > 300_000;
    // The house may write again anything already paid (ready, cancelled, stuck), not what waits for payment or was refunded.
    const houseAgain = again && !["pending", "refunded"].includes(o.status);
    if (!["paid", "failed", "retry"].includes(o.status) && !stale && !houseAgain) return json({ ok: true, status: o.status });
    // The buyer cannot jump the queue of automatic retries; the house can.
    if (o.status === "retry" && !staff && o.next_at && new Date(o.next_at).getTime() > Date.now()) return json({ ok: true, status: "retry" });
    if (o.status === "failed" && !staff) return json({ ok: false, error: "tries" });
    if (again || staff) await ev(o.id, `gen:${o.product}`, "info", "admin", { msg: `asked again from the dashboard${body.model ? ` with ${String(body.model)}` : ""}` });
    return json(await start(o, products, ai, gen, { only: staff && body.model ? String(body.model) : undefined, reason: again ? "asked again from the dashboard" : staff ? "the dashboard" : "the buyer's page", reset: !!staff }));
  }

  if (!staff) return json({ ok: false, error: "forbidden" }, 403);
  const p = products[o.product];
  const name = String(o.gift?.to || o.input.name || o.input.brand || o.input.surname || "").slice(0, 60);
  const title = `${t(p?.title, o.lang) || o.product}${name ? ` · ${name}` : ""}`;
  if (body.op === "notify") {
    const kind = String(body.kind ?? "failed") as MailKind;
    if (!["retry", "refunded", "refund_due", "failed", "ready"].includes(kind)) return json({ ok: false, error: "kind" });
    await tellUser(o, kind, title, true);
    await ev(o.id, `gen:${o.product}`, "info", "told-user", { msg: `sent from the dashboard: «${kind}» to the buyer` });
    return json({ ok: true });
  }
  if (body.op === "refund") {
    const { data: rf, error } = await user.rpc("gen_refund", { p_id: o.id, p_auto: false });
    if (error) return json({ ok: false, error: error.message });
    const kind = (rf as { kind?: string } | null)?.kind;
    await ev(o.id, `gen:${o.product}`, "ok", "refund", { msg: `refund from the dashboard (${kind})` });
    if (kind === "credits" || kind === "money") await tellUser(o, "refunded", title, true);
    return json({ ok: true, kind });
  }
  if (body.op === "resolve") {
    await db.from("gen_orders").update({ resolved_at: new Date().toISOString(), refund_due: body.refund === true ? false : undefined }).eq("id", o.id);
    await ev(o.id, `gen:${o.product}`, "info", "resolved", { msg: "marked as handled in the dashboard" });
    return json({ ok: true });
  }
  return json({ ok: false, error: "op" }, 400);
});
