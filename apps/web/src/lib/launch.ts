import "server-only";
import { mailLight, type LaunchRow } from "./launch-text";
import type { SiteSettings } from "./settings";
import type { getSession } from "./supabase/server";

type Sb = Awaited<ReturnType<typeof getSession>>["supabase"];
/** The check digit of a Polish tax number (NIP): a number made of zeros is not one. */
export const nipOk = (v: string) => { const d = v.replace(/\D/g, ""); if (d.length !== 10 || /^0+$/.test(d)) return false; const w = [6, 5, 7, 2, 3, 4, 5, 6, 7]; return w.reduce((a, x, i) => a + x * Number(d[i]), 0) % 11 === Number(d[9]); };
const ibanOk = (v: string) => { const s = v.replace(/\s/g, "").toUpperCase(), full = /^\d{26}$/.test(s) ? `PL${s}` : s; if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(full)) return false; const n = (full.slice(4) + full.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55)); let m = 0; for (const c of n) m = (m * 10 + Number(c)) % 97; return m === 1; };
const phoneOk = (v: string) => { const d = v.replace(/\D/g, ""); return d.length >= 9 && !/^(48)?0+$/.test(d); };

/** F1 «Ready to open»: everything that is still missing before the real launch, looked at now. `done` = the rows a person ticks by hand. */
export async function launchRows(supabase: Sb, s: SiteSettings, done: Record<string, string>): Promise<LaunchRow[]> {
  const n = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0, head = { count: "exact" as const, head: true };
  const [{ data: pieces }, samples, trials, { data: check }, { data: links }, late, points, { data: pages }, { data: mail }] = await Promise.all([
    supabase.from("products").select("title, images, price, status, i18n, size, condition").limit(1000),
    n(supabase.from("reviews").select("id", head).eq("is_sample", true)),
    n(supabase.from("orders").select("id", head).eq("is_test", true)),
    supabase.from("site_checks" as never).select("bad, started_at, results").not("done_at", "is", null).order("started_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("site_links" as never).select("dead").not("done_at", "is", null).order("id", { ascending: false }).limit(1).maybeSingle(),
    n(supabase.from("readings").select("id", head).eq("status", "paid").is("body", null)),
    supabase.rpc("restore_list" as never),
    supabase.from("site_pages").select("slug"),
    supabase.from("email_log").select("status").order("id", { ascending: false }).limit(10),
  ]);
  const P = (pieces ?? []) as { title: string; images: string[] | null; price: number | null; status: string; size: string | null; condition: string | null }[], sale = P.filter((p) => p.status === "available");
  const trial = P.filter((p) => (p.images ?? []).some((i) => i.startsWith("/media/products/"))), c = s.contact, r: LaunchRow[] = [];
  const add = (k: string, g: LaunchRow["g"], ok: boolean, href: string, v: string | number = "", o: Partial<LaunchRow> = {}) => r.push({ k, g, ok, href, v, ...o }), hand = (k: string, g: LaunchRow["g"], href: string) => r.push({ k, g, ok: !!done[k], href, v: done[k] ?? "", hand: true });
  add("samples", "shop", !trial.length, "/admin/products", trial.length);
  add("enough", "shop", sale.length - trial.filter((p) => p.status === "available").length >= 1, "/admin/products", sale.length - trial.filter((p) => p.status === "available").length);
  const poor = sale.filter((p) => !p.price || !p.size || !p.condition || !(p.images ?? []).length); add("poor", "shop", !poor.length, "/admin/products?tab=table", poor.length, { names: poor.slice(0, 4).map((p) => p.title) });
  add("shopOn", "shop", s.shopEnabled, "/admin/settings"); add("noteShop", "shop", !s.legal.notices.shop.on, "/admin/legal"); add("reviews", "shop", !samples, "/admin/community", samples);
  add("iban", "pay", ibanOk(s.payment.iban), "/admin/settings"); add("blik", "pay", phoneOk(s.payment.blik_phone), "/admin/settings", "", { soft: true }); add("testMode", "pay", !s.testMode.site && !s.testMode.app, "/admin/labtest"); hand("stripe", "pay", "/admin/settings");
  add("ship", "ship", s.shipping.pl > 0 && s.shipping.eu > 0, "/admin/settings", `${s.shipping.pl} / ${s.shipping.eu} zł`); hand("carrier", "ship", "/admin/settings"); hand("pack", "ship", "/admin/guides");
  add("nip", "firm", nipOk(c.nip ?? ""), "/admin/settings", c.nip ?? ""); add("phone", "firm", phoneOk(c.phone ?? ""), "/admin/settings", c.phone ?? ""); add("address", "firm", /\d/.test(c.address ?? "") && /\d{2}-\d{3}/.test(c.address ?? ""), "/admin/settings", c.address ?? "");
  const slugs = (pages ?? []).map((p) => p.slug as string); add("pages", "legal", ["terms", "privacy", "shipping"].every((x) => slugs.includes(x)), "/admin/pages"); hand("legalRead", "legal", "/admin/legal"); hand("cookies", "legal", "/admin/legal"); add("noteApp", "legal", !s.legal.notices.app.on, "/admin/legal", "", { soft: true });
  const ck = check as { bad?: number; started_at?: string } | null; add("night", "site", !!ck && !ck.bad, "/admin/today?tab=morning", ck?.bad ?? ""); add("links", "site", !(links as { dead?: number } | null)?.dead, "/admin/today?tab=links", (links as { dead?: number } | null)?.dead ?? "");
  add("maint", "site", !s.maintenance.enabled, "/admin/settings"); add("emergency", "site", !s.emergency.pay && !s.emergency.ai && !s.emergency.join, "/admin/control?t=emergency"); add("trials", "site", !trials, "/admin/control?t=trials", trials);
  add("mail", "site", mailLight((mail ?? []).map((m) => String(m.status))), "/admin/emails"); add("late", "site", !late, "/admin/readings", late);
  const pts = (points.data ?? []) as { at?: string }[]; add("restore", "site", pts.some((p) => Date.now() - +new Date(p.at ?? 0) < 7 * 86_400_000), "/admin/control?t=restore"); hand("walk", "site", "/admin/control?t=walk"); hand("texts", "site", "/admin/content");
  add("ai", "site", Object.keys(s.aiCaps).some((k) => k !== "on"), "/admin/control?t=ai", "", { soft: true });
  return r;
}
