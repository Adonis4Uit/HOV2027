"use client";
/** Browser calls of the AI generators: the order (RPC `gen_order`), the writing (edge function `hov-gen`), the reading. */
import { supabaseBrowser } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import type { GenOrder, GenProduct } from "./gen";

async function fn<T>(body: unknown, ms = 60_000): Promise<T> {
  const ctl = new AbortController();
  const timer = window.setTimeout(() => ctl.abort(), ms);
  try {
    const { data } = await supabaseBrowser().auth.getSession();
    const tok = data.session?.access_token;
    const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-gen`, { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: JSON.stringify(body) });
    return ((await r.json().catch(() => null)) ?? { ok: false, error: `http${r.status}` }) as T;
  } catch {
    return { ok: false, error: "net" } as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export type OrderIn = { product: string; input: Record<string, unknown>; lang: string; voice: string; gift: Record<string, string> | null; invoice: Record<string, string> | null; consent: boolean; method: string; currency: string; email?: string };
export type OrderOut = { ok: boolean; id?: string; number?: number; status?: string; price?: number; currency?: string; method?: string; need?: string; cost?: number; error?: string };

export async function genOrder(o: OrderIn): Promise<OrderOut> {
  const { data, error } = await supabaseBrowser().rpc("gen_order", { p_product: o.product, p_input: o.input, p_lang: o.lang, p_voice: o.voice, p_gift: o.gift, p_invoice: o.invoice, p_consent: o.consent, p_method: o.method, p_currency: o.currency, p_email: o.email ?? null });
  if (error) return { ok: false, error: error.message.replace(/^.*?:\s*/, "").slice(0, 40) };
  return data as OrderOut;
}
/** The reports included in Premium: is it active, how many a month, how many are left this month. */
export type GenPremium = { active: boolean; per: number; left: number };
export async function genPremium(): Promise<GenPremium | null> {
  const { data, error } = await supabaseBrowser().rpc("gen_premium");
  return error ? null : (data as GenPremium);
}
/** Idea 48: the reports of a year ago that can be ordered again for less (empty while the switch is off). */
export type GenAgain = { product: string; id: string; at: string; percent: number };
export async function genAgain(): Promise<GenAgain[]> {
  const { data, error } = await supabaseBrowser().rpc("gen_again" as never);
  return error || !Array.isArray(data) ? [] : (data as unknown as GenAgain[]);
}
export const genStart = (id: string, again = false, model?: string) => fn<{ ok: boolean; status?: string; error?: string }>({ op: "generate", id, again, model });
/** The house (Admin › Generators › Problems): tell the buyer, refund (Venus Point at once, money marked done), mark handled. */
/** «Explain it simply»: a part of the buyer's own report in plain words (14 a day per report). */
export const genExplain = (id: string, part: string) => fn<{ ok: boolean; text?: string; error?: string }>({ op: "explain", id, part });
export const genNotify = (id: string, kind: "retry" | "refunded" | "refund_due" | "failed" | "ready") => fn<{ ok: boolean; error?: string }>({ op: "notify", id, kind });
export const genRefund = (id: string) => fn<{ ok: boolean; kind?: string; error?: string }>({ op: "refund", id });
export const genResolve = (id: string, refund = false) => fn<{ ok: boolean; error?: string }>({ op: "resolve", id, refund });
export const genTest = (product: string, def: GenProduct, input: Record<string, unknown>, lang: string, voice: string, model?: string, show = false) =>
  fn<{ ok: boolean; text?: string; model?: string; ms?: number; cost?: number | null; error?: string; system?: string; prompt?: string }>({ op: "test", product, def, input, lang, voice, model, show }, 200_000);

/** The models the writer would try for a product, in order, with how each is paid (staff only). */
export const genChain = (product: string, def: GenProduct, policy: unknown) =>
  fn<{ ok: boolean; chain?: { m: string; billing: string }[]; error?: string }>({ op: "test", product, def, policy, chain: true }, 60_000);

export async function genGet(id: string): Promise<GenOrder | null> {
  const { data } = await supabaseBrowser().from("gen_orders").select("*").eq("id", id).maybeSingle();
  return (data as GenOrder | null) ?? null;
}
export async function genMine(): Promise<GenOrder[]> {
  const sb = supabaseBrowser();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return [];
  const { data } = await sb.from("gen_orders").select("*").eq("user_id", u.user.id).order("created_at", { ascending: false }).limit(100);
  return (data as GenOrder[] | null) ?? [];
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** A clean printable page of the report: the phone or the browser saves it as PDF. */
export function printReport(title: string, body: string, kicker: string, foot: string) {
  const w = window.open("", "_blank");
  if (!w) return;
  const html = body.split(/\n{2,}|\n(?=## )/).map((p) => { const s = p.trim(); return !s ? "" : s.startsWith("## ") ? `<h2>${esc(s.slice(3))}</h2>` : `<p>${esc(s)}</p>`; }).join("");
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{margin:18mm}body{font:15.5px/1.65 Georgia,serif;color:#1c1424;max-width:40rem;margin:2.5rem auto;padding:0 1.5rem}.cov{border:1px solid #d8c39a;border-radius:18px;padding:2.2rem 2rem;margin-bottom:2rem;background:linear-gradient(160deg,#fbf6ee,#f3e8f3)}h1{font-size:2.1rem;line-height:1.1;margin:.4rem 0 0}h2{font-size:1.25rem;margin:1.8rem 0 .4rem;color:#4a2a5a;break-after:avoid}p{margin:.5rem 0;orphans:3;widows:3}small{letter-spacing:.28em;text-transform:uppercase;color:#8A6A33;font:11px sans-serif}footer{margin-top:3rem;font:11px sans-serif;color:#8A6A33;border-top:1px solid #e6d8bd;padding-top:.8rem}</style></head><body><div class="cov"><small>${esc(kicker)}</small><h1>${esc(title)}</h1></div>${html}<footer>${esc(foot)}<br>House of Venus · houseofvenus.pl</footer><script>setTimeout(function(){print()},450)</script></body></html>`);
  w.document.close();
}
