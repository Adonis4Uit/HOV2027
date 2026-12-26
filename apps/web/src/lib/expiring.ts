import type { SupabaseClient } from "@supabase/supabase-js";
import { type PieceI18n, pieceText } from "./piece-i18n";
import type { Campaign } from "./campaigns";

/** What is about to expire (idea E31): one list with everything that ends by itself. Read with the session of who looks: a table that person may not read simply gives nothing. */
export const EXP_KINDS = ["code", "sale", "velvet", "hold", "gift", "points", "premium", "auction", "campaign", "plan"] as const;
export type ExpKind = (typeof EXP_KINDS)[number];
export type Expiring = { id: string; kind: ExpKind; at: string; name: string; note: string; href: string; warn?: boolean };
type L = "pl" | "en" | "it";
const w = (pl: string, en: string, it: string): Record<L, string> => ({ pl, en, it });
const N = { used: w("użyty {a} razy", "used {a} times", "usato {a} volte"), never: w("jeszcze nieużyty", "not used yet", "non ancora usato"), back: w("wraca do poprzedniego stanu", "goes back to how it was", "torna com'era prima"), starts: w("zaczyna się", "starts", "comincia"), who: w("dla: {a}", "for: {a}", "per: {a}"), pts: w("{a} punktów czeka na odbiór", "{a} points waiting to be taken", "{a} punti che aspettano di essere presi"), hold: w("odłożona dla: {a}", "kept aside for: {a}", "messo da parte per: {a}"), ends: w("koniec aukcji", "the auction closes", "l'asta chiude") };

export async function expiring(db: SupabaseClient, L: L, campaigns: Campaign[], days = 60): Promise<Expiring[]> {
  // The generated types do not know every table yet.
  const from = new Date(Date.now() - 3 * 86_400_000).toISOString(), to = new Date(Date.now() + days * 86_400_000).toISOString();
  const span = (t: string, cols: string, col: string) => db.from(t).select(cols).gte(col, from).lte(col, to).order(col).limit(120);
  const [codes, sales, velvet, holds, gifts, points, premium, auctions, planned] = await Promise.all([
    span("discount_codes", "id, code, uses, ends_at, kind, value, source, note, only_user", "ends_at").eq("active", true),
    span("products", "id, title, i18n, price, sale_price, sale_ends_at", "sale_ends_at").not("sale_price", "is", null).neq("status", "sold"),
    span("products", "id, title, i18n, velvet_until", "velvet_until").neq("status", "sold"),
    span("piece_holds", "product_id, user_id, expires_at", "expires_at"),
    span("club_gifts", "user_id, code, percent, points, ends_at", "ends_at"),
    span("point_gifts", "id, amount, note, expires_at, from_user", "expires_at").eq("status", "open"),
    span("app_profiles", "id, premium_until", "premium_until"),
    span("auctions", "id, title, ends_at, status", "ends_at").eq("status", "live"),
    db.from("planned_changes").select("id, label, at, back_at, status, what").in("status", ["waiting", "on"]).limit(200),
  ]).then((r) => r.map((x) => (x.data ?? []) as unknown as Record<string, unknown>[]));
  const ids = [...new Set([...codes!.map((x) => x.only_user), ...holds!.map((x) => x.user_id), ...gifts!.map((x) => x.user_id), ...points!.map((x) => x.from_user), ...premium!.map((x) => x.id)].filter(Boolean))] as string[], held = holds!.map((x) => x.product_id) as string[];
  const [people, pieces] = await Promise.all([
    ids.length ? db.from("profiles").select("id, full_name, email").in("id", ids.slice(0, 200)) : Promise.resolve({ data: [] }),
    held.length ? db.from("products").select("id, title, i18n").in("id", held) : Promise.resolve({ data: [] }),
  ]);
  const who = (id: unknown) => { const p = ((people.data ?? []) as { id: string; full_name: string | null; email: string | null }[]).find((x) => x.id === id); return p?.full_name || p?.email || ""; };
  const piece = (r?: Record<string, unknown>) => (r ? pieceText("title", String(r.title ?? ""), r.i18n as PieceI18n | null, L) : "…"), s = (v: unknown) => String(v ?? ""), put = (t: Record<L, string>, a: unknown) => t[L].replace("{a}", s(a));
  const now = Date.now(), end = now + days * 86_400_000, out: Expiring[] = [
    ...codes!.map((x) => ({ id: s(x.id), kind: "code" as const, at: s(x.ends_at), name: s(x.code), note: [x.only_user && who(x.only_user) ? put(N.who, who(x.only_user)) : "", Number(x.uses) ? put(N.used, x.uses) : N.never[L]].filter(Boolean).join(", "), href: "/admin/discounts", warn: !Number(x.uses) })),
    ...sales!.map((x) => ({ id: `s${x.id}`, kind: "sale" as const, at: s(x.sale_ends_at), name: piece(x), note: `${s(x.sale_price)} → ${s(x.price)} PLN`, href: `/admin/products/${x.id}` })),
    ...velvet!.map((x) => ({ id: `v${x.id}`, kind: "velvet" as const, at: s(x.velvet_until), name: piece(x), note: "", href: `/admin/products/${x.id}` })),
    ...holds!.map((x) => ({ id: `h${x.product_id}${x.user_id}`, kind: "hold" as const, at: s(x.expires_at), name: piece(((pieces.data ?? []) as Record<string, unknown>[]).find((p) => p.id === x.product_id)), note: put(N.hold, who(x.user_id)), href: `/admin/products/${x.product_id}`, warn: true })),
    ...gifts!.map((x) => ({ id: `g${x.user_id}${x.ends_at}`, kind: "gift" as const, at: s(x.ends_at), name: [Number(x.percent) ? `−${x.percent}%` : "", s(x.code)].filter(Boolean).join(" · ") || "…", note: put(N.who, who(x.user_id)), href: `/admin/users/${x.user_id}` })),
    ...points!.map((x) => ({ id: `p${x.id}`, kind: "points" as const, at: s(x.expires_at), name: who(x.from_user) || "…", note: put(N.pts, x.amount), href: `/admin/users/${x.from_user}` })),
    ...premium!.map((x) => ({ id: `u${x.id}`, kind: "premium" as const, at: s(x.premium_until), name: who(x.id) || "…", note: "", href: `/admin/users/${x.id}` })),
    ...auctions!.map((x) => ({ id: `a${x.id}`, kind: "auction" as const, at: s(x.ends_at), name: s(x.title), note: N.ends[L], href: "/admin/extras" })),
    ...campaigns.filter((c) => c.on && c.until).map((c) => ({ id: `c${c.slug}`, kind: "campaign" as const, at: c.until, name: c.title[L] || c.title.pl || c.slug, note: "", href: "/admin/pages?tab=campaigns" })),
    ...planned!.flatMap((x) => [x.status === "waiting" ? { id: `w${x.id}`, kind: "plan" as const, at: s(x.at), name: s(x.label), note: N.starts[L], href: "/admin/plan" } : null, x.back_at ? { id: `b${x.id}`, kind: "plan" as const, at: s(x.back_at), name: s(x.label), note: N.back[L], href: "/admin/plan" } : null]).filter((x) => !!x),
  ];
  return out.filter((x) => { const t = Date.parse(x.at); return t > now - 3 * 86_400_000 && t < end; }).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}
