"use server";
import { draftable } from "@/lib/draft-keys";
import { draftOn, putDraft } from "@/lib/drafts";
import { suitOf } from "@/lib/deck-face";
import { brainFix } from "@/lib/brain/fix";
import { classicBase } from "@/lib/brain/tarot-read";
import type { Lang } from "@/lib/tarot";
import { cleanFlaws, type Flaw } from "@/lib/flaws";
import { cleanTale, type Tale } from "@/lib/tale";
import { OCCASIONS } from "@/lib/catalog";
import type { Deck } from "@/lib/decks";
import { revalidatePath } from "next/cache";
import { keepOld, normalizeMediaPicks, okPicture } from "@/lib/media-picks";
import { LANGS3, sayL3 } from "@/lib/l3";
import { normalizeTrials } from "@/lib/trials";
import { cleanPieceI18n, mainLang, type PieceI18n } from "@/lib/piece-i18n";
import { ALL_ROLES, can, type ACCESS } from "@/lib/admin-i18n";
import { feastYear } from "@/lib/feast-year";
import { feastCode, normalizeSignFeast } from "@/lib/perks";
import { getSession } from "@/lib/supabase/server";
import { SIGNS } from "@hov/astro/zodiac";
import { DESK_IDS } from "@/lib/desks";
import { isScopeRole, roleOf, SCOPE_ROLES } from "@/lib/team";

type Result = { ok: true; id?: string } | { ok: false; error: string };

async function guard(section: keyof typeof ACCESS) {
  const { supabase, user, profile } = await getSession();
  if (!user || !can(roleOf(profile), section)) return { ok: false as const, supabase };
  return { ok: true as const, supabase, user, role: roleOf(profile) };
}

/** Public pages are cached; refresh them all after a change. */
const refresh = () => revalidatePath("/", "layout");
const str = (v: unknown, n = 300) => String(v ?? "").trim().slice(0, n);
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

// Settings ------------------------------------------------------------------------
export async function setSetting(key: string, value: unknown): Promise<Result> {
  const g = await guard(key === "campaigns" ? "pages" : key === "house_letters" ? "letters" : key === "week_questions" || key === "book_club" ? "community" : key === "vintage_places" || key === "reading_paths" || key === "journal_week" ? "journal" : key === "trials" || key === "packing" || key === "piece_month" || key === "offers" ? "products" : key === "decks_limit" || key === "card_back" || key === "tarot_rooms" || key === "reading_rooms" || key === "brain_more" || key === "brain_rules" || key === "brain_five" || key === "card_spots" || key === "delicate" ? "oracle" : key === "emails" ? "emails" : key === "float_dock" || key === "bottom_nav" || key === "bottom_icon_set" || key === "account_page" || key === "page_look" ? "sections" : key === "app_plans" || key === "app_areas" || key === "app_promo" || key === "app_offline" ? "hovapp" : key === "files" ? "files" : key === "lab" || key === "hold" || key === "piece_day" || key === "capsule" || key === "look_price" || key === "bag_mail" || key === "club_gifts" || key === "point_gifts" || key === "sign_feast" ? "lab" : key === "account_join" ? "users" : key === "live" || key === "after" || key === "live_phrases" ? "readings" : key === "venus_plus" ? "plus" : key === "podcast" ? "podcast" : key === "notifications" || key === "admin_events" || key === "reminder_texts" || key === "telegram" ? "notifications" : key === "social" || key === "sky_lines" || key === "links_page" ? "social" : key === "hov_app" || key === "tryon_garments" || key === "app_brand" || key === "features" || key === "place_off" || key === "extras" ? "hovapp" : key === "vision" || key === "ai" || key === "ai_gen" || key === "ai_deep" ? "ai" : key === "auth_providers" ? "settings" : key === "site_theme" || key === "member_look" ? "theme" : key === "notices" ? "notices" : key === "legal" ? "legal" : key === "zine" ? "zine" : key === "seo" ? "sitemap" : key === "help" ? "help" : key === "analytics" ? "settings" : key === "header_style" || key === "user_menu" || key === "menu_groups" || key === "mobile_menu" ? "menus" : key === "media_defaults" ? "media" : key === "auth_pages" ? "site" : key === "client_news" ? "news" : key === "venus_traits" ? "venustraits" : key === "admin_nav" ? "paneleditor" : "settings");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const allowed = ["book_club", "packing", "piece_month", "offers", "pay", "after", "sentinel", "page_help", "ai_marks", "emergency", "ai_caps", "launch", "card_spots", "brain_more", "brain_rules", "brain_five", "tarot_rooms", "reading_rooms", "chat_help", "away_mode", "delicate", "links_page", "sky_lines", "point_gifts", "sign_feast", "account_join", "book", "live", "live_phrases", "house_letters", "vintage_places", "reading_paths", "journal_week", "trials", "shop_enabled", "member_look", "announcement", "shipping", "reading_prices", "payment", "contact", "payment_methods", "fx", "nav", "nav_extra", "footer", "hero_video", "sections", "home_blocks", "zodiac_style", "mobile_nav", "maintenance", "referral", "decks_limit", "card_back", "emails", "float_dock", "social", "app_plans", "hov_app", "tryon_garments", "auth_providers", "auth_pages", "video_set", "test_mode", "bottom_nav", "lab", "hold", "piece_day", "capsule", "look_price", "bag_mail", "club_gifts", "venus_plus", "podcast", "notifications", "admin_events", "bottom_icon_set", "site_theme", "notices", "zine", "seo", "help", "analytics", "header_style", "user_menu", "page_videos", "app_brand", "features", "extras", "vision", "ai", "ai_gen", "ai_deep", "app_areas", "app_promo", "app_offline", "files", "legal", "media_defaults", "menu_groups", "mobile_menu", "admin_nav", "venus_traits", "place_off", "client_news", "account_page", "page_look", "reply_templates", "campaigns", "reminder_texts", "week_questions", "desks", "telegram"];
  if (!allowed.includes(key)) return { ok: false, error: "key" };
  if (draftable(key) && g.role === "admin" && (await draftOn())) { const bad = await putDraft(g.supabase, g.user.id, "setting", key, "", value); return bad ? { ok: false, error: bad } : { ok: true }; }
  const { error } = await g.supabase.from("site_settings").upsert({ key, value });
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

/** Resend key or Send-Email-hook secret, stored in Supabase Vault (write only, admins). */
export async function setMailSecret(name: "resend_api_key" | "send_email_hook_secret" | "instagram_token", value: string): Promise<Result> {
  const g = await guard("settings");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const { error } = await g.supabase.rpc("admin_set_mail_secret", { p_name: name, p_value: value });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Pull today's official EUR rate from the National Bank of Poland now. */
export async function refreshFx(): Promise<Result & { rate?: number }> {
  const g = await guard("settings");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const { data, error } = await g.supabase.rpc("admin_refresh_fx");
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true, rate: Number(data) };
}

// Products ------------------------------------------------------------------------
export type ProductInput = {
  id?: string; slug?: string; title: string; maker: string; origin: string; year: number | null; era: string; category: string; size: string;
  price: number; price_eur: number | null; fabric: string; color: string; condition: string; measurements: string; venus: string[];
  tone: string; note: string; images: string[]; status: string; is_new: boolean; fast_ship?: boolean; occasions?: string[]; sort: number;
  sale_price?: number | null; sale_price_eur?: number | null; sale_ends_at?: string | null; sale_starts_at?: string | null; sale_label?: string | null;
  velvet?: boolean; velvet_code?: string | null; velvet_signs?: string[]; velvet_until?: string | null;
  story?: { intro?: string; restorations?: string; before?: string; after?: string; timeline?: { year: string; text: string }[] } | null;
  audio_url?: string | null;
  /** Its marks (lib/flaws). */
  flaws?: Flaw[];
  /** Its story in four photos (lib/tale); only when the column exists. */
  tale?: Tale[];
  /** The texts in the other two languages (lib/piece-i18n). */
  i18n?: PieceI18n | null;
};

const mediaUrl = (u: unknown) => typeof u === "string" && (u.startsWith("/media/") || u.startsWith("https://")) ? u.slice(0, 600) : "";
function cleanStory(v: ProductInput["story"]) {
  if (!v || typeof v !== "object") return null;
  const s = {
    intro: str(v.intro, 3000),
    restorations: str(v.restorations, 2000),
    before: mediaUrl(v.before),
    after: mediaUrl(v.after),
    timeline: (Array.isArray(v.timeline) ? v.timeline : []).map((x) => ({ year: str(x?.year, 20), text: str(x?.text, 400) })).filter((x) => x.text).slice(0, 12),
  };
  return s.intro || s.restorations || s.before || s.after || s.timeline.length ? s : null;
}

export async function saveProduct(p: ProductInput): Promise<Result & { note?: "i18n" }> {
  const g = await guard("products");
  if (!g.ok) return { ok: false, error: "forbidden" };
  if (!str(p.title)) return { ok: false, error: "title" };
  const row = {
    slug: slugify(p.slug || `${p.year ?? ""}-${p.title}`) || crypto.randomUUID().slice(0, 8),
    title: str(p.title, 160),
    maker: str(p.maker, 120) || null,
    origin: str(p.origin, 120) || null,
    year: p.year && p.year > 1800 && p.year < 2100 ? Math.round(p.year) : null,
    era: str(p.era, 20) || null,
    category: str(p.category, 30) || "dresses",
    size: str(p.size, 30) || null,
    price: Math.max(0, Number(p.price) || 0),
    price_eur: p.price_eur ? Math.max(0, Number(p.price_eur)) : null,
    fabric: str(p.fabric, 200) || null,
    color: str(p.color, 120) || null,
    condition: str(p.condition, 60) || null,
    measurements: str(p.measurements, 200) || null,
    venus: (p.venus ?? []).filter((s) => /^[a-z]+$/.test(s)).slice(0, 12),
    tone: ["plum", "ink", "gold", "celeste"].includes(p.tone) ? p.tone : "plum",
    note: str(p.note, 2000) || null,
    images: (p.images ?? []).filter((u) => typeof u === "string" && (u.startsWith("/media/") || u.startsWith("https://"))).slice(0, 12),
    status: ["draft", "available", "reserved", "sold"].includes(p.status) ? p.status : "draft",
    is_new: !!p.is_new,
    fast_ship: !!p.fast_ship,
    occasions: [...new Set(p.occasions ?? [])].filter((o) => (OCCASIONS as readonly string[]).includes(o)),
    sort: Number.isFinite(p.sort) ? Math.round(p.sort) : 0,
    sale_price: p.sale_price != null && Number(p.sale_price) > 0 && Number(p.sale_price) < Number(p.price) ? Math.round(Number(p.sale_price) * 100) / 100 : null,
    sale_price_eur: p.sale_price != null && p.sale_price_eur != null && Number(p.sale_price_eur) > 0 ? Math.round(Number(p.sale_price_eur) * 100) / 100 : null,
    sale_ends_at: p.sale_price != null && p.sale_ends_at && !Number.isNaN(Date.parse(p.sale_ends_at)) ? new Date(p.sale_ends_at).toISOString() : null,
    sale_starts_at: p.sale_price != null && p.sale_starts_at && !Number.isNaN(Date.parse(p.sale_starts_at)) ? new Date(p.sale_starts_at).toISOString() : null,
    sale_label: p.sale_price != null ? str(p.sale_label, 40) || null : null,
    velvet: !!p.velvet,
    velvet_code: p.velvet ? str(p.velvet_code, 40).toUpperCase().replace(/[^A-Z0-9-]/g, "") || null : null,
    velvet_signs: p.velvet ? (p.velvet_signs ?? []).filter((s) => /^[a-z]+$/.test(s)).slice(0, 12) : [],
    velvet_until: p.velvet && p.velvet_until && !Number.isNaN(Date.parse(p.velvet_until)) ? new Date(p.velvet_until).toISOString() : null,
    story: cleanStory(p.story),
    audio_url: mediaUrl(p.audio_url) || null,
    ...(p.flaws && { flaws: cleanFlaws(p.flaws) }),
    ...(p.tale && { tale: cleanTale(p.tale) }),
  };
  const write = (r: Record<string, unknown>) => p.id ? g.supabase.from("products").update(r).eq("id", p.id).select("id").single() : g.supabase.from("products").insert(r).select("id").single();
  let { data, error } = await write({ ...row, i18n: cleanPieceI18n(p.i18n, row.sale_label) }), old = false;
  // The database without the column of the other languages yet: everything else is saved all the same, and the dashboard says it.
  if (error && noI18n(error)) { old = true; ({ data, error } = await write(row)); }
  if (error || !data) return { ok: false, error: error?.code === "23505" ? "slug" : error?.message ?? "error" };
  refresh();
  return { ok: true, id: data.id, ...(old && Object.keys(cleanPieceI18n(p.i18n, row.sale_label)).length > 1 ? { note: "i18n" as const } : {}) };
}

/** H56: more photos for a piece that exists, after the ones it has; at most twelve. */
export async function addPhotos(id: string, urls: string[]): Promise<Result> {
  const g = await guard("products");
  if (!g.ok || !/^[0-9a-f-]{36}$/.test(id)) return { ok: false, error: "forbidden" };
  const { data } = await g.supabase.from("products").select("images").eq("id", id).maybeSingle();
  if (!data) return { ok: false, error: "missing" };
  const images = [...new Set([...((data.images ?? []) as string[]), ...urls.map(mediaUrl).filter(Boolean)])].slice(0, 12), { error } = await g.supabase.from("products").update({ images }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

/** The texts of one piece in the other languages, written from the list («translate the missing ones», «read and fine»). */
export async function savePieceTexts(id: string, i18n: PieceI18n): Promise<Result> {
  const g = await guard("products");
  if (!g.ok || !/^[0-9a-f-]{36}$/.test(id)) return { ok: false, error: "forbidden" };
  const { data: now } = await g.supabase.from("products").select("sale_label").eq("id", id).maybeSingle();
  const { error } = await g.supabase.from("products").update({ i18n: cleanPieceI18n(i18n, now?.sale_label) }).eq("id", id);
  if (error) return { ok: false, error: noI18n(error) ? "i18n" : error.message };
  refresh();
  return { ok: true };
}
const noI18n = (e: { code?: string; message?: string }) => e.code === "PGRST204" || e.code === "42703" || /'i18n' column|column .*i18n/i.test(e.message ?? "");

/** The quick table (C46): price, state, category, size of many pieces, each with its own values. */
export async function tableProducts(changes: { id: string; patch: Record<string, unknown> }[]): Promise<Result & { done?: string[] }> {
  const g = await guard("products");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const money = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n < 1_000_000 ? Math.round(n * 100) / 100 : undefined; };
  const done: string[] = [];
  for (const c of changes.slice(0, 200)) {
    if (!/^[0-9a-f-]{36}$/.test(c.id)) continue;
    const p = c.patch, set: Record<string, unknown> = {};
    if ("price" in p) { const n = money(p.price); if (n === undefined) return { ok: false, error: "price", done }; set.price = n; }
    for (const k of ["price_eur", "sale_price"]) if (k in p) { const n = p[k] === null || p[k] === "" ? null : money(p[k]); if (n === undefined) return { ok: false, error: "price", done }; set[k] = n; }
    // A sale taken away takes its dates, its label and its euro price along.
    if (set.sale_price === null) Object.assign(set, { sale_price_eur: null, sale_starts_at: null, sale_ends_at: null, sale_label: null });
    // A new sale price in złoty: the euro one written before does not belong to it any more, the rate of the day takes its place.
    else if ("sale_price" in set) set.sale_price_eur = null;
    if (["draft", "available", "reserved", "sold"].includes(String(p.status))) set.status = p.status;
    if (typeof p.category === "string" && p.category) set.category = str(p.category, 60);
    if ("size" in p) set.size = str(p.size, 20) || null;
    if (typeof p.is_new === "boolean") set.is_new = p.is_new;
    if (!Object.keys(set).length) continue;
    const { error } = await g.supabase.from("products").update(set).eq("id", c.id);
    if (error) { if (done.length) refresh(); return { ok: false, error: error.message, done }; }
    done.push(c.id);
  }
  if (done.length) refresh();
  return { ok: true, done };
}

/** Two versions at once (C47): the chosen one stays. For B its title or its photo goes into the piece; the test is closed. */
export async function endTrial(id: string, won: "a" | "b"): Promise<Result> {
  const g = await guard("products");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const { data: s } = await g.supabase.from("site_settings").select("value").eq("key", "trials").maybeSingle();
  const list = normalizeTrials(s?.value), t = list.find((x) => x.id === id);
  if (!t) return { ok: false, error: "gone" };
  if (won === "b") {
    const { data: p } = await g.supabase.from("products").select("id, title, images, i18n, sale_label").eq("slug", t.slug).maybeSingle();
    if (!p) return { ok: false, error: "gone" };
    const i18n = (p.i18n ?? {}) as PieceI18n, main = mainLang(i18n), set: Record<string, unknown> = {};
    if (t.kind === "photo") set.images = [t.photo, ...((p.images as string[] | null) ?? []).filter((x) => x !== t.photo)];
    else {
      set.title = str(sayL3(t.title, main), 160);
      const next: PieceI18n = { ...i18n };
      for (const l of LANGS3) if (l !== main && t.title[l]) next[l] = { ...next[l], title: t.title[l] };
      set.i18n = cleanPieceI18n(next, p.sale_label as string | null);
    }
    const { error } = await g.supabase.from("products").update(set).eq("id", p.id);
    if (error) return { ok: false, error: error.message };
  }
  const { error } = await g.supabase.from("site_settings").upsert({ key: "trials", value: { list: list.map((x) => (x.id === id ? { ...x, status: "done", won, to: new Date().toISOString().slice(0, 10) } : x)) } });
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

/** One change for many pieces at once: status, "new" flag, a sale in percent, or the end of a sale. */
export async function bulkProducts(
  ids: string[],
  patch: { status?: string; is_new?: boolean; sale_percent?: number; sale_ends_at?: string | null; sale_label?: string; clear_sale?: boolean },
): Promise<Result & { done?: number }> {
  const g = await guard("products");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const list = ids.filter((x) => /^[0-9a-f-]{36}$/.test(x)).slice(0, 300);
  if (!list.length) return { ok: false, error: "empty" };
  const simple: Record<string, unknown> = {};
  if (patch.status && ["draft", "available", "reserved", "sold"].includes(patch.status)) simple.status = patch.status;
  if (typeof patch.is_new === "boolean") simple.is_new = patch.is_new;
  if (patch.clear_sale) Object.assign(simple, { sale_price: null, sale_price_eur: null, sale_starts_at: null, sale_ends_at: null, sale_label: null });
  if (Object.keys(simple).length) {
    const { error } = await g.supabase.from("products").update(simple).in("id", list);
    if (error) return { ok: false, error: error.message };
  }
  const pct = Number(patch.sale_percent);
  if (pct > 0 && pct < 95) {
    const { data, error } = await g.supabase.from("products").select("id, price, price_eur").in("id", list);
    if (error) return { ok: false, error: error.message };
    const ends = patch.sale_ends_at && !Number.isNaN(Date.parse(patch.sale_ends_at)) ? new Date(patch.sale_ends_at).toISOString() : null;
    const results = await Promise.all(
      (data ?? []).map((r) =>
        g.supabase
          .from("products")
          .update({
            sale_price: Math.round(Number(r.price) * (1 - pct / 100)),
            sale_price_eur: r.price_eur ? Math.round(Number(r.price_eur) * (1 - pct / 100)) : null,
            sale_starts_at: null,
            sale_ends_at: ends,
            sale_label: str(patch.sale_label, 40) || null,
          })
          .eq("id", r.id),
      ),
    );
    const bad = results.find((x) => x.error);
    if (bad?.error) return { ok: false, error: bad.error.message };
  }
  refresh();
  return { ok: true, done: list.length };
}

export async function deleteProduct(id: string): Promise<Result> {
  const g = await guard("products");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const { error } = await g.supabase.from("products").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

// Orders ---------------------------------------------------------------------------
export async function setOrderStatus(id: string, status: string, tracking?: string): Promise<Result> {
  const g = await guard("orders");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const { error } = await g.supabase.rpc("set_order_status", { p_order: id, p_status: status, p_tracking: tracking ? str(tracking, 80) : null });
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

/** Market mode: a sale in person. The order is written as delivered and the piece leaves the site at once. */
export async function marketSale(x: { product: string; price: number; currency: "PLN" | "EUR"; method: string; email?: string; note?: string }): Promise<Result> {
  const g = await guard("orders");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const { data, error } = await g.supabase.rpc("market_sale" as never, { p_product: str(x.product, 40), p_price: Math.round(Number(x.price) * 100) / 100, p_currency: x.currency === "EUR" ? "EUR" : "PLN", p_method: str(x.method, 12), p_email: str(x.email, 120) || null, p_note: str(x.note, 200) || null } as never);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true, id: (data as { order?: string } | null)?.order };
}

/** Send one of the house e-mails again (order, reading or app order): the database checks the caller is staff. */
export async function resendMail(event: string, ref: string): Promise<Result> {
  const g = await guard(event.startsWith("reading_") ? "readings" : event === "app_order_paid" ? "hovapp" : "orders");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const { data, error } = await g.supabase.rpc("resend_mail" as never, { p_event: event, p_ref: ref } as never);
  if (error) return { ok: false, error: error.message };
  const r = data as { ok?: boolean; error?: string } | null;
  return r?.ok ? { ok: true } : { ok: false, error: r?.error ?? "error" };
}

export async function saveOrderNotes(id: string, notes: string): Promise<Result> {
  const g = await guard("orders");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const { error } = await g.supabase.from("orders").update({ admin_notes: str(notes, 4000) }).eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

// Readings ---------------------------------------------------------------------------
export async function updateReading(id: string, patch: { status?: string; astrologer_note?: string; body?: string }): Promise<Result> {
  const g = await guard("readings");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const row: Record<string, string> = {};
  if (patch.status && ["pending", "paid", "cancelled", "refunded"].includes(patch.status)) row.status = patch.status;
  if (patch.astrologer_note !== undefined) row.astrologer_note = str(patch.astrologer_note, 8000);
  // The reading written by hand (Admin › Readings › Write the reading), Markdown of the house.
  if (patch.body !== undefined) { row.body = String(patch.body ?? "").slice(0, 200000); row.body_at = new Date().toISOString(); }
  const { error } = await g.supabase.from("readings").update(row).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/[locale]/admin/readings", "page");
  return { ok: true };
}

/** The voice message that goes with a written reading (file already in the private bucket `reading-voice`), or null to take it away. */
export async function setReadingVoice(id: string, path: string | null, secs: number | null): Promise<Result> {
  const g = await guard("readings");
  if (!g.ok) return { ok: false, error: "forbidden" };
  if (!/^[0-9a-f-]{36}$/.test(id) || (path !== null && !new RegExp(`^${id}/[0-9a-f-]{36}\\.[a-z0-9]{3,4}$`).test(path))) return { ok: false, error: "path" };
  const { error } = await g.supabase.from("readings").update({ voice_path: path, voice_secs: path ? Math.min(130, Math.max(1, Math.round(secs ?? 1))) : null } as never).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/[locale]/admin/readings", "page");
  return { ok: true };
}

// Users ------------------------------------------------------------------------------
/** Pause/restore accounts and switch the newsletter, for one or many users at once. */
export async function setUserFlags(ids: string[], flags: { blocked?: boolean; reason?: string; newsletter?: boolean }): Promise<Result> {
  const g = await guard("users");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const list = ids.filter((x) => /^[0-9a-f-]{36}$/.test(x)).slice(0, 500);
  if (!list.length) return { ok: false, error: "empty" };
  if (flags.blocked && list.includes(g.user.id)) return { ok: false, error: "self" };
  const { error } = await g.supabase.rpc("admin_set_user_flags", {
    p_users: list,
    p_blocked: flags.blocked ?? null,
    p_reason: flags.reason === undefined ? null : str(flags.reason, 500),
    p_newsletter: flags.newsletter ?? null,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/[locale]/admin/users", "page");
  return { ok: true };
}

export async function setUserRole(id: string, role: string): Promise<Result> {
  const g = await guard("settings"); // admins only
  if (!g.ok) return { ok: false, error: "forbidden" };
  if (!(ALL_ROLES as readonly string[]).includes(role)) return { ok: false, error: "role" };
  if (id === g.user.id && role !== "admin") return { ok: false, error: "self" };
  const { error } = await g.supabase.from("profiles").update((isScopeRole(role) ? { role: "customer", team_scope: SCOPE_ROLES[role] } : { role, team_scope: null }) as never).eq("id", id);
  // Admins are made and changed only by the super administrator (database rule guard_profile_role).
  if (error) return { ok: false, error: /super only/.test(error.message) ? "Solo il super amministratore / Only the super administrator / Tylko super administratorka" : error.message };
  revalidatePath("/[locale]/admin/users", "page");
  return { ok: true };
}

/** All the roles of a person together (N91b): the administration and any number of panels. The single roles of before become panels. */
export async function setRoles(id: string, r: { admin: boolean; desks: string[] }): Promise<Result> {
  const g = await guard("settings"); // admins only
  if (!g.ok) return { ok: false, error: "forbidden" };
  if (!/^[0-9a-f-]{36}$/.test(id)) return { ok: false, error: "id" };
  if (id === g.user.id && !r.admin) return { ok: false, error: "self" };
  const { error } = await g.supabase.from("profiles").update({ role: r.admin ? "admin" : "customer", team_scope: null, desks: DESK_IDS.filter((d) => r.desks.includes(d)) } as never).eq("id", id);
  if (error) return { ok: false, error: /super only/.test(error.message) ? "Solo il super amministratore / Only the super administrator / Tylko super administratorka" : error.message };
  revalidatePath("/[locale]/admin/users", "page"); revalidatePath("/[locale]/admin/desks", "page");
  return { ok: true };
}

/** The panels of a person (N90): who may read, moderate, run the shop or write; and how she appears on the site. Only administrators. */
export async function setDesks(id: string, desks: string[]): Promise<Result> {
  const g = await guard("desks");
  if (!g.ok) return { ok: false, error: "forbidden" };
  if (!/^[0-9a-f-]{36}$/.test(id)) return { ok: false, error: "id" };
  const { error } = await g.supabase.from("profiles").update({ desks: DESK_IDS.filter((d) => desks.includes(d)) } as never).eq("id", id);
  if (error) return { ok: false, error: /super only/.test(error.message) ? "Solo il super amministratore / Only the super administrator / Tylko super administratorka" : error.message };
  revalidatePath("/[locale]/admin/users", "page");
  return { ok: true };
}

// Journal ----------------------------------------------------------------------------
export type ArticleInput = {
  id?: string; slug?: string; category: string; cover: string; author: string;
  title: Record<string, string>; excerpt: Record<string, string>; body: Record<string, string>;
  status: string; published_at: string | null;
};

export async function saveArticle(a: ArticleInput): Promise<Result> {
  const g = await guard("journal");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const langs = ["en", "pl", "it"];
  const pick = (o: Record<string, string>, n: number) => Object.fromEntries(langs.map((l) => [l, str(o?.[l], n)]).filter(([, v]) => v));
  const title = pick(a.title, 200);
  if (!Object.keys(title).length) return { ok: false, error: "title" };
  const row = {
    slug: slugify(a.slug || title.en || title.pl || title.it || "") || crypto.randomUUID().slice(0, 8),
    category: str(a.category, 40) || "Style",
    cover: str(a.cover, 600) || null,
    author: str(a.author, 120) || "House of Venus",
    title,
    excerpt: pick(a.excerpt, 600),
    body: pick(a.body, 60000),
    status: a.status === "published" ? "published" : "draft",
    published_at: a.status === "published" ? (a.published_at ? new Date(a.published_at).toISOString() : new Date().toISOString()) : a.published_at ? new Date(a.published_at).toISOString() : null,
  };
  const q = a.id ? g.supabase.from("articles").update(row).eq("id", a.id).select("id").single() : g.supabase.from("articles").insert(row).select("id").single();
  const { data, error } = await q;
  if (error) return { ok: false, error: error.code === "23505" ? "slug" : error.message };
  refresh();
  return { ok: true, id: data.id };
}

export async function deleteArticle(id: string): Promise<Result> {
  const g = await guard("journal");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const { error } = await g.supabase.from("articles").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

// Categories ------------------
export type CategoryInput = { slug: string; name: Record<string, string>; sort: number; visible: boolean };

export async function saveCategory(c: CategoryInput): Promise<Result> {
  const g = await guard("categories");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const slug = slugify(c.slug).slice(0, 40);
  if (slug.length < 2) return { ok: false, error: "slug" };
  const name = Object.fromEntries(["pl", "en", "it"].map((l) => [l, str(c.name?.[l], 60)]));
  if (!name.pl && !name.en && !name.it) return { ok: false, error: "name" };
  const { error } = await g.supabase.from("product_categories").upsert({ slug, name, sort: Math.round(Number(c.sort) || 100), visible: !!c.visible, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

export async function deleteCategory(slug: string): Promise<Result> {
  const g = await guard("categories");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const { count } = await g.supabase.from("products").select("id", { count: "exact", head: true }).eq("category", slug);
  if (count) return { ok: false, error: "in_use" };
  const { error } = await g.supabase.from("product_categories").delete().eq("slug", slug);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

// Site texts ------------------
/** Saves one text in up to three languages; an empty value removes the edit (original text returns). */
export async function saveMessage(key: string, values: Record<string, string>): Promise<Result> {
  const g = await guard("content");
  if (!g.ok) return { ok: false, error: "forbidden" };
  if (!/^[A-Za-z0-9_.-]{1,200}$/.test(key)) return { ok: false, error: "key" };
  const later = g.role === "admin" && (await draftOn());
  for (const locale of ["pl", "en", "it"]) {
    if (!(locale in values)) continue;
    const v = String(values[locale] ?? "").slice(0, 20000);
    if (later) { const bad = await putDraft(g.supabase, g.user.id, "text", key, locale, v.trim() ? v : null); if (bad) return { ok: false, error: bad }; continue; }
    const { error } = v.trim()
      ? await g.supabase.from("site_messages").upsert({ locale, key, value: v, updated_at: new Date().toISOString() })
      : await g.supabase.from("site_messages").delete().eq("locale", locale).eq("key", key);
    if (error) return { ok: false, error: error.message };
  }
  refresh();
  return { ok: true };
}

// Oracle and other structured content ------------------
export async function saveContent(key: string, value: Record<string, unknown> | null): Promise<Result> {
  const g = await guard("oracle");
  if (!g.ok) return { ok: false, error: "forbidden" };
  if (!/^(tarot|classic|number|matrix|energy|numlore|arclore|skylore|stylelore|brain)\.[a-z0-9_-]{1,40}$/.test(key)) return { ok: false, error: "key" };
  const json = value ? JSON.stringify(value) : "";
  if (json.length > 50000) return { ok: false, error: "too_long" };
  const { error } = value
    ? await g.supabase.from("site_content").upsert({ key, value, updated_at: new Date().toISOString() })
    : await g.supabase.from("site_content").delete().eq("key", key);
  if (error) return { ok: false, error: error.message };
  if (key.startsWith("brain.")) await brainFix(true);
  refresh();
  return { ok: true };
}

/** The house texts of one card of the classic tarot in three languages (Admin › Tarot › Classic readings). */
export async function classicTexts(n: number): Promise<{ ok: true; base: Record<Lang, Record<string, string>> } | { ok: false }> {
  const g = await guard("oracle");
  if (!g.ok || !Number.isInteger(n) || n < 1 || n > 78) return { ok: false };
  const one = (l: Lang) => { const c = classicBase(n, l); return { up: c.up, rev: c.rev, loveUp: c.love[0], loveRev: c.love[1], workUp: c.work[0], workRev: c.work[1], moneyUp: c.money[0], moneyRev: c.money[1], self: c.self, tip: c.tip }; };
  return { ok: true, base: { pl: one("pl"), en: one("en"), it: one("it") } };
}

/** The house texts of the readings of numbers and Matrix (Admin › Numerology and Matrix › Texts of the readings). */
export async function loreTexts(kind: "numlore" | "arclore" | "skylore" | "stylelore"): Promise<{ ok: true; base: Record<string, Record<string, Record<Lang, string>>> } | { ok: false }> {
  const g = await guard("oracle");
  if (!g.ok) return { ok: false };
  const { numberLore } = await import("../brain/number-read"), { matrixLore } = await import("../brain/matrix-read");
  if (kind === "stylelore") return { ok: true, base: (await import("../brain/style-read")).styleLore };
  if (kind === "skylore") return { ok: true, base: (await import("../brain/sky-read")).skyLore };
  return { ok: true, base: kind === "numlore" ? numberLore : matrixLore };
}

// Site images ------------------
export async function saveMedia(key: string, url: string | null): Promise<Result> {
  const g = await guard("media");
  if (!g.ok) return { ok: false, error: "forbidden" };
  if (!/^[a-z0-9_.-]{1,60}$/.test(key)) return { ok: false, error: "key" };
  if (url && !/^(\/media\/|https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/)/.test(url)) return { ok: false, error: "url" };
  if (g.role === "admin" && (await draftOn())) { const bad = await putDraft(g.supabase, g.user.id, "media", key, "", url); return bad ? { ok: false, error: bad } : { ok: true }; }
  // What was there before stays among the choices of this picture (N99), and the new one wins over a choice made earlier.
  const [{ data: was }, { data: mp }] = await Promise.all([g.supabase.from("site_media").select("url").eq("key", key).maybeSingle(), g.supabase.from("site_settings").select("value").eq("key", "media_picks").maybeSingle()]);
  let picks = normalizeMediaPicks(mp?.value);
  for (const u of [picks.pick[key], was?.url as string | undefined]) if (u && u !== url) picks = keepOld(picks, key, u);
  if (picks.pick[key] || was?.url) { const { [key]: _gone, ...pick } = picks.pick; await g.supabase.from("site_settings").upsert({ key: "media_picks", value: { ...picks, pick } }); }
  const { error } = url
    ? await g.supabase.from("site_media").upsert({ key, url, updated_at: new Date().toISOString() })
    : await g.supabase.from("site_media").delete().eq("key", key);
  if (error) return { ok: false, error: error.message };
  // An upload switches «Custom» on, so it shows at once.
  if (url) {
    const { data: def } = await g.supabase.from("site_settings").select("value").eq("key", "media_defaults").maybeSingle();
    const v = (def?.value ?? {}) as { custom?: boolean };
    if (v.custom === false) await g.supabase.from("site_settings").upsert({ key: "media_defaults", value: { ...v, custom: true } });
  }
  refresh();
  return { ok: true };
}

/** N99: one of the ready pictures (or one used before) for a slot; null = the first one. Nothing is deleted, and «Custom» stays as it is. */
export async function pickMedia(key: string, url: string | null): Promise<Result> {
  const g = await guard("media");
  if (!g.ok) return { ok: false, error: "forbidden" };
  if (!/^[a-z0-9_.-]{1,60}$/.test(key)) return { ok: false, error: "key" };
  if (url && !okPicture(url)) return { ok: false, error: "url" };
  const { data } = await g.supabase.from("site_settings").select("value").eq("key", "media_picks").maybeSingle(), p = normalizeMediaPicks(data?.value), { [key]: _gone, ...rest } = p.pick;
  const { error } = await g.supabase.from("site_settings").upsert({ key: "media_picks", value: { ...p, pick: url ? { ...rest, [key]: url } : rest } });
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

// Text pages ------------------
export async function savePage(p: { slug: string; title: Record<string, string>; body: Record<string, string> }): Promise<Result> {
  const g = await guard("pages");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const slug = slugify(p.slug).slice(0, 60);
  if (!slug) return { ok: false, error: "slug" };
  const pick = (o: Record<string, string>, n: number) => Object.fromEntries(["pl", "en", "it"].map((l) => [l, String(o?.[l] ?? "").slice(0, n)]));
  const { error } = await g.supabase.from("site_pages").upsert({ slug, title: pick(p.title, 160), body: pick(p.body, 60000), updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

// Tarot decks ------------------
export type DeckInput = { slug: string; name: Record<string, string>; description: Record<string, string>; cover: string | null; back: string | null; cards: Record<string, string>; titles?: Deck["titles"]; active: boolean; sort: number };
const okUrl = (u: unknown) => typeof u === "string" && (u.startsWith("/media/") || u.startsWith("/files/decks/") || /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\//.test(u));

export async function saveDeck(d: DeckInput): Promise<Result> {
  const g = await guard("oracle");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const slug = slugify(d.slug).slice(0, 40);
  if (slug.length < 2) return { ok: false, error: "slug" };
  const pick = (o: Record<string, string>, n: number) => Object.fromEntries(["pl", "en", "it"].map((l) => [l, str(o?.[l], n)]));
  const cards = Object.fromEntries(Object.entries(d.cards ?? {}).filter(([k, v]) => /^([1-9]|[1-6]\d|7[0-8])$/.test(k) && okUrl(v)));
  // Names of the cards of this deck; an empty one means «the classic name». The house deck is named in the Cards tab.
  const titles = slug === "venus" ? {} : Object.fromEntries(
    Object.entries(d.titles ?? {}).filter(([k]) => /^([1-9]|1\d|2[0-2])$/.test(k))
      .map(([k, v]) => [k, Object.fromEntries(Object.entries(pick((v ?? {}) as Record<string, string>, 60)).filter(([, x]) => x))] as const)
      .filter(([, v]) => Object.keys(v).length),
  );
  if (d.active) {
    const { data } = await g.supabase.from("tarot_decks").select("slug, active, is_default");
    const others = (data ?? []).filter((x) => x.slug !== slug && (x.active || x.is_default)).length;
    const { data: lim } = await g.supabase.from("site_settings").select("value").eq("key", "decks_limit").maybeSingle();
    const limit = lim?.value == null ? 3 : Math.max(0, Number(lim.value) || 0);
    if (limit > 0 && others >= limit) return { ok: false, error: "max_active" };
  }
  const { data: existing } = await g.supabase.from("tarot_decks").select("builtin").eq("slug", slug).maybeSingle();
  const row = {
    slug,
    name: pick(d.name, 60),
    description: pick(d.description, 400),
    cover: okUrl(d.cover) ? d.cover : null,
    back: okUrl(d.back) || d.back === "#frame" ? d.back : null,
    // The built-in decks keep their own card files.
    ...(existing?.builtin ? {} : { cards }),
    titles,
    active: !!d.active,
    sort: Math.round(Number(d.sort) || 100),
    updated_at: new Date().toISOString(),
  };
  const { error } = await g.supabase.from("tarot_decks").upsert(row);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

/** E8: one card of a deck gets another picture (null = the one the deck came with). The Venus deck keeps its pictures with the texts of the card, the others in `cards`; a ready deck remembers its own as «_n». */
export async function replaceCard(slug: string, n: number, url: string | null): Promise<Result> {
  const g = await guard("oracle");
  if (!g.ok) return { ok: false, error: "forbidden" };
  if (!Number.isInteger(n) || n < 1 || n > 78 || (url !== null && !okUrl(url))) return { ok: false, error: "card" };
  if (slug === "venus") {
    const m = suitOf(n), key = m ? `tarot.${m.suit}-${m.rank}` : `tarot.${n}`, { data, error: e } = await g.supabase.from("site_content").select("value").eq("key", key).maybeSingle();
    if (e) return { ok: false, error: e.message };
    const v = { ...((data?.value ?? {}) as Record<string, unknown>) }; if (url) v.image = url; else delete v.image;
    return saveContent(key, Object.keys(v).length ? v : null);
  }
  const { data, error: e } = await g.supabase.from("tarot_decks").select("builtin, cards").eq("slug", slug).maybeSingle();
  if (e || !data) return { ok: false, error: e?.message ?? "deck" };
  const cards = { ...((data.cards ?? {}) as Record<string, string>) }, k = String(n);
  if (data.builtin) { if (url) { cards[`_${k}`] ??= cards[k] ?? ""; cards[k] = url; } else if (cards[`_${k}`] !== undefined) { if (cards[`_${k}`]) cards[k] = cards[`_${k}`]!; else delete cards[k]; delete cards[`_${k}`]; } } else if (url) cards[k] = url; else delete cards[k];
  const { error } = await g.supabase.from("tarot_decks").update({ cards, updated_at: new Date().toISOString() }).eq("slug", slug);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

export async function setDefaultDeck(slug: string): Promise<Result> {
  const g = await guard("oracle");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const { error: e1 } = await g.supabase.from("tarot_decks").update({ is_default: false }).eq("is_default", true);
  if (e1) return { ok: false, error: e1.message };
  const { error } = await g.supabase.from("tarot_decks").update({ is_default: true, active: true }).eq("slug", slug);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

export async function deleteDeck(slug: string): Promise<Result> {
  const g = await guard("oracle");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const { data } = await g.supabase.from("tarot_decks").select("builtin, is_default").eq("slug", slug).maybeSingle();
  if (data?.builtin || data?.is_default) return { ok: false, error: "protected" };
  const { error } = await g.supabase.from("tarot_decks").delete().eq("slug", slug);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

// Media library ------------------
/** Every image uploaded to the site's storage, newest first (staff only). */
export async function listMediaLibrary(): Promise<{ ok: true; items: { url: string; name: string; created_at: string }[] } | { ok: false; error: string }> {
  const { supabase, user, profile } = await getSession();
  if (!user || !profile || profile.role === "customer") return { ok: false, error: "forbidden" };
  const { data, error } = await supabase.rpc("admin_media_list", { p_limit: 800 });
  if (error) return { ok: false, error: error.message };
  const base = supabase.storage.from("media");
  return { ok: true, items: (data ?? []).map((r: { name: string; created_at: string }) => ({ name: r.name, created_at: r.created_at, url: base.getPublicUrl(r.name).data.publicUrl })) };
}

// Discount codes ------------------
export type DiscountInput = {
  id?: string; code: string; kind: "percent" | "fixed" | "shipping"; value: number; min_subtotal: number;
  starts_at: string | null; ends_at: string | null; max_uses: number | null; per_user: number; first_order_only: boolean; active: boolean; note: string;
};

export async function saveDiscount(d: DiscountInput): Promise<Result> {
  const g = await guard("discounts");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const code = String(d.code ?? "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 32);
  if (code.length < 3) return { ok: false, error: "code" };
  const kind = (["percent", "fixed", "shipping"] as const).includes(d.kind) ? d.kind : "percent";
  const value = Math.max(0, Number(d.value) || 0);
  if (kind === "percent" && (value <= 0 || value > 100)) return { ok: false, error: "value" };
  if (kind === "fixed" && value <= 0) return { ok: false, error: "value" };
  const date = (v: string | null) => (v && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);
  const row = {
    code,
    kind,
    value: kind === "shipping" ? 0 : value,
    min_subtotal: Math.max(0, Number(d.min_subtotal) || 0),
    starts_at: date(d.starts_at),
    ends_at: date(d.ends_at),
    max_uses: d.max_uses && d.max_uses > 0 ? Math.round(d.max_uses) : null,
    per_user: Math.max(1, Math.round(Number(d.per_user) || 1)),
    first_order_only: !!d.first_order_only,
    active: !!d.active,
    note: str(d.note, 300) || null,
  };
  const q = d.id ? g.supabase.from("discount_codes").update(row).eq("id", d.id) : g.supabase.from("discount_codes").insert(row);
  const { error } = await q;
  if (error) return { ok: false, error: error.code === "23505" ? "exists" : error.message };
  return { ok: true };
}

const FEAST = "sign_feast";
/** C23: the twelve codes «CAPRICORN-10», one for each sign, good only while the Sun is there, for the next twelve signs. Off = the codes stop working. Other codes with the same name are never touched. */
export async function saveSignFeast(on: boolean, percent: number): Promise<Result & { until?: string }> {
  const g = await guard("discounts");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const cfg = normalizeSignFeast({ on, percent }), db = () => g.supabase.from("discount_codes");
  const { data: old, error: e0 } = await db().select("id,code,note").or(`note.eq.${FEAST},code.in.(${SIGNS.map((s) => feastCode(s, cfg.percent)).join(",")})`);
  if (e0) return { ok: false, error: e0.message };
  const mine = (old ?? []).filter((x) => x.note === FEAST), taken = (old ?? []).find((x) => x.note !== FEAST);
  if (cfg.on && taken) return { ok: false, error: `exists: ${taken.code}` };
  if (mine.length) { const { error } = await db().update({ active: false }).in("id", mine.map((x) => x.id)); if (error) return { ok: false, error: error.message }; }
  if (cfg.on) {
    const year = feastYear(new Date());
    for (const y of year) {
      const row = { code: feastCode(y.sign, cfg.percent), kind: "percent" as const, value: cfg.percent, min_subtotal: 0, starts_at: y.from.toISOString(), ends_at: y.to.toISOString(), max_uses: null, per_user: 1, first_order_only: false, active: true, note: FEAST }, was = mine.find((x) => x.code === row.code);
      const { error } = await (was ? db().update(row).eq("id", was.id) : db().insert(row));
      if (error) return { ok: false, error: error.message };
    }
    cfg.until = year.at(-1)!.to.toISOString();
  }
  const r = await setSetting(FEAST, cfg);
  return r.ok ? { ok: true, until: cfg.until } : r;
}

export type GiftInput = { value: number; from: string; to: string; sign: string; /** D6: a card of the tarot, 1–22; empty = the theme of the sign. */ card?: string; message: string; ends_at: string | null; note: string };

/** Gift voucher: a single-use fixed code (source «gift») with its card fields; the card is at /gift/<code>. */
export async function createGift(d: GiftInput): Promise<Result & { code?: string }> {
  const g = await guard("discounts");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const value = Math.round(Math.max(0, Number(d.value) || 0));
  if (value <= 0) return { ok: false, error: "value" };
  const signs = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
  const sign = signs.includes(d.sign) ? d.sign : "";
  const code = `GIFT-${Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("")}`;
  const ends = d.ends_at && !Number.isNaN(Date.parse(d.ends_at)) ? new Date(d.ends_at).toISOString() : null;
  const { error } = await g.supabase.from("discount_codes").insert({
    code, kind: "fixed", value, min_subtotal: 0, ends_at: ends, max_uses: 1, per_user: 1, first_order_only: false, active: true, source: "gift",
    note: str(d.note, 300) || null,
    gift: { from: str(d.from, 80), to: str(d.to, 80), sign, ...(Number(d.card) >= 1 && Number(d.card) <= 22 ? { card: String(Math.round(Number(d.card))) } : {}), message: str(d.message, 600) },
  } as never);
  if (error) return { ok: false, error: error.message };
  return { ok: true, code };
}

export async function deleteDiscount(id: string): Promise<Result> {
  const g = await guard("discounts");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const { error } = await g.supabase.from("discount_codes").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// Customer notes ------------------
export async function saveCustomerNote(userId: string, notes: string, tags: string[]): Promise<Result> {
  const g = await guard("users");
  if (!g.ok) return { ok: false, error: "forbidden" };
  if (!/^[0-9a-f-]{36}$/.test(userId)) return { ok: false, error: "id" };
  const clean = [...new Set((tags ?? []).map((x) => str(x, 24).toLowerCase()).filter(Boolean))].slice(0, 12);
  const { error } = await g.supabase.from("customer_notes").upsert({ user_id: userId, notes: str(notes, 5000), tags: clean, updated_at: new Date().toISOString(), updated_by: g.user.id });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Venus match alerts for one piece: members with that Venus who opted in, and how many were told. */
export async function venusMatchCount(productId: string): Promise<{ members: number; sent: number } | null> {
  const g = await guard("products");
  if (!g.ok) return null;
  const { data } = await g.supabase.rpc("venus_match_count", { p_product: productId });
  const row = (data as { members: number; sent: number }[] | null)?.[0];
  return row ? { members: row.members ?? 0, sent: row.sent ?? 0 } : null;
}

/** Sends the "Venus match" e-mail (through the hov-mail function) to every opted-in member not told yet. */
export async function notifyVenusMatches(productId: string): Promise<{ ok: true; sent: number } | { ok: false; error: string }> {
  const g = await guard("products");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const { data, error } = await g.supabase.rpc("notify_venus_matches", { p_product: productId });
  if (error) return { ok: false, error: error.message };
  return { ok: true, sent: Number(data ?? 0) };
}

/** A message from the house to a chosen audience (the bell on the site). */
export async function broadcastNotification(input: { audience: Record<string, unknown>; title: Record<string, string>; body: Record<string, string>; href: string }): Promise<{ ok: true; sent: number } | { ok: false; error: string }> {
  const g = await guard("notifications");
  if (!g.ok) return { ok: false, error: "forbidden" };
  const clip = (o: Record<string, string>, n: number) => Object.fromEntries(["pl", "en", "it"].map((l) => [l, String(o?.[l] ?? "").trim().slice(0, n)]));
  const href = String(input.href ?? "").trim();
  const { data, error } = await g.supabase.rpc("admin_broadcast", {
    p_audience: input.audience,
    p_title: clip(input.title, 120),
    p_body: clip(input.body, 400),
    p_href: href.startsWith("/") || href.startsWith("https://") ? href.slice(0, 300) : "",
    p_icon: "",
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, sent: Number(data ?? 0) };
}

export async function unsendNotification(batch: number): Promise<{ ok: boolean }> {
  const g = await guard("notifications");
  if (!g.ok) return { ok: false };
  const { error } = await g.supabase.rpc("admin_unsend", { p_batch: batch });
  return { ok: !error };
}

// Legal pages & withdrawals (Admin › Legal & cookies) ------------------
const LEGAL_OK = ["terms", "privacy", "cookies", "withdrawal", "shipping", "accessibility", "ai", "legal"];
/** Saves the text of a legal document per language; an empty language falls back to the built-in template. */
export async function saveLegalPage(p: { slug: string; title: Record<string, string>; body: Record<string, string> }): Promise<Result> {
  const g = await guard("legal");
  if (!g.ok || g.role !== "admin") return { ok: false, error: "forbidden" };
  if (!LEGAL_OK.includes(p.slug)) return { ok: false, error: "slug" };
  const pick = (o: Record<string, string>, n: number) => Object.fromEntries(["pl", "en", "it"].map((l) => [l, String(o?.[l] ?? "").slice(0, n)]));
  const { error } = await g.supabase.from("site_pages").upsert({ slug: `legal-${p.slug}`, title: pick(p.title, 160), body: pick(p.body, 120000), updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

export type ReturnPatch = { status?: string; admin_note?: string; reply?: string; arrived_on?: string | null; checked_on?: string | null; state?: string | null; refund?: number | null; refund_currency?: string; refunded_on?: string | null };
/** A step of a return. The database tells the client (trigger withdrawal_step). */
export async function saveReturn(id: string, p: ReturnPatch): Promise<Result> {
  const g = await guard("legal");
  if (!g.ok) return { ok: false, error: "forbidden" };
  if (p.status && !["new", "accepted", "done", "rejected"].includes(p.status)) return { ok: false, error: "status" };
  const day = (v: unknown) => (v == null ? null : /^\d{4}-\d\d-\d\d$/.test(String(v)) ? String(v) : undefined), row: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (p.status) row.status = p.status;
  if (p.admin_note !== undefined) row.admin_note = str(p.admin_note, 2000);
  if (p.reply !== undefined) row.reply = str(p.reply, 3000) || null;
  for (const k of ["arrived_on", "checked_on", "refunded_on"] as const) if (p[k] !== undefined && day(p[k]) !== undefined) row[k] = day(p[k]);
  if (p.state !== undefined) row.state = p.state ? str(p.state, 200) : null;
  if (p.refund !== undefined) row.refund = p.refund == null ? null : Math.min(99999999, Math.max(0, Math.round(Number(p.refund) * 100) / 100 || 0));
  if (p.refund_currency) row.refund_currency = p.refund_currency === "EUR" ? "EUR" : "PLN";
  const { error } = await g.supabase.from("withdrawals").update(row as never).eq("id", id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

// Master options (super admin only) ------------------------------------------------
export async function saveMaster(value: { off: string[]; priv?: boolean; mine?: boolean }): Promise<Result> {
  const { supabase, user, profile } = await getSession();
  if (!user || !(profile as { super?: boolean } | null)?.super) return { ok: false, error: "forbidden" };
  const off = Array.isArray(value?.off) ? value.off.filter((x) => typeof x === "string" && x !== "master").slice(0, 80) : [];
  const { error } = await supabase.from("site_settings").upsert({ key: "master", value: { off, priv: value?.priv !== false, mine: value?.mine === true } });
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}
