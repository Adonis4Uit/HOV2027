// House of Venus notifications on the phone (Supabase Edge Function `hov-push`, verify_jwt off: it checks callers itself).
//
//  GET                        → { key }: the public key a browser needs to switch the notifications on.
//  POST { op: "send", ids }   ← the database (trigger push_send on `notifications`, header x-hov-key): new lines of the bell.
//  POST { op: "test" }        ← a signed-in member («Try it now»): one notification on her own devices.
//
// The key pair of the house is made here the first time and kept in `push_keys`, which only this function can read.
// The messages are closed for each device by webpush.ts (no outside service, no library).
import { createClient } from "jsr:@supabase/supabase-js@2";
import { cardOf } from "./card.ts";
import { deliver, makeKeys, type Keys } from "./webpush.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SITE = "https://houseofvenus.pl", CONTACT = "mailto:hov@houseofvenus.pl";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (b: unknown, status = 200, more: Record<string, string> = {}) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json", ...more } });

type L = "pl" | "en" | "it";
type T3 = Partial<Record<L, string>>;
type Device = { id: string; user_id: string; endpoint: string; p256dh: string; auth: string; locale: L; everything: boolean; fails: number };
type Line = { id: number; user_id: string; kind: string; title: T3 | null; body: T3 | null; href: string | null; icon: string | null };
type Note = { t: string; b: string; u: string; g: string; i?: string; l: L };

let kept: Keys | null = null;
async function keys(): Promise<Keys> {
  if (kept) return kept;
  const read = async () => (await db.from("push_keys").select("public_key, private_jwk").eq("id", 1).maybeSingle()).data as Keys | null;
  let k = await read();
  if (!k) {
    // Two calls at the same moment: the second insert is refused and both read the same pair.
    await db.from("push_keys").insert({ id: 1, ...(await makeKeys()) });
    k = await read();
  }
  if (!k) throw new Error("no_keys");
  return (kept = k);
}

let caller: string | null = null;
async function fromDatabase(req: Request) {
  const got = req.headers.get("x-hov-key");
  if (!got) return false;
  caller ??= Deno.env.get("HOV_MAIL_KEY") ?? ((await db.rpc("mail_secret", { p_name: "hov_mail_key" })).data as string | null);
  return !!caller && got === caller;
}

const say = (o: T3 | null | undefined, l: L) => (o && (o[l] || o.pl || o.en || o.it)) || "";
const page = (l: L, href: string | null) => (href && /^https:\/\//.test(href) ? href : `${SITE}/${l}${href && href.startsWith("/") ? href : ""}`);

const SHOWN: Record<L, string> = { pl: "Twoja karta dnia: {card}", en: "Your card of the day: {card}", it: "La tua carta del giorno: {card}" };

type Card = { title: string; style: string; words: string[]; image: string };
async function cardNote(user: string, l: L): Promise<Partial<Note> | null> {
  try {
    const [{ data: p }, { data: r }, { data: s }, { data: u }] = await Promise.all([
      db.from("profiles").select("birth_date").eq("id", user).maybeSingle(),
      db.from("member_reminders").select("opts").eq("user_id", user).eq("kind", "card").limit(12),
      db.from("site_settings").select("value").eq("key", "reminder_texts").maybeSingle(),
      db.auth.admin.getUserById(user),
    ]);
    const born = (r as { opts: { born?: string } }[] | null)?.map((x) => x.opts?.born).find((x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? ""));
    const n = cardOf(new Date().toISOString().slice(0, 10), (p?.birth_date as string | null) || born || "guest");
    const deck = String((u?.user?.user_metadata as { tarot_deck?: string } | undefined)?.tarot_deck ?? "");
    const res = await fetch(`${SITE}/api/hovapp/card?n=${n}&l=${l}${deck ? `&d=${encodeURIComponent(deck)}` : ""}`, { signal: AbortSignal.timeout(9000) });
    if (!res.ok) return null;
    const c = (await res.json()) as Card, own = (s?.value as { show?: T3 } | null)?.show?.[l]?.trim();
    return { t: (own || SHOWN[l]).replace("{card}", c.title), b: c.style, i: SITE + c.image };
  } catch {
    return null; // the site does not answer: the note goes out without the picture
  }
}

async function one(d: Device, note: Note, k: Keys, ttl: number) {
  // A message holds about 3 KB: a long text is cut before it.
  const small = { ...note, t: note.t.slice(0, 160), b: note.b.slice(0, 420) };
  let status = 0;
  try { status = await deliver(d, small, k, { contact: CONTACT, ttl }); } catch { status = 0; }
  if (status >= 200 && status < 300) {
    await db.from("push_devices").update({ last_ok: new Date().toISOString(), fails: 0 }).eq("id", d.id);
    return true;
  }
  // 404 and 410 = she switched it off in the browser; after fifteen refusals in a row the device is forgotten too.
  if (status === 404 || status === 410 || d.fails >= 14) await db.from("push_devices").delete().eq("id", d.id);
  else await db.from("push_devices").update({ fails: d.fails + 1 }).eq("id", d.id);
  console.log("push", d.id, status);
  return false;
}

/** Asked for one by one: they ring on every device of hers. «staff» = orders and messages for the team (Admin › Notifications). */
const ALWAYS = ["reminder", "staff"];
const FIELDS = "id, user_id, endpoint, p256dh, auth, locale, everything, fails";

async function send(ids: number[]) {
  const { data: lines } = await db.from("notifications").select("id, user_id, kind, title, body, href, icon").in("id", ids.slice(0, 500));
  const rows = (lines ?? []) as Line[];
  if (!rows.length) return { sent: 0 };
  const { data: devs } = await db.from("push_devices").select(FIELDS).in("user_id", [...new Set(rows.map((x) => x.user_id))]);
  const k = await keys(), jobs: (() => Promise<boolean>)[] = [];
  for (const n of rows) {
    const mine = ((devs ?? []) as Device[]).filter((d) => d.user_id === n.user_id && (d.everything || ALWAYS.includes(n.kind)));
    const show = n.icon === "card" && /[?&]card=open/.test(n.href ?? "");
    const cards = new Map<L, Partial<Note> | null>();
    if (show) for (const l of new Set(mine.map((d) => d.locale))) cards.set(l, await cardNote(n.user_id, l));
    for (const d of mine) {
      const l = d.locale;
      const note: Note = { t: say(n.title, l) || "House of Venus", b: say(n.body, l), u: page(l, n.href), g: n.icon === "card" ? "hov-card" : `hov-${n.id}`, l, ...(cards.get(l) ?? {}) };
      jobs.push(() => one(d, note, k, n.kind === "reminder" ? 6 * 3600 : 3 * 86400));
    }
  }
  let sent = 0;
  for (let i = 0; i < jobs.length; i += 20) sent += (await Promise.all(jobs.slice(i, i + 20).map((f) => f()))).filter(Boolean).length;
  return { sent, of: jobs.length };
}

const TEST: Record<L, { t: string; b: string }> = {
  pl: { t: "Działa!", b: "Tak będą wyglądać powiadomienia House of Venus na tym urządzeniu." },
  en: { t: "It works!", b: "This is how the House of Venus notifications will look on this device." },
  it: { t: "Funziona!", b: "Così arriveranno le notifiche di House of Venus su questo dispositivo." },
};

async function test(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: au } = await db.auth.getUser(token);
  const user = au?.user?.id;
  if (!user) return json({ error: "auth" }, 401);
  const o = (await req.clone().json().catch(() => ({}))) as { card?: boolean };
  const { data } = await db.from("push_devices").select(`${FIELDS}, tested_at`).eq("user_id", user);
  const devs = (data ?? []) as (Device & { tested_at: string | null })[];
  if (!devs.length) return json({ error: "no_device" }, 409);
  if (devs.some((d) => d.tested_at && Date.now() - Date.parse(d.tested_at) < 10_000)) return json({ error: "wait" }, 429);
  await db.from("push_devices").update({ tested_at: new Date().toISOString() }).eq("user_id", user);
  const k = await keys(), cards = new Map<L, Partial<Note> | null>();
  if (o.card) for (const l of new Set(devs.map((d) => d.locale))) cards.set(l, await cardNote(user, l));
  const ok = await Promise.all(devs.map((d) => one(d, { ...TEST[d.locale], u: page(d.locale, "/hovapp?card=open"), g: "hov-test", l: d.locale, ...(cards.get(d.locale) ?? {}) }, k, 600)));
  return json({ ok: ok.some(Boolean), sent: ok.filter(Boolean).length, of: devs.length });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (req.method === "GET") return json({ key: (await keys()).public_key }, 200, { "Cache-Control": "public, max-age=3600" });
    const b = (await req.clone().json().catch(() => ({}))) as { op?: string; ids?: number[] };
    if (b.op === "test") return await test(req);
    if (b.op === "send") {
      if (!(await fromDatabase(req))) return json({ error: "unknown_caller" }, 401);
      const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter(Number.isSafeInteger);
      return json(await send(ids));
    }
    return json({ error: "bad_request" }, 400);
  } catch (e) {
    console.error("hov-push", e instanceof Error ? e.message : e);
    return json({ error: "failed" }, 500);
  }
});
