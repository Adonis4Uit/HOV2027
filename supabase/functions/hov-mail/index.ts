// House of Venus mail function (Supabase Edge Function `hov-mail`, verify_jwt off: it checks callers itself).
//
// Three callers:
//  1. Supabase Auth "Send Email" hook (Standard Webhooks signature): sign-up, password reset, magic link,
//     e-mail change, reauthentication and security notices, in the visitor's language.
//  2. The database (triggers -> public.mail_event, header x-hov-key): orders, readings, newsletter, welcome.
//  3. The dashboard (signed-in admin, Authorization: Bearer <jwt>): test sends.
//
// Secrets: RESEND_API_KEY / SEND_EMAIL_HOOK_SECRET from the function env, or from Vault
// (`resend_api_key`, `send_email_hook_secret`, set in Admin › E-mails). `hov_mail_key` lives in Vault.
// Templates: ./house-emails.ts is a copy of apps/web/src/lib/emails/house-emails.ts (scripts/sync-mail-function.mjs).

import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";
import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  DEFAULT_MAIL_SETTINGS, KINDS, LOCALES, DESIGNS, SITE, designFor, letterLocale, letterVars, money, pickLocale, renderEmail, sampleVars,
  type Design, type Kind, type LetterRow, type Locale, type MailSettings, type MailVars,
} from "./house-emails.ts";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const db = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const cache = new Map<string, string | null>();
async function secret(name: "resend_api_key" | "send_email_hook_secret" | "hov_mail_key"): Promise<string | null> {
  const env = { resend_api_key: "RESEND_API_KEY", send_email_hook_secret: "SEND_EMAIL_HOOK_SECRET", hov_mail_key: "HOV_MAIL_KEY" }[name];
  const fromEnv = Deno.env.get(env);
  if (fromEnv) return fromEnv;
  if (cache.has(name)) return cache.get(name)!;
  const { data } = await db.rpc("mail_secret", { p_name: name });
  cache.set(name, (data as string | null) ?? null);
  return (data as string | null) ?? null;
}

async function settings(): Promise<MailSettings> {
  const { data } = await db.from("site_settings").select("value").eq("key", "emails").maybeSingle();
  return { ...DEFAULT_MAIL_SETTINGS, ...((data?.value as Partial<MailSettings>) ?? {}) };
}

async function log(row: { kind: string; to_email: string; locale?: string; design?: string; status: "sent" | "error" | "skipped"; error?: string; provider_id?: string; ref?: string }) {
  await db.from("email_log").insert(row).then(() => undefined, () => undefined);
}

async function send(opts: { kind: Kind; to: string; locale: Locale; vars: MailVars; ref?: string; subjectPrefix?: string; design?: Design; force?: boolean; headers?: Record<string, string> }) {
  const s = await settings();
  const design = opts.design ?? designFor(opts.kind, s);
  if (!opts.force && s.off?.includes(opts.kind)) {
    await log({ kind: opts.kind, to_email: opts.to, locale: opts.locale, design, status: "skipped", ref: opts.ref });
    return { skipped: true };
  }
  // Test accounts with an invented address (@test.houseofvenus.pl, .test, .invalid): never sent, only logged.
  if (/@test\.houseofvenus\.pl$|\.(test|invalid|example)$/i.test(opts.to)) {
    await log({ kind: opts.kind, to_email: opts.to, locale: opts.locale, design, status: "skipped", error: "test_address", ref: opts.ref });
    return { skipped: true };
  }
  const key = await secret("resend_api_key");
  if (!key) {
    await log({ kind: opts.kind, to_email: opts.to, locale: opts.locale, design, status: "error", error: "no_resend_key", ref: opts.ref });
    throw new Error("Resend API key missing: Admin › E-mails › Connection");
  }
  const r = renderEmail(opts.kind, opts.locale, design, { site: SITE, ...opts.vars });
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: s.from || DEFAULT_MAIL_SETTINGS.from,
      to: [opts.to],
      reply_to: s.replyTo || DEFAULT_MAIL_SETTINGS.replyTo,
      subject: (opts.subjectPrefix ?? "") + r.subject,
      html: r.html,
      text: r.text,
      tags: [{ name: "kind", value: opts.kind }, { name: "locale", value: opts.locale }],
      ...(opts.headers ? { headers: opts.headers } : {}),
    }),
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) {
    await log({ kind: opts.kind, to_email: opts.to, locale: opts.locale, design, status: "error", error: JSON.stringify(out).slice(0, 500), ref: opts.ref });
    throw new Error(`Resend ${res.status}: ${(out as { message?: string }).message ?? ""}`);
  }
  await log({ kind: opts.kind, to_email: opts.to, locale: opts.locale, design, status: "sent", provider_id: (out as { id?: string }).id, ref: opts.ref });
  return out;
}

// ———————————————————————————————————————————————— 1. Auth hook

const ALLOWED_HOSTS = /^(www\.)?houseofvenus\.pl$|\.hostingersite\.com$|^localhost(:\d+)?$|^127\.0\.0\.1(:\d+)?$/;

function where(redirectTo: string | undefined) {
  let origin = SITE;
  let next: string | null = null;
  try {
    if (redirectTo) {
      const u = new URL(redirectTo);
      if (ALLOWED_HOSTS.test(u.host)) origin = u.origin;
      const n = u.searchParams.get("next");
      if (n && n.startsWith("/") && !n.startsWith("//")) next = n;
      else if (/^\/(pl|en|it)(\/|$)/.test(u.pathname)) next = u.pathname;
    }
  } catch { /* bad url: house defaults */ }
  const pathLocale = next?.match(/^\/(pl|en|it)(\/|$)/)?.[1] ?? null;
  return { origin, next, pathLocale };
}

type HookUser = { id: string; email: string; new_email?: string; user_metadata?: Record<string, unknown> };
type HookData = { token: string; token_hash: string; redirect_to: string; email_action_type: string; site_url: string; token_new: string; token_hash_new: string; old_email?: string };

async function onHook(user: HookUser, d: HookData) {
  const { data: profile } = await db.from("profiles").select("locale, full_name, gender").eq("id", user.id).maybeSingle();
  const meta = user.user_metadata ?? {};
  const w = where(d.redirect_to);
  const type = d.email_action_type;
  // Sign-up: the language chosen in the form wins. Otherwise the language of the page the request came from.
  const locale = type === "signup"
    ? pickLocale(meta.locale as string, w.pathLocale, profile?.locale)
    : pickLocale(w.pathLocale, profile?.locale, meta.locale as string);
  const name = (profile?.full_name as string) || (meta.full_name as string) || null;
  const link = (hash: string, verifyType: string, next: string) =>
    `${w.origin}/api/auth/confirm?token_hash=${encodeURIComponent(hash)}&type=${verifyType}&next=${encodeURIComponent(next)}`;
  const gender = (profile?.gender ?? meta.gender ?? null) as MailVars["gender"];
  const base: MailVars = { site: SITE, name, email: user.email, newEmail: user.new_email, gender };

  switch (type) {
    case "signup":
      return send({ kind: "signup", to: user.email, locale, vars: { ...base, url: link(d.token_hash, "signup", w.next ?? `/${locale}/account`) } });
    case "invite":
      return send({ kind: "invite", to: user.email, locale, vars: { ...base, url: link(d.token_hash, "invite", `/${locale}/reset-password`) } });
    case "magiclink":
    case "email":
      return send({ kind: "magiclink", to: user.email, locale, vars: { ...base, url: link(d.token_hash, type, w.next ?? `/${locale}/account`) } });
    case "recovery":
      return send({ kind: "recovery", to: user.email, locale, vars: { ...base, url: link(d.token_hash, "recovery", `/${locale}/reset-password`) } });
    case "email_change": {
      const next = `/${locale}/account`;
      // Names are reversed by Supabase: token_hash_new goes to the CURRENT address, token_hash to the NEW one.
      if (d.token_hash && d.token_hash_new) {
        await send({ kind: "email_change_current", to: user.email, locale, vars: { ...base, url: link(d.token_hash_new, "email_change", next) } });
        return send({ kind: "email_change_new", to: user.new_email || user.email, locale, vars: { ...base, url: link(d.token_hash, "email_change", next) } });
      }
      return send({ kind: "email_change_new", to: user.new_email || user.email, locale, vars: { ...base, url: link(d.token_hash || d.token_hash_new, "email_change", next) } });
    }
    case "reauthentication":
      return send({ kind: "reauthentication", to: user.email, locale, vars: { ...base, token: d.token } });
    case "password_changed_notification":
      return send({ kind: "password_changed", to: user.email, locale, vars: base });
    case "email_changed_notification":
      return send({ kind: "email_changed", to: d.old_email || user.email, locale, vars: { ...base, newEmail: user.email } });
    default:
      return send({ kind: "security_notice", to: user.email, locale, vars: base });
  }
}

// ———————————————————————————————————————————————— 2. Database events

/** The name (or the place) of a garment in the language of the letter: products.i18n, else its main text. */
type PieceRow = Record<string, unknown> & { i18n?: Record<string, { title?: string; origin?: string } | undefined> | null };
const said = (p: PieceRow, f: "title" | "origin", locale: string) => p.i18n?.[locale]?.[f] || (p[f] as string | null) || "";
/** What it costs today (the sale counts while it lasts). */
const priceNow = (p: PieceRow) => {
  const at = (k: string) => (p[k] ? new Date(p[k] as string).getTime() : null), now = Date.now(), full = Number(p.price), sale = Number(p.sale_price ?? NaN);
  return sale < full && (at("sale_starts_at") ?? 0) <= now && (at("sale_ends_at") ?? Infinity) > now ? sale : full;
};
const abs = (u: string | null | undefined) => (!u ? null : u.startsWith("http") ? u : `${SITE}${u.startsWith("/") ? "" : "/"}${u}`);

/** The garments of a Letter: only the ones still to be had, in the order chosen in the dashboard. */
async function letterPieces(ids: string[] | null, locale: Locale): Promise<Pick<MailVars, "newsletter">> {
  if (!ids?.length) return {};
  const { data } = await db.from("products").select("*").in("id", ids.slice(0, 6)).eq("status", "available");
  const pieces = ((data ?? []) as PieceRow[]).sort((a, b) => ids.indexOf(a.id as string) - ids.indexOf(b.id as string))
    .map((x) => ({ title: said(x, "title", locale), meta: [x.year, said(x, "origin", locale), money(priceNow(x), "PLN", locale)].filter(Boolean).join(" · "), image: abs((x.images as string[] | null)?.[0] ?? `/media/products/${x.slug}.jpg`) ?? "", href: `${SITE}/${locale}/shop/${x.slug}` }));
  return pieces.length ? { newsletter: { kicker: "", title: "", italic: "", text: "", button: "", href: "", pieces } } : {};
}

async function onEvent(event: string, ref: string) {
  if (!(KINDS as readonly string[]).includes(event)) throw new Error("bad_event");
  const kind = event as Kind;

  if (kind.startsWith("order_")) {
    const { data: o } = await db.from("orders").select("*, order_items(slug, title, price, image)").eq("id", ref).maybeSingle();
    if (!o) throw new Error("order_not_found");
    const { data: p } = o.user_id ? await db.from("profiles").select("locale, full_name, gender").eq("id", o.user_id).maybeSingle() : { data: null };
    const { data: pay } = await db.from("site_settings").select("value").eq("key", "payment").maybeSingle();
    const b = (pay?.value ?? {}) as { iban?: string; holder?: string; blik_phone?: string; note?: string };
    const locale = pickLocale(p?.locale, (o.shipping_address as { locale?: string } | null)?.locale);
    const lines = (o.order_items ?? []) as { slug: string | null; title: string; price: number; image: string | null }[];
    const { data: names } = await db.from("products").select("*").in("slug", lines.map((i) => i.slug).filter(Boolean) as string[]);
    const vars: MailVars = {
      name: p?.full_name || (o.shipping_address as { name?: string } | null)?.name || null,
      gender: (p?.gender ?? null) as MailVars["gender"],
      order: {
        number: o.number, currency: o.currency, subtotal: Number(o.subtotal), shipping: Number(o.shipping), discount: Number(o.discount ?? 0), total: Number(o.total),
        method: o.shipping_method, tracking: o.tracking,
        items: lines.map((i) => ({ title: (names as PieceRow[] | null)?.find((x) => x.slug === i.slug && x.title === i.title)?.i18n?.[locale]?.title || i.title, price: Number(i.price), image: abs(i.image) })),
        bank: { iban: b.iban, holder: b.holder, blik: b.blik_phone, note: b.note },
      },
    };
    return send({ kind, to: o.email, locale, vars, ref });
  }

  // Two accounts of the same person (Account › Settings): the code goes to the other address, the notice to both.
  if (kind === "account_join_code" || kind === "account_joined") {
    const { data: j } = await db.from("account_joins").select("id, keep_id, old_email, locale, code, status, expires_at").eq("id", ref).maybeSingle();
    if (!j) throw new Error("join_not_found");
    const { data: p } = await db.from("profiles").select("email, locale, full_name, gender").eq("id", j.keep_id).maybeSingle();
    const mask = (m: string) => `${m.slice(0, 1)}***@${m.split("@")[1] ?? ""}`;
    const locale = pickLocale(j.locale, p?.locale);
    if (kind === "account_join_code") {
      if (j.status !== "asked" || !j.code || Date.parse(j.expires_at) < Date.now()) return { skipped: true };
      return send({ kind, to: j.old_email, locale, ref, vars: { token: j.code, email: j.old_email, newEmail: mask(p?.email ?? "") } });
    }
    if (j.status !== "done") return { skipped: true };
    const { data: s } = await db.from("site_settings").select("value").eq("key", "account_join").maybeSingle();
    const days = Math.min(365, Math.max(1, Number((s?.value as { days?: number } | null)?.days) || 30));
    if (p?.email) await send({ kind, to: p.email, locale, ref, vars: { gender: p.gender, email: j.old_email, newEmail: p.email, days } });
    return send({ kind, to: j.old_email, locale, ref: `${ref}:old`, vars: { email: j.old_email, newEmail: mask(p?.email ?? ""), days } });
  }

  if (kind.startsWith("reading_")) {
    const { data: r } = await db.from("readings").select("id, number, kind, price, currency, user_id, contact_email, subject").eq("id", ref).maybeSingle();
    if (!r) throw new Error("reading_not_found");
    const { data: p } = await db.from("profiles").select("email, locale, full_name, gender").eq("id", r.user_id).maybeSingle();
    // The address chosen at checkout wins; otherwise the account's.
    const to = (r.contact_email as string | null) || p?.email;
    if (!to) throw new Error("no_email");
    const locale = pickLocale((r.subject as { locale?: string } | null)?.locale, p?.locale);
    const { data: pay } = await db.from("site_settings").select("value").eq("key", "payment").maybeSingle();
    const b = (pay?.value ?? {}) as { iban?: string; holder?: string; blik_phone?: string; note?: string };
    const url = kind === "reading_ready" ? `${SITE}/${locale}/readings/view/${r.id}` : `${SITE}/${locale}/account/readings`;
    return send({ kind, to, locale, vars: { name: p?.full_name, gender: p?.gender, url, reading: { number: r.number, kind: r.kind, price: Number(r.price), currency: r.currency, forName: (r.subject as { name?: string } | null)?.name ?? null, bank: { iban: b.iban, holder: b.holder, blik: b.blik_phone, note: b.note } } }, ref });
  }

  // The stylist and the Matrix pack (N103): the reference is «order id:moment».
  if (kind === "style") {
    const [id, state] = ref.split(":") as [string, string | undefined];
    const { data: o } = await db.from("style_orders").select("id, number, kind, status, user_id, email, lang, at, place").eq("id", id).maybeSingle();
    if (!o) throw new Error("style_order_not_found");
    if (o.status !== "paid") return { skipped: true };
    const { data: p } = o.user_id ? await db.from("profiles").select("email, locale, full_name, gender").eq("id", o.user_id).maybeSingle() : { data: null };
    const to = (o.email as string | null) || p?.email;
    if (!to) throw new Error("no_email");
    const locale = pickLocale(o.lang, p?.locale), when = o.at ? new Date(o.at).toLocaleString(locale, { timeZone: "Europe/Warsaw", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) + " (Warszawa)" : null;
    return send({ kind, to, locale, ref: `${id}:${state ?? "paid"}`, vars: { name: p?.full_name, gender: (p?.gender ?? null) as MailVars["gender"], url: o.kind === "pack" ? `${SITE}/${locale}/matrix/style` : `${SITE}/${locale}/account/style-consult?o=${o.id}`, style: { number: o.number, kind: o.kind, state: state ?? "paid", when, place: o.place } } });
  }

  if (kind === "withdrawal_received") {
    const { data: w } = await db.from("withdrawals").select("id, kind, order_ref, name, email, items, user_id, created_at").eq("id", ref).maybeSingle();
    if (!w) throw new Error("withdrawal_not_found");
    const { data: p } = w.user_id ? await db.from("profiles").select("locale, full_name, gender").eq("id", w.user_id).maybeSingle() : { data: null };
    const locale = pickLocale(p?.locale, (w as { locale?: string }).locale);
    return send({ kind, to: w.email, locale, ref, vars: { name: w.name || p?.full_name, gender: (p?.gender ?? null) as MailVars["gender"], url: `${SITE}/${locale}/account/orders`, withdrawal: { number: `W-${String(w.id).slice(0, 6).toUpperCase()}`, kind: w.kind, ref: w.order_ref, items: w.items, date: String(w.created_at).slice(0, 10) } } });
  }

  if (kind === "app_order_paid") {
    const { data: o } = await db.from("app_orders").select("id, user_id, email, kind, credits, amount_pln, status, is_test").eq("id", Number(ref)).maybeSingle();
    if (!o) throw new Error("app_order_not_found");
    const [{ data: a }, { data: p }] = await Promise.all([
      db.from("app_profiles").select("email, display_name, locale, credits, premium_until").eq("id", o.user_id).maybeSingle(),
      db.from("profiles").select("email, locale, full_name, gender").eq("id", o.user_id).maybeSingle(),
    ]);
    const to = (o.email as string | null) || a?.email || p?.email;
    if (!to) throw new Error("no_email");
    const locale = pickLocale(a?.locale, p?.locale);
    return send({
      kind, to, locale, ref,
      vars: {
        name: p?.full_name || a?.display_name || null, gender: (p?.gender ?? null) as MailVars["gender"], url: `${SITE}/${locale}/hovapp/me`,
        app: { number: o.id, kind: o.kind, credits: Number(o.credits ?? 0), months: o.kind === "premium_yearly" ? 12 : 1, amount: Number(o.amount_pln ?? 0), balance: typeof a?.credits === "number" ? a.credits : null, until: o.kind === "credits" ? null : (a?.premium_until ?? null) },
      },
    });
  }

  if (kind === "venus_match") {
    const [productId, userId] = ref.split(":");
    const [{ data: pr }, { data: p }] = await Promise.all([
      db.from("products").select("*").eq("id", productId).maybeSingle(),
      db.from("profiles").select("email, locale, full_name, gender, venus_alerts, blocked").eq("id", userId).maybeSingle(),
    ]);
    if (!pr || pr.status !== "available") throw new Error("product_unavailable");
    if (!p?.email || !p.venus_alerts || p.blocked) throw new Error("not_subscribed");
    const locale = pickLocale(p.locale);
    const href = `${SITE}/${locale}/shop/${pr.slug}`;
    const image = abs((pr.images as string[] | null)?.[0] ?? `/media/products/${pr.slug}.jpg`) ?? "";
    const meta = [pr.year, said(pr, "origin", locale), money(priceNow(pr), "PLN", locale)].filter(Boolean).join(" · ");
    return send({
      kind, to: p.email, locale, ref,
      vars: { name: p.full_name, gender: p.gender, url: href, newsletter: { kicker: "", title: "", italic: "", text: "", button: "", href, pieces: [{ title: said(pr, "title", locale), meta, image, href }] } },
    });
  }

  // D3: something like the sold piece she asked about. For a member the ref is «product:user», for who has no account «product:g<row>».
  if (kind === "similar_confirm") {
    const { data: g } = await db.from("similar_guests").select("email, locale, token, title, confirmed_at").eq("id", Number(ref)).maybeSingle();
    if (!g || g.confirmed_at) throw new Error("nothing_to_confirm");
    const locale = pickLocale(g.locale);
    return send({ kind, to: g.email, locale, ref, vars: { about: g.title, url: `${SITE}/${locale}/alert/${g.token}` } });
  }
  if (kind === "similar_arrived") {
    const [productId, who = ""] = ref.split(":"), guest = who.startsWith("g");
    const { data: pr } = await db.from("products").select("*").eq("id", productId).maybeSingle();
    if (!pr || pr.status !== "available") throw new Error("product_unavailable");
    const { data: p } = guest ? await db.from("similar_guests").select("email, locale, token, title, confirmed_at").eq("id", Number(who.slice(1))).maybeSingle() : await db.from("profiles").select("email, locale, full_name, gender, blocked").eq("id", who).maybeSingle();
    const x = p as { email?: string; locale?: string; token?: string; title?: string; confirmed_at?: string; full_name?: string; gender?: MailVars["gender"]; blocked?: boolean } | null;
    if (!x?.email || x.blocked || (guest && !x.confirmed_at)) throw new Error("not_subscribed");
    const locale = pickLocale(x.locale), href = `${SITE}/${locale}/shop/${pr.slug}`, unsub = guest ? `${SITE}/${locale}/alert/${x.token}?stop=1` : undefined;
    const pieces = [{ title: said(pr, "title", locale), meta: [pr.year, said(pr, "origin", locale), money(priceNow(pr), "PLN", locale)].filter(Boolean).join(" · "), image: abs((pr.images as string[] | null)?.[0] ?? `/media/products/${pr.slug}.jpg`) ?? "", href }];
    return send({ kind, to: x.email, locale, ref, vars: { name: x.full_name, gender: x.gender, about: x.title, unsub, url: href, newsletter: { kicker: "", title: "", italic: "", text: "", button: "", href, pieces } } });
  }

  // One letter for a bag left alone (bag_tick decides who and when); here only what is still true at this minute counts.
  if (kind === "bag_reminder") {
    const [{ data: b }, { data: p }] = await Promise.all([
      db.from("saved_bags").select("product_ids, locale").eq("user_id", ref).maybeSingle(),
      db.from("profiles").select("email, locale, full_name, gender, bag_reminders, blocked").eq("id", ref).maybeSingle(),
    ]);
    if (!p?.email || !p.bag_reminders || p.blocked) throw new Error("not_subscribed");
    const { data: list } = await db.from("products").select("*").in("id", (b?.product_ids as string[] | null) ?? []).eq("status", "available").limit(4);
    if (!list?.length) throw new Error("bag_empty");
    const locale = pickLocale(b?.locale, p.locale);
    const pieces = (list as PieceRow[]).map((x) => ({ title: said(x, "title", locale), meta: [x.year, said(x, "origin", locale), money(priceNow(x), "PLN", locale)].filter(Boolean).join(" · "), image: abs((x.images as string[] | null)?.[0] ?? `/media/products/${x.slug}.jpg`) ?? "", href: `${SITE}/${locale}/shop/${x.slug}` }));
    return send({ kind, to: p.email, locale, ref, headers: { "List-Unsubscribe": `<${SITE}/${locale}/account/settings#bag>, <mailto:hov@houseofvenus.pl?subject=bag%20reminder%20off>` },
      vars: { name: p.full_name, gender: p.gender, url: `${SITE}/${locale}/shop?bag=1`, newsletter: { kicker: "", title: "", italic: "", text: "", button: "", href: "", pieces } } });
  }

  // Monday morning (monday_tick): the sky of the week and the card are written by the site, the piece is chosen here for her Venus.
  if (kind === "monday_letter") {
    const { data: p } = await db.from("profiles").select("email, locale, full_name, gender, venus_sign, monday_letter, blocked").eq("id", ref).maybeSingle();
    if (!p?.email || !p.monday_letter || p.blocked) throw new Error("not_subscribed");
    const locale = pickLocale(p.locale);
    const res = await fetch(`${SITE}/api/monday?l=${locale}`), monday = res.ok ? ((await res.json()) as NonNullable<MailVars["monday"]>) : null;
    if (!monday?.days?.length) throw new Error("no_week");
    const { data: list } = await db.from("products").select("*").eq("status", "available").order("created_at", { ascending: false }).limit(60);
    const open = ((list ?? []) as PieceRow[]).filter((x) => !x.velvet), mine = open.filter((x) => ((x.venus as string[] | null) ?? []).includes(p.venus_sign ?? "")), from = mine.length ? mine : open;
    // Another piece every week, the same for everybody of her sign.
    const x = from.length ? from[Math.floor(Date.now() / 604_800_000) % from.length]! : null;
    const pieces = x ? [{ title: said(x, "title", locale), meta: [x.year, said(x, "origin", locale), money(priceNow(x), "PLN", locale)].filter(Boolean).join(" · "), image: abs((x.images as string[] | null)?.[0] ?? `/media/products/${x.slug}.jpg`) ?? "", href: `${SITE}/${locale}/shop/${x.slug}` }] : [];
    return send({ kind, to: p.email, locale, ref, headers: { "List-Unsubscribe": `<${SITE}/${locale}/account/settings#monday>, <mailto:hov@houseofvenus.pl?subject=monday%20letter%20off>` },
      vars: { name: p.full_name, gender: p.gender, monday, newsletter: { kicker: "", title: "", italic: "", text: "", button: "", href: "", pieces } } });
  }

  // A Letter of a group (Admin › Groups and Letters): one row of the queue, one e-mail. letter_tick decides how many and when.
  if (kind === "house_letter") {
    const { data: q } = await db.from("house_letter_queue").select("id, letter_id, email, locale, token").eq("id", Number(ref)).maybeSingle();
    if (!q) throw new Error("letter_not_found");
    const { data: l } = await db.from("house_letters").select("title, body, button, href, image, pieces, status").eq("id", q.letter_id).maybeSingle();
    if (!l || l.status === "stopped") throw new Error("letter_stopped");
    const locale = letterLocale(l as LetterRow, pickLocale(q.locale));
    return send({
      kind, to: q.email, locale, ref,
      vars: { ...letterVars(l as LetterRow, locale, SITE), unsub: `${SITE}/${locale}/unsubscribe?t=${q.token}`, ...(await letterPieces(l.pieces as string[] | null, locale)) },
      headers: { "List-Unsubscribe": `<${SITE}/api/unsubscribe?t=${q.token}>, <mailto:hov@houseofvenus.pl?subject=unsubscribe>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    });
  }

  if (kind === "newsletter_welcome") {
    const { data: n } = await db.from("newsletter").select("email, locale, token").eq("email", ref).maybeSingle();
    if (!n) throw new Error("subscriber_not_found");
    const locale = pickLocale(n.locale);
    const unsub = `${SITE}/${locale}/unsubscribe?t=${n.token}`;
    // One-click unsubscribe (RFC 8058): Gmail and Apple Mail show their own "Unsubscribe" button.
    const headers = { "List-Unsubscribe": `<${SITE}/api/unsubscribe?t=${n.token}>, <mailto:hov@houseofvenus.pl?subject=unsubscribe>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
    return send({ kind, to: n.email, locale, vars: { unsub }, ref, headers });
  }

  if (kind === "welcome") {
    const { data: p } = await db.from("profiles").select("email, locale, full_name, gender").eq("id", ref).maybeSingle();
    if (!p?.email) throw new Error("no_profile");
    return send({ kind, to: p.email, locale: pickLocale(p.locale), vars: { name: p.full_name, gender: p.gender }, ref });
  }
  throw new Error("unsupported_event");
}

// ———————————————————————————————————————————————— 3. Dashboard test

async function onTest(jwt: string, body: { kind?: string; locale?: string; design?: string; to?: string; gender?: string; letter?: string }) {
  const { data: u } = await db.auth.getUser(jwt);
  if (!u.user) return json({ error: "auth" }, 401);
  const { data: p } = await db.from("profiles").select("role, email").eq("id", u.user.id).maybeSingle();
  // A Letter may be tried by whoever may write it; the other messages by an administrator. It always goes to the person who asks.
  if (body.letter && ["admin", "shop_manager", "editor"].includes(p?.role ?? "")) {
    const { data: l } = await db.from("house_letters").select("title, body, button, href, image, pieces").eq("id", body.letter).maybeSingle();
    if (!l) return json({ error: "letter_not_found" }, 404);
    const locale = letterLocale(l as LetterRow, pickLocale(body.locale)), to = p!.email || u.user.email!;
    const out = await send({ kind: "house_letter", to, locale, vars: { ...letterVars(l as LetterRow, locale, SITE), ...(await letterPieces(l.pieces as string[] | null, locale)) }, subjectPrefix: "[TEST] ", force: true, ref: "test" });
    return json({ ok: true, to, out });
  }
  if (p?.role !== "admin") return json({ error: "forbidden" }, 403);
  const kind = (KINDS as readonly string[]).includes(body.kind ?? "") ? (body.kind as Kind) : "recovery";
  const locale = (LOCALES as readonly string[]).includes(body.locale ?? "") ? (body.locale as Locale) : "pl";
  const design = (DESIGNS as readonly string[]).includes(body.design ?? "") ? (body.design as Design) : undefined;
  const to = p.email || u.user.email!;
  const out = await send({ kind, to, locale, design, vars: sampleVars(kind, locale, SITE, (["f", "m", "x"].includes(body.gender ?? "") ? body.gender : null) as MailVars["gender"]), subjectPrefix: "[TEST] ", force: true, ref: "test" });
  return json({ ok: true, to, out });
}

// ———————————————————————————————————————————————— router

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const payload = await req.text();
  const headers = Object.fromEntries(req.headers);

  try {
    // 1. Auth hook
    if (headers["webhook-signature"]) {
      const raw = await secret("send_email_hook_secret");
      if (!raw) return json({ error: { http_code: 500, message: "Hook secret missing: Admin › E-mails › Connection" } }, 500);
      const wh = new Webhook(raw.replace(/^v1,whsec_/, ""));
      const { user, email_data } = wh.verify(payload, headers) as { user: HookUser; email_data: HookData };
      await onHook(user, email_data);
      return json({});
    }

    const body = payload ? JSON.parse(payload) : {};

    // 2. Database
    if (headers["x-hov-key"]) {
      const key = await secret("hov_mail_key");
      if (!key || headers["x-hov-key"] !== key) return json({ error: "key" }, 401);
      await onEvent(String(body.event), String(body.ref));
      return json({ ok: true });
    }

    // 3. Dashboard
    const auth = headers["authorization"]?.replace(/^Bearer\s+/i, "");
    if (auth && body.test) return await onTest(auth, body);

    return json({ error: "unknown_caller" }, 400);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("hov-mail", message);
    return json({ error: { http_code: 500, message } }, 500);
  }
});
