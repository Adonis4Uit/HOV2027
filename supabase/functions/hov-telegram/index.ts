// House of Venus notices for the team on Telegram (Supabase Edge Function `hov-telegram`, verify_jwt off: it checks callers itself).
//
//  GET                          → { on, ready, bot, hooked }: is there a bot, what is it called, does Telegram answer it.
//  POST { op: "send", ids }     ← the database (trigger telegram_send on `notifications`, header x-hov-key): new notices of the team.
//  POST { op: "setup" }         ← an administrator («Get the bot ready»): tells Telegram where to write and which commands exist.
//  POST { op: "test" }          ← a member of the team («Try it now»): one message in her own chat.
//  POST (from Telegram)         ← /start CODE links the chat, /waiting, /pause, /resume, /stop. Known by a secret only Telegram and this function have.
//
// The token of the bot lives only in the secrets of the functions (TELEGRAM_BOT_TOKEN): never in the code, never in a setting, never in a log.
// Messages say what happened and open the right page. Names and questions of clients stay out of Telegram unless «detail» is on in the setting `telegram`.
import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const TOKEN = (Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "").trim(), SITE = "https://houseofvenus.pl", HERE = `${Deno.env.get("SUPABASE_URL")}/functions/v1/hov-telegram`;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });

type L = "pl" | "en" | "it";
type T3 = Partial<Record<L, string>>;
type Linked = { user_id: string; chat: number; lang: L; active: boolean };
type Person = { id: string; role: string; desks: string[] | null; blocked: boolean | null; full_name: string | null };

const lang = (x: unknown): L => (x === "en" || x === "it" ? x : "pl");
const say = (o: T3 | null | undefined, l: L) => (o && (o[l] || o.pl || o.en || o.it)) || "";
const page = (l: L, href: string | null) => (href && /^https:\/\//.test(href) ? href : `${SITE}/${l}${href && href.startsWith("/") ? href : "/desk"}`);

const TX: Record<string, Record<L, string>> = {
  open: { pl: "Otwórz", en: "Open", it: "Apri" },
  sit: { pl: "Usiądź przy stole", en: "Sit at the table", it: "Siediti al tavolo" },
  linked: { pl: "Gotowe, {n}. Tutaj dostaniesz powiadomienia zespołu House of Venus.\n\n/waiting kto czeka teraz\n/pause przerwa\n/resume włącz z powrotem\n/stop odłącz ten czat", en: "Done, {n}. The notices for the House of Venus team will arrive here.\n\n/waiting who is waiting now\n/pause take a break\n/resume switch them on again\n/stop disconnect this chat", it: "Fatto, {n}. Gli avvisi per il team di House of Venus arrivano qui.\n\n/waiting chi aspetta adesso\n/pause fai una pausa\n/resume riattiva gli avvisi\n/stop scollega questa chat" },
  old: { pl: "Ten link już wygasł. Wróć do panelu i naciśnij «Połącz Telegram» jeszcze raz.", en: "This link has expired. Go back to the panel and press «Connect Telegram» again.", it: "Questo link è scaduto. Torna nel pannello e premi di nuovo «Collega Telegram»." },
  who: { pl: "To bot dla zespołu House of Venus. Połączysz go w swoim panelu, przyciskiem «Połącz Telegram».", en: "This bot is for the House of Venus team. You connect it from your panel, with the button «Connect Telegram».", it: "Questo bot è per il team di House of Venus. Si collega dal tuo pannello, con il pulsante «Collega Telegram»." },
  stop: { pl: "Odłączone. Nic więcej tu nie przyjdzie.", en: "Disconnected. Nothing else will arrive here.", it: "Scollegato. Qui non arriva più nulla." },
  pause: { pl: "Przerwa. Napisz /resume, gdy zechcesz wrócić.", en: "Paused. Write /resume when you want them back.", it: "In pausa. Scrivi /resume quando li vuoi di nuovo." },
  resume: { pl: "Powiadomienia są znowu włączone.", en: "The notices are on again.", it: "Gli avvisi sono di nuovo attivi." },
  none: { pl: "Teraz nikt nie czeka.", en: "Nobody is waiting now.", it: "Adesso non aspetta nessuno." },
  waiting: { pl: "Czekają teraz: {n}", en: "Waiting now: {n}", it: "In attesa adesso: {n}" },
  asks: { pl: "Prośby o termin: {n}", en: "Requests for a time: {n}", it: "Richieste di appuntamento: {n}" },
  noread: { pl: "Ta lista jest dla osób, które czytają karty.", en: "This list is for the people who read the cards.", it: "Questo elenco è per chi legge le carte." },
  test: { pl: "Działa! Tak będą wyglądać powiadomienia House of Venus.", en: "It works! This is how the House of Venus notices will look.", it: "Funziona! Così arrivano gli avvisi di House of Venus." },
};
const CMDS: Record<L, [string, string][]> = {
  pl: [["waiting", "Kto czeka teraz przy stole"], ["pause", "Wstrzymaj powiadomienia"], ["resume", "Włącz je z powrotem"], ["stop", "Odłącz ten czat"]],
  en: [["waiting", "Who is waiting at the table"], ["pause", "Pause the notices"], ["resume", "Switch them on again"], ["stop", "Disconnect this chat"]],
  it: [["waiting", "Chi aspetta adesso al tavolo"], ["pause", "Metti in pausa gli avvisi"], ["resume", "Riattivali"], ["stop", "Scollega questa chat"]],
};
const ABOUT: Record<L, string> = { pl: "Powiadomienia dla zespołu House of Venus.", en: "Notices for the House of Venus team.", it: "Avvisi per il team di House of Venus." };

type Reply<T> = { ok: boolean; result?: T; error_code?: number; description?: string; parameters?: { retry_after?: number } };
/** One call to Telegram. The address holds the token, so a network error is never passed on as it is. */
async function tg<T = unknown>(method: string, body: unknown = {}): Promise<Reply<T>> {
  try {
    const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(9000) });
    return (await r.json()) as Reply<T>;
  } catch {
    return { ok: false, error_code: 0, description: "no_answer" };
  }
}

/** What Telegram writes in its header: made from the token, so there is nothing more to keep. */
let sealed: string | null = null;
async function seal() {
  if (!sealed) { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`hov-telegram:${TOKEN}`)); sealed = [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
  return sealed;
}
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

let caller: string | null = null;
async function fromDatabase(req: Request) {
  const got = req.headers.get("x-hov-key");
  if (!got) return false;
  caller ??= Deno.env.get("HOV_MAIL_KEY") ?? ((await db.rpc("mail_secret", { p_name: "hov_mail_key" })).data as string | null);
  return !!caller && same(got, caller);
}

async function setting() {
  const { data } = await db.from("site_settings").select("value").eq("key", "telegram").maybeSingle(), v = (data?.value ?? {}) as { on?: boolean; detail?: boolean };
  return { on: v.on !== false, detail: v.detail === true };
}
const PERSON = "id, role, desks, blocked, full_name";
const inTeam = (p?: Person | null) => !!p && !p.blocked && (p.role !== "customer" || !!p.desks?.length);
const person = async (id: string) => (await db.from("profiles").select(PERSON).eq("id", id).maybeSingle()).data as Person | null;
async function signedIn(req: Request) {
  const { data } = await db.auth.getUser((req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, ""));
  const p = data?.user ? await person(data.user.id) : null;
  return inTeam(p) ? p : null;
}

const button = (text: string, url: string) => ({ inline_keyboard: [[{ text, url }]] });
const message = (chat: number, text: string, more: Record<string, unknown> = {}) => tg("sendMessage", { chat_id: chat, text: text.slice(0, 3900), link_preview_options: { is_disabled: true }, ...more });

/** true = arrived. A person who closed the bot is no longer written to; when Telegram asks to wait, it waits once. */
async function deliver(s: Linked, text: string, url: string, label: string) {
  let r = await message(s.chat, text, { reply_markup: button(label, url) });
  const wait = r.parameters?.retry_after;
  if (!r.ok && wait && wait <= 5) { await new Promise((ok) => setTimeout(ok, wait * 1000)); r = await message(s.chat, text, { reply_markup: button(label, url) }); }
  if (!r.ok) console.log("telegram", s.user_id, r.error_code, r.description);
  if (r.error_code === 403) await db.from("staff_telegram").update({ active: false }).eq("user_id", s.user_id);
  return r.ok;
}

async function send(ids: number[]) {
  const cfg = await setting();
  if (!cfg.on || !ids.length) return { sent: 0 };
  const { data: rows } = await db.from("notifications").select("id, user_id, title, body, href").in("id", ids.slice(0, 200)).eq("kind", "staff");
  const lines = (rows ?? []) as { id: number; user_id: string; title: T3 | null; body: T3 | null; href: string | null }[];
  if (!lines.length) return { sent: 0 };
  const who = [...new Set(lines.map((x) => x.user_id))];
  const [{ data: links }, { data: people }] = await Promise.all([db.from("staff_telegram").select("user_id, chat, lang, active").in("user_id", who).eq("active", true), db.from("profiles").select(PERSON).in("id", who)]);
  // Whoever has left the team, or is blocked, is disconnected here.
  const team = new Set(((people ?? []) as Person[]).filter(inTeam).map((p) => p.id)), gone = ((links ?? []) as Linked[]).filter((s) => !team.has(s.user_id));
  if (gone.length) await db.from("staff_telegram").delete().in("user_id", gone.map((s) => s.user_id));
  let sent = 0;
  for (const s of ((links ?? []) as Linked[]).filter((x) => team.has(x.user_id))) for (const n of lines.filter((x) => x.user_id === s.user_id)) {
    const l = lang(s.lang), more = cfg.detail ? say(n.body, l) : "";
    if (await deliver(s, [say(n.title, l) || "House of Venus", more].filter(Boolean).join("\n"), page(l, n.href), /\/desk\/reader\/live\?t=/.test(n.href ?? "") ? TX.sit[l] : TX.open[l])) sent++;
  }
  return { sent };
}

async function setup() {
  const done = await tg("setWebhook", { url: HERE, secret_token: await seal(), allowed_updates: ["message"], drop_pending_updates: true, max_connections: 5 });
  if (!done.ok) return { ok: false, error: done.error_code === 401 || done.error_code === 404 ? "token" : "telegram" };
  await Promise.all((["pl", "en", "it"] as const).flatMap((l) => {
    const commands = CMDS[l].map(([command, description]) => ({ command, description })), code = l === "pl" ? {} : { language_code: l };
    return [tg("setMyCommands", { commands, ...code }), tg("setMyShortDescription", { short_description: ABOUT[l], ...code }), tg("setMyDescription", { description: `${ABOUT[l]} ${TX.who[l]}`.slice(0, 512), ...code })];
  }));
  return { ok: true };
}

let known: { bot: string; until: number } | null = null, hooked = false;
async function state() {
  const { on } = await setting();
  if (!TOKEN) return { on, ready: false, bot: null, hooked: false };
  if (!known || known.until < Date.now()) { const me = await tg<{ username: string }>("getMe"); known = me.ok && me.result ? { bot: me.result.username, until: Date.now() + 600_000 } : null; }
  if (!known) return { on, ready: false, bot: null, hooked: false, wrong: true };
  hooked ||= (await tg<{ url: string }>("getWebhookInfo")).result?.url === HERE;
  return { on, ready: true, bot: known.bot, hooked };
}

type Update = { message?: { text?: string; chat?: { id: number; type: string }; from?: { first_name?: string; username?: string; language_code?: string } } };
async function heard(u: Update) {
  const m = u.message, chat = m?.chat;
  if (!chat || chat.type !== "private" || typeof m?.text !== "string") return;
  const { data } = await db.from("staff_telegram").select("user_id, chat, lang, active").eq("chat", chat.id), mine = (data ?? []) as Linked[];
  const l = mine[0] ? lang(mine[0].lang) : lang((m.from?.language_code ?? "").slice(0, 2)), [, cmd = "", arg = ""] = /^\/(\w+)(?:@\w+)?(?:\s+(\S+))?/.exec(m.text.trim()) ?? [];
  if (cmd === "start" && arg) {
    // Taken and used up in one step: a code never opens twice.
    const { data: c } = await db.from("telegram_codes").delete().eq("code", arg.slice(0, 64)).gt("until", new Date().toISOString()).select("user_id, lang").maybeSingle();
    const p = c ? await person(c.user_id as string) : null;
    if (!c || !inTeam(p)) return void (await message(chat.id, TX.old[l]));
    const g = lang(c.lang), name = (m.from?.username ? `@${m.from.username}` : m.from?.first_name ?? "").slice(0, 60);
    const { error } = await db.from("staff_telegram").upsert({ user_id: p!.id, chat: chat.id, name, lang: g, active: true, linked_at: new Date().toISOString() });
    return void (await message(chat.id, error ? TX.old[g] : TX.linked[g].replace("{n}", (p!.full_name ?? "").split(" ")[0] || name)));
  }
  if (!mine.length) return void (await message(chat.id, TX.who[l]));
  if (cmd === "stop") { await db.from("staff_telegram").delete().eq("chat", chat.id); return void (await message(chat.id, TX.stop[l])); }
  if (cmd === "pause" || cmd === "resume") { await db.from("staff_telegram").update({ active: cmd === "resume" }).eq("chat", chat.id); return void (await message(chat.id, TX[cmd][l])); }
  if (cmd === "waiting") {
    const people = await Promise.all(mine.map((x) => person(x.user_id)));
    if (!people.some((p) => inTeam(p) && (["admin", "astrologer"].includes(p!.role) || p!.desks?.includes("reader")))) return void (await message(chat.id, TX.noread[l]));
    const { data: t } = await db.from("live_tables").select("code, status, at").eq("kind", "reader").in("status", ["wait", "ask"]).order("created_at").limit(50);
    const all = (t ?? []) as { code: string; status: string; at: string | null }[], now = all.filter((x) => x.status === "wait" && (!x.at || Date.parse(x.at) < Date.now() + 45 * 60_000)), asks = all.filter((x) => x.status === "ask");
    if (!now.length && !asks.length) return void (await message(chat.id, TX.none[l]));
    return void (await message(chat.id, [now.length && TX.waiting[l].replace("{n}", String(now.length)), asks.length && TX.asks[l].replace("{n}", String(asks.length))].filter(Boolean).join("\n"), { reply_markup: button(now.length === 1 ? TX.sit[l] : TX.open[l], page(l, now.length === 1 ? `/desk/reader/live?t=${now[0].code}` : "/desk/reader/live")) }));
  }
  await message(chat.id, TX.linked[l].split("\n\n")[1]);
}

const tried = new Map<string, number>();
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (req.method === "GET") return json(await state());
    if (!TOKEN) return json({ error: "no_token" }, 409);
    const sign = req.headers.get("x-telegram-bot-api-secret-token");
    if (sign !== null) {
      if (!same(sign, await seal())) return json({ error: "unknown_caller" }, 401);
      // Always «received»: a message that cannot be answered must not come back again and again.
      await heard((await req.json().catch(() => ({}))) as Update).catch((e) => console.error("hov-telegram heard", e instanceof Error ? e.message : "?"));
      return json({ ok: true });
    }
    const b = (await req.clone().json().catch(() => ({}))) as { op?: string; ids?: unknown };
    if (b.op === "send") {
      if (!(await fromDatabase(req))) return json({ error: "unknown_caller" }, 401);
      return json(await send((Array.isArray(b.ids) ? b.ids : []).map(Number).filter(Number.isSafeInteger)));
    }
    if (b.op === "setup" || b.op === "test") {
      const p = await signedIn(req);
      if (!p) return json({ error: "auth" }, 401);
      if (b.op === "setup") return p.role === "admin" ? json(await setup()) : json({ error: "auth" }, 403);
      if ((tried.get(p.id) ?? 0) > Date.now() - 10_000) return json({ error: "wait" }, 429);
      tried.set(p.id, Date.now());
      const { data: s } = await db.from("staff_telegram").select("user_id, chat, lang, active").eq("user_id", p.id).maybeSingle();
      if (!s) return json({ error: "not_linked" }, 409);
      const l = lang(s.lang);
      return json({ ok: await deliver(s as Linked, TX.test[l], page(l, "/desk"), TX.open[l]) });
    }
    return json({ error: "bad_request" }, 400);
  } catch (e) {
    console.error("hov-telegram", e instanceof Error ? e.message : "failed");
    return json({ error: "failed" }, 500);
  }
});
