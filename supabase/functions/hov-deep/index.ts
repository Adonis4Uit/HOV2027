// House of Venus — deep readings of the HOV APP (Supabase Edge Function `hov-deep`, verify_jwt off: it checks the
// member's token itself).
// POST { kind: "matrix"|"compat"|"tarot"|"solar"|"scan"|"tarotplus"|"matrixplus"|"number"|"numberplus", subject?: string,
//        lang: "pl"|"en"|"it", style?: boolean (Couture: read for clothes and style), data: {...} }
//   or { kind: "talk", about: "tarot"|"matrix"|"number", q: string, id?: string (the same conversation), lang, style?, data }
//   → { ok, id, title, body, credits }  or  { ok: false, error: "auth"|"join"|"off"|"limit"|"premium"|"credits"|"closed"|"ai", cost?, credits? }
// The Venus Point are taken on the server by `app_unlock("deep.<kind>", <unique key>)` (Admin › HOV APP › Access ›
// Deep readings; testers and admins free). If every AI model fails, they are given back (ledger reason "refund").
// The reading is saved in `app_deep_readings` (the member reads and deletes her own). Calls are logged in
// `vision_calls` (kind "deep:<kind>"), like the other AI calls of the house.
// Everything is set in Admin › AI › Deep readings (also in Admin › Astro, Num, Matrix & Tarot): site_settings `ai_deep`
// (lib/ai-prompts.ts: prompts, models in order, lengths, limits, diary). The diary: rows of `gen_events` (job "deep:<kind>",
// one id per reading in detail.run) with the messages sent, every call with its tokens, the answer; kept `keep` days.
// The house only (staff): { op: "test", kind, data, lang, style?, q?, cfg?, model?, show?, chain? } writes without points and saves
// nothing in the member's shelf; { op: "clear" } empties the diary.

import { createClient } from "jsr:@supabase/supabase-js@2";
import { venusGuide, venusIn } from "../_shared/guide.ts";
import { brainNotes } from "../_shared/brain.ts";
import { loadKeys, billingOf, chat, costOf, route, type Sub } from "./providers.ts";
import { fixModel, modelChain, normalizePolicy, styleRules } from "../../../apps/web/src/lib/gen-policy.ts";
import { deepPrompts, examplesText, inTrial, normalizeDeep, versionB, DEEP_ABOUT, DEEP_KINDS, type DeepKind } from "../../../apps/web/src/lib/ai-prompts.ts";
import { cleanReport, langCheck, type GenLang } from "../../../apps/web/src/lib/gen-text.ts";
import { delicateOf, delicateRule, normalizeDelicate } from "../../../apps/web/src/lib/delicate.ts";
import { delicateText } from "../../../apps/web/src/lib/delicate-texts.ts";
import { normalizeRules, rulesLine } from "../../../apps/web/src/lib/brain-rules.ts";

const URL = Deno.env.get("SUPABASE_URL")!;
const db = createClient(URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const WRITE = ["gemini:gemini-flash-latest", "ovh:DeepSeek-V4.1-Flash-1017", "pollinations:mistralai/mistral-large-4", "arliai:Qwen3.8-27B", "nano:google/gemma-4-31b-it"];
const LANG: Record<string, string> = { pl: "Polish", en: "English", it: "Italian" };
/** Thinking models count their thoughts in max_tokens: they get room for both. Unused room costs nothing. */
const roomFor = (model: string, max: number) => (/gemini|deepseek|qwen-?3|thinking|-r1|gpt-oss|glm-4\.[5-9]|kimi-k2/i.test(model) ? Math.min(16000, max + 8000) : max);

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
  const [cfg, { data: dset }, { data: staff }] = await Promise.all([aiCfg(), db.from("site_settings").select("value").eq("key", "ai_deep").maybeSingle(), user.rpc("is_staff")]);
  const op = String(body.op ?? "");
  if (op && !staff) return json({ ok: false, error: "forbidden" }, 403);
  if (op === "clear") {
    const { data: gone } = await db.from("gen_events").delete().like("job", "deep:%").select("id");
    return json({ ok: true, n: gone?.length ?? 0 });
  }
  const test = op === "test";
  // A test can try settings that are not saved yet.
  const set0 = normalizeDeep(test && body.cfg && typeof body.cfg === "object" ? body.cfg : dset?.value);
  const kind = (DEEP_KINDS as readonly string[]).includes(String(body.kind)) ? (String(body.kind) as DeepKind) : null;
  if (!kind) return json({ ok: false, error: "kind" }, 400);
  // E12: part of the readings is written by the second version of the instruction; a test chooses which one.
  const variant = (test ? body.variant === "b" : inTrial(set0, kind) && Math.random() * 100 < set0.trial.share) ? "b" : "a", set = variant === "b" ? versionB(set0, kind) : set0;
  const k = set.kinds[kind];
  const lang = ["pl", "en", "it"].includes(String(body.lang)) ? String(body.lang) : "en";
  const subject = String(body.subject ?? "").slice(0, 120);
  const data = JSON.stringify(body.data ?? {}).slice(0, 14000);
  const style = body.style === true, talk = kind === "talk";
  const about = String(body.about ?? "") in DEEP_ABOUT ? String(body.about) : "tarot", question = String(body.q ?? "").trim().slice(0, 400), conv = /^[0-9a-f-]{36}$/.test(String(body.id ?? "")) ? String(body.id) : null;
  if (talk && question.length < 3 && !body.chain) return json({ ok: false, error: "question" }, 400);
  if (cfg.on === false || (!test && !k.on)) return json({ ok: false, error: "off" });

  // A delicate question (health, grief, fear, violence, self-harm; Admin › Astro › Studio of the readings › Delicate questions):
  // with ready words chosen, and always for self-harm, no AI is asked and nothing is paid.
  const { data: extra } = await db.from("site_settings").select("key, value").in("key", ["delicate", "brain_rules"]), own2 = (n: string) => extra?.find((r) => r.key === n)?.value;
  const gentle = normalizeDelicate(own2("delicate")), touchy = delicateOf(talk ? question : `${String((body.data as { question?: unknown } | null)?.question ?? "")} ${subject}`, gentle);
  if (touchy && !test && (touchy === "harm" || gentle.mode !== "ai")) {
    const w = delicateText(touchy, gentle, lang as GenLang), text = [w.text, w.lines.map((x) => `${x.label}: ${x.tel}`).join("\n")].filter(Boolean).join("\n\n");
    return json(talk ? { ok: true, id: conv, answer: text, credits: null, cost: 0 } : { ok: true, id: null, title: subject, body: text, credits: null, cost: 0 });
  }

  // Ceilings of the spending and the emergency switch (Admin, Control): before anything is paid. The reading without AI stays.
  if (!test) { const { data: cap } = await db.rpc("ai_allow", { p_kind: `deep:${kind}` }); if (cap && cap !== "ok") return json({ ok: false, error: "cap", cap }); }

  const key = crypto.randomUUID();
  let charged = 0, credits: number | null = null;
  if (!test) {
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const { count } = talk
      ? await db.from("vision_calls").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("kind", "deep:talk").eq("ok", true).gte("at", since)
      : await db.from("app_deep_readings").select("id", { count: "exact", head: true }).eq("user_id", uid).neq("kind", "talk").gte("created_at", since);
    // The staff have no daily limit (Admin › AI › «Staff without limits», on by default).
    const unlimited = !!staff && (cfg as { staffUnlimited?: boolean }).staffUnlimited !== false;
    if ((count ?? 0) >= (talk ? set.talkDay : set.perDay) && !unlimited) return json({ ok: false, error: "limit" });

    // Pay first (on the server, with the member's own token: app_unlock reads auth.uid()).
    const { data: pay, error: payErr } = await user.rpc("app_unlock", { p_kind: `deep.${kind}`, p_key: key });
    if (payErr) return json({ ok: false, error: payErr.message.includes("join") ? "join" : "pay" });
    const p = (pay ?? {}) as { ok?: boolean; need?: string; cost?: number; credits?: number };
    if (!p.ok) return json({ ok: false, error: p.need === "premium" ? "premium" : p.need === "closed" ? "closed" : "credits", cost: p.cost, credits: p.credits });
    charged = typeof p.cost === "number" && p.cost > 0 ? p.cost : 0;
    credits = p.credits ?? null;
  }

  const { data: prof } = await db.from("app_profiles").select("display_name, birth_date, sun_sign, moon_sign, venus_sign").eq("id", uid).maybeSingle();
  const know = cfg.brain?.on !== false && cfg.brain?.knowledge?.trim() ? `\nAbout House of Venus:\n${cfg.brain.knowledge.trim().slice(0, 2000)}` : "";
  const vs = venusIn({ venus_sign: prof?.venus_sign }) ?? venusIn(data);
  const [guide, notes] = await Promise.all([vs && !talk ? venusGuide(vs) : "", brainNotes(body.data ?? {}, lang, style, talk ? 2400 : 3600)]);
  // A conversation keeps its thread: the row holds the questions and the answers so far.
  const { data: past } = talk && conv && !test ? await db.from("app_deep_readings").select("id, body").eq("id", conv).eq("user_id", uid).eq("kind", "talk").maybeSingle() : { data: null };
  const member = JSON.stringify({ name: prof?.display_name ?? null, born: prof?.birth_date ?? null, sun: prof?.sun_sign ?? null, moon: prof?.moon_sign ?? null, venus: prof?.venus_sign ?? null });
  const { system, prompt } = deepPrompts(set, { kind, language: LANG[lang] ?? "English", style, about, subject, member, data, question, past: past?.body ? String(past.body).slice(-5000) : "" });

  const off = Array.isArray(cfg.off) ? cfg.off.map(String) : [];
  const subs = Array.isArray(cfg.subs) ? cfg.subs : [];
  // The house writing rules (Admin › Reports › AI rules): style, language, cleaning, and the models when none is chosen here.
  const { data: gs } = await db.from("site_settings").select("value").eq("key", "ai_gen").maybeSingle();
  const pol = normalizePolicy((gs?.value as { policy?: unknown } | null)?.policy ?? {});
  const house = Array.isArray(cfg.models?.write) ? cfg.models!.write : [];
  const own = (k.models.length ? k.models : set.models).map(fixModel);
  const all = [...new Set([...own, ...pol.models, ...house, ...WRITE])];
  const bill = new Map(await Promise.all(all.map(async (m) => [m, await billingOf(m, subs).catch(() => "paid")] as const)));
  const rest = modelChain(pol, { product: [], house, fallback: WRITE }, (m) => bill.get(m) !== "paid", off, (m) => (bill.get(m) === "free" ? 0 : bill.get(m) === "sub" ? 1 : 2)).map(fixModel);
  // The models chosen for the readings come first, exactly in that order; then the ones of the house, as a reserve.
  const mine = own.filter((m) => !off.includes(m.slice(0, m.indexOf(":"))));
  const chain = test && body.model ? [fixModel(String(body.model))] : [...new Set([...mine, ...(mine.length && !pol.fallback ? [] : rest)])];
  // E13: the good examples of this reading and language, chosen in the dashboard. A few more than needed are read, so they change from time to time.
  const { data: good } = set.examples.on && !talk ? await db.from("ai_examples").select("body").eq("on_air", true).eq("lang", lang).in("kind", [kind, kind.replace("plus", "")]).order("created_at", { ascending: false }).limit(12) : { data: null };
  const shown = [...((good ?? []) as { body: string }[])].sort(() => Math.random() - 0.5).slice(0, set.examples.n);
  const sys2 = system + know + guide + notes + examplesText(shown) + "\n" + styleRules(pol, LANG[lang] ?? "English") + rulesLine(normalizeRules(own2("brain_rules")), lang as GenLang) + (touchy ? delicateRule(touchy) : "");
  if (body.show) return json({ ok: true, system: sys2, prompt });
  if (body.chain) return json({ ok: true, chain: chain.map((m) => ({ m, billing: bill.get(m) ?? "paid" })) });

  // The member waits for the answer: stay well inside the server time limit, so the refund below always runs.
  const deadline = Date.now() + 115_000, start = Date.now();
  const job = `deep:${kind}`;
  /** One line of the diary (Admin › AI › Deep readings). With the diary off only what went wrong is written. */
  const ev = (level: string, step: string, x: { model?: string; ms?: number; msg?: string; detail?: Record<string, unknown> } = {}) => (!set.log && level !== "error" ? Promise.resolve() : db.from("gen_events").insert({ job, level, step, model: x.model ?? null, ms: x.ms ?? null, msg: x.msg?.slice(0, 600) ?? null, detail: { run: key, user: uid, ...(test ? { test: true } : {}), ...(set.log ? x.detail ?? {} : {}) } }).then(() => {}, () => {}));
  await ev("info", "chain", { msg: chain.map((m, i) => `${i + 1}. ${m} (${bill.get(m) ?? "?"})`).join(" · "), detail: { variant, examples: shown.length, chain: chain.map((m) => ({ m, billing: bill.get(m) ?? "paid" })), lang, style, about, subject: subject || (talk ? question.slice(0, 90) : ""), words: k.words, minChars: k.minChars, maxTokens: k.maxTokens, temperature: k.temperature, charged, system: sys2.slice(0, 20000), prompt: prompt.slice(0, 24000) } });
  // Old lines go away by themselves.
  void db.from("gen_events").delete().like("job", "deep:%").lt("at", new Date(Date.now() - set.keep * 86_400_000).toISOString()).then(() => {}, () => {});

  const errors: string[] = [];
  /** A text that was only not perfect (cut at the limit, or in a mixed language): better than nothing when no other model answers. */
  let spare: { text: string; model: string; real: string } | null = null;
  const done = async (text: string, real: string) => {
    if (test) return json({ ok: true, run: key, title: subject, body: text, model: real, ms: Date.now() - start });
    if (talk) {
      const clean = text.replace(/^#+\s*/gm, ""), said = `## ${question}\n\n${clean}`;
      const { data: row } = past
        ? await db.from("app_deep_readings").update({ body: `${past.body}\n\n${said}`.slice(-60_000) }).eq("id", past.id).select("id").single()
        : await db.from("app_deep_readings").insert({ user_id: uid, kind, subject: subject || about, lang, title: subject || question.slice(0, 90), body: said, model: real, cost: charged }).select("id").single();
      return json({ ok: true, id: row?.id ?? null, answer: clean, credits, cost: charged });
    }
    const first = text.split("\n").find((l) => l.trim() && !l.startsWith("## ")) ?? "";
    const title = subject || first.slice(0, 90);
    const rec = { user_id: uid, kind, subject, lang, title, body: text, model: real, cost: charged }, first1 = await db.from("app_deep_readings").insert({ ...rec, variant }).select("id").single();
    // Before migration n88_reader_desk there is no column «variant»: the reading is saved all the same, without the stars.
    const row = first1.error ? (await db.from("app_deep_readings").insert(rec).select("id").single()).data : first1.data;
    return json({ ok: true, id: row?.id ?? null, rate: !first1.error, title, body: text, credits, cost: charged });
  };
  for (const [i, model] of chain.entries()) {
    const t0 = Date.now();
    if (deadline - t0 < 25_000) { errors.push(`${model}: no time left`); await ev("warn", "stopped", { model, msg: "no time left for another model" }); break; }
    const mo = pol.opts?.[model] ?? {}, max = mo.maxTokens ?? roomFor(model, k.maxTokens), temperature = mo.temperature ?? k.temperature, wait = Math.min(mo.timeout ?? 80, 80);
    const sentEst = Math.round((sys2.length + prompt.length) / 4);
    await ev("info", "try", { model, msg: `${i + 1}/${chain.length} · ${route(model).p} · ${bill.get(model) ?? "?"} · temp ${temperature} · max_tokens ${max}${mo.reasoning ? ` · thinking ${mo.reasoning}` : ""} · wait ${Math.round(Math.min(wait, (deadline - t0) / 1000))} s · ~${sentEst} tokens sent`, detail: { tokensInEst: sentEst, max_tokens: max } });
    const pass: Record<string, unknown> = { n: 1, why: "first", max, sentEst, sent: null, out: null, think: null, total: null, finish: null, chars: null, ms: 0, kept: false, error: null, cost: null };
    try {
      const r = await chat(model, { messages: [{ role: "system", content: sys2 }, { role: "user", content: prompt }], temperature, max_tokens: max, ...(mo.reasoning ? { reasoning_effort: mo.reasoning } : {}) }, wait, "nano", deadline, { src: "hov-deep", kind: job, uid });
      const raw = (r.raw as { usage?: { total_tokens?: number; completion_tokens_details?: { reasoning_tokens?: number } }; choices?: { finish_reason?: string; message?: { reasoning?: string; reasoning_content?: string } }[] } | null) ?? {}, c0 = raw.choices?.[0], total = Number(raw.usage?.total_tokens) || null;
      Object.assign(pass, { sent: r.tin, out: r.tout, total, finish: c0?.finish_reason ?? null, chars: r.text.length, ms: Date.now() - t0, cost: r.cost ?? null });
      pass.think = Number(raw.usage?.completion_tokens_details?.reasoning_tokens) || (total && r.tin != null && r.tout != null && total - r.tin - r.tout > 0 ? total - r.tin - r.tout : null);
      const c = await costOf(model, r.tin, r.tout, r.cost, subs).catch(() => null);
      const text = pol.clean ? cleanReport(r.text) : r.text.replace(/\r/g, "").replace(/^```[a-z]*\n?|```$/g, "").trim();
      const last = i === chain.length - 1;
      if (text.length < k.minChars) throw new Error(`short (${text.length} of at least ${k.minChars} characters)`);
      // Cut at the token limit, or in another language: the next model tries; this text is kept aside, in case nobody else answers.
      if (c0?.finish_reason === "length") { spare ??= { text, model, real: r.real || model }; if (!last) throw new Error(`cut at ${max} tokens`); }
      if (pol.langCheck && !langCheck(text, lang as GenLang).ok) { spare ??= { text, model, real: r.real || model }; if (!last) throw new Error("language"); }
      pass.kept = true;
      await db.from("vision_calls").insert({ who: `u:${uid}`, user_id: uid, kind: job, model, ok: true, ms: Date.now() - t0, tokens_in: r.tin, tokens_out: r.tout, provider: route(model).p, real_model: r.real, billing: c?.billing ?? null, cost_usd: c?.real ?? null, est_usd: c?.est ?? null }).then(() => {}, () => {});
      await ev("ok", "written", { model: r.real || model, ms: Date.now() - t0, msg: `${text.length} characters · ${r.tout ?? "?"} tokens out${c?.real != null ? ` · $${c.real.toFixed(4)}` : ""}`, detail: { asked: model, tokensIn: r.tin, tokensOut: r.tout, thinkingTokens: pass.think, passes: [pass], finish: c0?.finish_reason ?? null, cost: c?.real ?? c?.est ?? null, billing: c?.billing ?? null, final: text.length, raw: r.text.slice(0, 40000), thinking: String(c0?.message?.reasoning_content ?? c0?.message?.reasoning ?? "").slice(0, 20000) } });
      return await done(text, r.real || model);
    } catch (e) {
      const msg = (e instanceof Error ? e.message : "error").slice(0, 200);
      errors.push(`${model}: ${msg}`);
      pass.error = msg; pass.ms = Date.now() - t0;
      await db.from("vision_calls").insert({ who: `u:${uid}`, user_id: uid, kind: job, model, ok: false, ms: Date.now() - t0, error: msg, provider: route(model).p }).then(() => {}, () => {});
      await ev("error", "failed", { model, ms: Date.now() - t0, msg, detail: { passes: [pass] } });
    }
  }
  if (spare) {
    await ev("warn", "written", { model: spare.real, ms: Date.now() - start, msg: `${spare.text.length} characters · the best text there was (no other model answered)`, detail: { asked: spare.model, final: spare.text.length, raw: spare.text.slice(0, 40000), passes: [] } });
    return await done(spare.text, spare.real);
  }
  await ev("error", "gave-up", { msg: `every model failed${charged > 0 ? `; ${charged} Venus Point given back` : ""}: ${errors.join(" · ").slice(0, 400)}` });
  if (test) return json({ ok: false, run: key, error: errors.join(" · ").slice(0, 600) || "no model" });
  // Every model failed: the Venus Point go back, the member and the admins are told (Admin › AI reports › Problems).
  if (charged > 0) await db.rpc("app_deep_refund", { p_user: uid, p_n: charged, p_ref: `refund:deep.${kind}:${key}` });
  if (charged > 0) await db.from("notifications").insert({ user_id: uid, kind: "deep_refunded", href: "/hovapp", icon: "bell",
    title: { pl: "Zwróciliśmy Twoje Venus Point", en: "Your Venus Point are back", it: "Ti abbiamo restituito i Venus Point" },
    body: { pl: `Odczyt się nie udał, więc ${charged} Venus Point wróciło na Twoje konto. Spróbuj ponownie za chwilę.`, en: `The reading did not work, so ${charged} Venus Point are back in your account. Try again in a moment.`, it: `La lettura non è riuscita: ${charged} Venus Point sono tornati nel tuo account. Riprova tra poco.` } }).then(() => {}, () => {});
  const { data: admins } = await db.rpc("gen_admin_targets");
  for (const a of (admins ?? []) as { user_id: string }[]) await db.from("notifications").insert({ user_id: a.user_id, kind: "gen_admin_deep", href: "/admin/ai?tab=deep", icon: "shield",
    title: { pl: "Głęboki odczyt nie powiódł się", en: "A deep reading failed", it: "Una lettura profonda non è riuscita" },
    body: { pl: `${kind}: wszystkie modele zawiodły`, en: `${kind}: every model failed`, it: `${kind}: tutti i modelli hanno fallito` } }).then(() => {}, () => {});
  return json({ ok: false, error: "ai", refunded: charged });
});
