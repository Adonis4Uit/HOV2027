// House of Venus notices for the team on Telegram (Supabase Edge Function `hov-telegram`, verify_jwt off: it checks callers itself).
//
//  GET                          → { on, ready, bot, hooked }: is there a bot, what is it called, does Telegram answer it.
//  POST { op: "send", ids }     ← the database (trigger telegram_send on `notifications`, header x-hov-key): new notices of the team.
//  POST { op: "setup" }         ← an administrator («Get the bot ready»): tells Telegram where to write and which commands exist.
//  POST { op: "test" }          ← a member of the team («Try it now»): one message in her own chat.
//  POST (from Telegram)         ← /start CODE links the chat, then /today, /waiting, /money, /visits, /panel, /test, /pause, /resume, /language, /stop, /help (N99).
//                                 Everything only reads: from Telegram nobody can change the site. Known by a secret only Telegram and this function have.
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
  linked: { pl: "Gotowe, {n}. Od teraz piszę do Ciebie, gdy na houseofvenus.pl coś się dzieje.\n\n{h}", en: "Done, {n}. From now on I write to you when something happens on houseofvenus.pl.\n\n{h}", it: "Fatto, {n}. Da adesso ti scrivo quando succede qualcosa su houseofvenus.pl.\n\n{h}" },
  help: { pl: "Dotknij polecenia:", en: "Touch a command:", it: "Tocca un comando:" },
  calm: { pl: "Nic nie czeka. Wszystko zrobione.", en: "Nothing is waiting. All done.", it: "Niente in attesa. Tutto fatto." },
  head: { pl: "Co czeka teraz:", en: "What is waiting now:", it: "Che cosa aspetta adesso:" },
  notyou: { pl: "Te liczby widzi tylko administracja.", en: "Only the administration sees these numbers.", it: "Questi numeri li vede solo l'amministrazione." },
  money: { pl: "Opłacone zamówienia (bez testowych)\nDziś: {a}\n7 dni: {b}\n30 dni: {c}", en: "Paid orders (test ones left out)\nToday: {a}\n7 days: {b}\n30 days: {c}", it: "Ordini pagati (senza quelli di prova)\nOggi: {a}\n7 giorni: {b}\n30 giorni: {c}" },
  visits: { pl: "Odwiedziny\nDziś: {a} osób, {b} stron\n7 dni: {c} osób, {d} stron", en: "Visits\nToday: {a} people, {b} pages\n7 days: {c} people, {d} pages", it: "Visite\nOggi: {a} persone, {b} pagine\n7 giorni: {c} persone, {d} pagine" },
  go: { pl: "Dokąd?", en: "Where to?", it: "Dove andiamo?" },
  tongue: { pl: "W jakim języku mam pisać?\n/polski\n/english\n/italiano", en: "In which language shall I write?\n/polski\n/english\n/italiano", it: "In che lingua ti scrivo?\n/polski\n/english\n/italiano" },
  spoken: { pl: "Dobrze, od teraz po polsku.", en: "Good, English from now on.", it: "Va bene, da adesso in italiano." },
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
  pl: [["today", "Co czeka teraz: zamówienia, czytania, pytania"], ["waiting", "Kto czeka przy stole na żywo"], ["money", "Ile sprzedaliśmy"], ["visits", "Ile osób odwiedziło stronę"], ["panel", "Przyciski do paneli i strony"], ["test", "Wyślij mi próbne powiadomienie"], ["pause", "Wstrzymaj powiadomienia"], ["resume", "Włącz je z powrotem"], ["language", "Zmień język"], ["stop", "Odłącz ten czat"], ["help", "Wszystkie polecenia"]],
  en: [["today", "What is waiting: orders, readings, questions"], ["waiting", "Who is waiting at the live table"], ["money", "How much we have sold"], ["visits", "How many people visited the site"], ["panel", "Buttons to the panels and the site"], ["test", "Send me a trial notice"], ["pause", "Pause the notices"], ["resume", "Switch them on again"], ["language", "Change language"], ["stop", "Disconnect this chat"], ["help", "All the commands"]],
  it: [["today", "Che cosa aspetta: ordini, letture, domande"], ["waiting", "Chi aspetta al tavolo dal vivo"], ["money", "Quanto abbiamo venduto"], ["visits", "Quante persone hanno visitato il sito"], ["panel", "Pulsanti per i pannelli e il sito"], ["test", "Mandami un avviso di prova"], ["pause", "Metti in pausa gli avvisi"], ["resume", "Riattivali"], ["language", "Cambia lingua"], ["stop", "Scollega questa chat"], ["help", "Tutti i comandi"]],
};
const helpText = (l: L) => `${TX.help[l]}\n${CMDS[l].map(([c, d]) => `/${c} ${d}`).join("\n")}`;
type Need = "reader" | "moderator" | "shop" | "content";
const ROLE: Record<string, Need> = { astrologer: "reader", moderator: "moderator", shop_manager: "shop", editor: "content" };
const may = (p: Person | null, n: Need) => !!p && (p.role === "admin" || ROLE[p.role] === n || !!p.desks?.includes(n));
/** What can be waiting, for whom, and the page that opens. */
const WAITS: { need: Need; table: string; f: (q: any) => any; to: string; n: Record<L, string> }[] = [
  { need: "reader", table: "live_tables", f: (q) => q.eq("kind", "reader").eq("status", "wait"), to: "/desk/reader/live", n: { pl: "Czekają przy stole", en: "Waiting at the table", it: "Aspettano al tavolo" } },
  { need: "reader", table: "readings", f: (q) => q.eq("status", "paid").or("body.is.null,body.eq."), to: "/desk/reader/queue", n: { pl: "Czytania do napisania", en: "Readings to write", it: "Letture da scrivere" } },
  { need: "shop", table: "orders", f: (q) => q.eq("status", "paid").not("is_test", "is", true), to: "/desk/shop/orders", n: { pl: "Zamówienia do wysłania", en: "Orders to send", it: "Ordini da spedire" } },
  { need: "shop", table: "orders", f: (q) => q.eq("status", "pending").not("is_test", "is", true), to: "/desk/shop/orders", n: { pl: "Zamówienia czekają na płatność", en: "Orders waiting for the payment", it: "Ordini in attesa di pagamento" } },
  { need: "shop", table: "withdrawals", f: (q) => q.eq("status", "new"), to: "/desk/shop/orders", n: { pl: "Nowe zwroty", en: "New returns", it: "Nuovi resi" } },
  { need: "shop", table: "piece_questions", f: (q) => q.eq("status", "new"), to: "/desk/shop/products?tab=questions", n: { pl: "Pytania o rzeczy", en: "Questions about the pieces", it: "Domande sui capi" } },
  { need: "moderator", table: "contact_messages", f: (q) => q.eq("status", "open"), to: "/desk/moderator/inbox", n: { pl: "Wiadomości bez odpowiedzi", en: "Messages without an answer", it: "Messaggi senza risposta" } },
  { need: "moderator", table: "house_requests", f: (q) => q.eq("status", "open"), to: "/desk/moderator/inbox", n: { pl: "Prośby klientek", en: "Clients' requests", it: "Richieste delle clienti" } },
  { need: "moderator", table: "reviews", f: (q) => q.eq("status", "pending"), to: "/desk/moderator/community", n: { pl: "Opinie do zatwierdzenia", en: "Reviews to approve", it: "Recensioni da approvare" } },
  { need: "moderator", table: "reports", f: (q) => q.eq("status", "open"), to: "/desk/moderator/community", n: { pl: "Zgłoszenia", en: "Reports", it: "Segnalazioni" } },
];
const PLACES: { need?: Need | "admin"; to: string; n: Record<L, string> }[] = [
  { need: "admin", to: "/admin", n: { pl: "Administracja", en: "Administration", it: "Amministrazione" } }, { need: "admin", to: "/admin/today", n: { pl: "Dziś", en: "Today", it: "Oggi" } },
  { need: "reader", to: "/desk/reader", n: { pl: "Astrologia i tarot", en: "Astrology and tarot", it: "Astrologia e tarocchi" } }, { need: "shop", to: "/desk/shop", n: { pl: "Sklep", en: "Shop", it: "Negozio" } },
  { need: "moderator", to: "/desk/moderator", n: { pl: "Klientki i Salon", en: "Clients and Salon", it: "Clienti e Salotto" } }, { need: "content", to: "/desk/content", n: { pl: "Treści", en: "Contents", it: "Contenuti" } },
  { to: "", n: { pl: "Strona", en: "The site", it: "Il sito" } },
];
const warsaw = (back: number) => new Date(Date.now() - back * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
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
    return void (await message(chat.id, error ? TX.old[g] : TX.linked[g].replace("{n}", (p!.full_name ?? "").split(" ")[0] || name).replace("{h}", helpText(g))));
  }
  if (!mine.length) return void (await message(chat.id, TX.who[l]));
  if (cmd === "stop") { await db.from("staff_telegram").delete().eq("chat", chat.id); return void (await message(chat.id, TX.stop[l])); }
  if (cmd === "pause" || cmd === "resume") { await db.from("staff_telegram").update({ active: cmd === "resume" }).eq("chat", chat.id); return void (await message(chat.id, TX[cmd][l])); }
  const tongue = ({ polski: "pl", english: "en", italiano: "it" } as Record<string, L>)[cmd];
  if (tongue) { await db.from("staff_telegram").update({ lang: tongue }).eq("chat", chat.id); return void (await message(chat.id, `${TX.spoken[tongue]}\n\n${helpText(tongue)}`)); }
  if (cmd === "language") return void (await message(chat.id, TX.tongue[l]));
  const people = await Promise.all(mine.map((x) => person(x.user_id))), team = people.filter(inTeam), boss = team.some((p) => p!.role === "admin");
  // Whoever has left the team no longer gets an answer.
  if (!team.length) { await db.from("staff_telegram").delete().eq("chat", chat.id); return void (await message(chat.id, TX.stop[l])); }
  if (cmd === "test") return void (await message(chat.id, TX.test[l], { reply_markup: button(TX.open[l], page(l, "/desk")) }));
  if (cmd === "today") {
    const list = WAITS.filter((w) => team.some((p) => may(p, w.need))), n = await Promise.all(list.map(async (w) => (await w.f(db.from(w.table).select("*", { count: "exact", head: true }))).count ?? 0));
    const some = list.map((w, i) => ({ ...w, c: n[i]! })).filter((w) => w.c > 0);
    if (!some.length) return void (await message(chat.id, TX.calm[l], { reply_markup: button(TX.open[l], page(l, boss ? "/admin/today" : "/desk")) }));
    return void (await message(chat.id, [TX.head[l], ...some.map((w) => `${w.n[l]}: ${w.c}`)].join("\n"), { reply_markup: { inline_keyboard: some.slice(0, 8).map((w) => [{ text: `${w.n[l]} (${w.c})`, url: page(l, w.to) }]) } }));
  }
  if (cmd === "panel") return void (await message(chat.id, TX.go[l], { reply_markup: { inline_keyboard: PLACES.filter((x) => !x.need || (x.need === "admin" ? boss : team.some((p) => may(p, x.need as Need)))).map((x) => [{ text: x.n[l], url: `${SITE}/${l}${x.to}` }]) } }));
  if ((cmd === "money" || cmd === "visits") && !boss) return void (await message(chat.id, TX.notyou[l]));
  if (cmd === "money") {
    const { data: o } = await db.from("orders").select("total, currency, created_at, status").in("status", ["paid", "shipped", "delivered", "completed"]).not("is_test", "is", true).gte("created_at", new Date(Date.now() - 31 * 86_400_000).toISOString()).limit(2000);
    const rows = (o ?? []) as { total: number; currency: string; created_at: string }[], sum = (from: string) => { const by: Record<string, number> = {}; for (const x of rows) if (new Date(x.created_at).toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" }) >= from) by[x.currency || "PLN"] = (by[x.currency || "PLN"] ?? 0) + Number(x.total); return Object.entries(by).map(([c, v]) => `${v.toFixed(2)} ${c}`).join(" + ") || "0"; };
    return void (await message(chat.id, TX.money[l].replace("{a}", sum(warsaw(0))).replace("{b}", sum(warsaw(6))).replace("{c}", sum(warsaw(29))), { reply_markup: button(TX.open[l], page(l, "/admin/orders")) }));
  }
  if (cmd === "visits") {
    const { data: v } = await db.from("site_stats").select("day, kind, n").in("kind", ["view", "visit"]).gte("day", warsaw(6)), rows = (v ?? []) as { day: string; kind: string; n: number }[], t = warsaw(0);
    const sum = (k: string, d?: string) => String(rows.filter((x) => x.kind === k && (!d || x.day === d)).reduce((a, x) => a + x.n, 0));
    return void (await message(chat.id, TX.visits[l].replace("{a}", sum("visit", t)).replace("{b}", sum("view", t)).replace("{c}", sum("visit")).replace("{d}", sum("view")), { reply_markup: button(TX.open[l], page(l, "/admin/stats")) }));
  }
  if (cmd === "waiting") {
    if (!team.some((p) => may(p, "reader"))) return void (await message(chat.id, TX.noread[l]));
    const { data: t } = await db.from("live_tables").select("code, status, at").eq("kind", "reader").in("status", ["wait", "ask"]).order("created_at").limit(50);
    const all = (t ?? []) as { code: string; status: string; at: string | null }[], now = all.filter((x) => x.status === "wait" && (!x.at || Date.parse(x.at) < Date.now() + 45 * 60_000)), asks = all.filter((x) => x.status === "ask");
    if (!now.length && !asks.length) return void (await message(chat.id, TX.none[l]));
    return void (await message(chat.id, [now.length && TX.waiting[l].replace("{n}", String(now.length)), asks.length && TX.asks[l].replace("{n}", String(asks.length))].filter(Boolean).join("\n"), { reply_markup: button(now.length === 1 ? TX.sit[l] : TX.open[l], page(l, now.length === 1 ? `/desk/reader/live?t=${now[0].code}` : "/desk/reader/live")) }));
  }
  await message(chat.id, helpText(l));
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
