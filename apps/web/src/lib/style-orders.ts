/** Orders of the Matrix pack and of the consultations of style (N103), as the browser asks for them. */
import type { StyleKind } from "./arc-cfg";
import { supabaseBrowser } from "./supabase/client";

export type StylePrice = { on: boolean; free: boolean; pln: number; eur: number; points: number };
export type StylePhoto = { path: string; k?: string; note?: string; v?: "yes" | "maybe" | "no"; w?: string };
export type StyleReport = { intro?: string; keep?: string; change?: string; missing?: { t: string; url?: string; price?: string }[]; looks?: { t: string; paths: string[] }[]; close?: string };
export type StyleOrder = {
  id: string; number: number; user_id: string | null; email: string | null; kind: StyleKind; status: "pending" | "paid" | "cancelled" | "refunded"; step: "form" | "dates" | "set" | "work" | "done"; lang: string; price: number; pln: number; points: number; currency: "PLN" | "EUR"; method: string | null;
  form: Record<string, unknown>; photos: StylePhoto[]; dates: string[]; at: string | null; place: string | null; report: StyleReport; report_at: string | null; support_until: string | null; is_test: boolean; taken_by: string | null; expires_at: string | null; created_at: string; paid_at: string | null;
};
export type StyleMessage = { id: number; order_id: string; author: string | null; team: boolean; body: string; created_at: string };
export const STYLE_COLS = "id, number, user_id, email, kind, status, step, lang, price, pln, points, currency, method, form, photos, dates, at, place, report, report_at, support_until, is_test, taken_by, expires_at, created_at, paid_at";
type Rpc<T> = { data: T | null; error: { message: string } | null };
const rpc = async <T,>(name: string, args: object = {}) => (await supabaseBrowser().rpc(name as never, args as never)) as unknown as Rpc<T>;
const err = (m?: string) => ["auth_required", "blocked", "off", "consent", "house_closed_pay", "long", "already", "too_many", "photo", "when", "state", "late", "not_allowed", "missing"].find((x) => m?.includes(x)) ?? "net";

export async function stylePrices(): Promise<Record<StyleKind, StylePrice> | null> { const { data, error } = await rpc<Record<StyleKind, StylePrice>>("style_price"); return error ? null : data; }
export async function myStyleOrders(uid: string): Promise<StyleOrder[] | null> { const { data, error } = (await supabaseBrowser().from("style_orders" as never).select(STYLE_COLS).eq("user_id" as never, uid as never).order("created_at", { ascending: false }).limit(60)) as unknown as Rpc<StyleOrder[]>; return error ? null : (data ?? []); }
export async function orderStyle(kind: StyleKind, o: { method: string; currency: string; lang: string; consent: boolean; form?: object }): Promise<{ order?: StyleOrder; error?: string }> {
  const { data, error } = await rpc<StyleOrder>("style_order", { p_kind: kind, p_method: o.method, p_currency: o.currency, p_lang: o.lang, p_form: o.form ?? {}, p_consent: o.consent });
  return error || !data ? { error: err(error?.message) } : { order: data };
}
const act = async (name: string, args: object): Promise<{ order?: StyleOrder; error?: string }> => { const { data, error } = await rpc<StyleOrder>(name, args); return error || !data ? { error: err(error?.message) } : { order: data }; };
export const styleMine = (id: string, what: "form" | "send" | "pick" | "cancel", p: object = {}) => act("style_mine", { p_id: id, p_do: what, p });
export const styleDo = (id: string, what: "paid" | "cancel" | "refund" | "take" | "dates" | "photo" | "report" | "publish", p: object = {}) => act("style_do", { p_id: id, p_do: what, p });
export async function styleSay(id: string, body: string): Promise<{ message?: StyleMessage; error?: string }> { const { data, error } = await rpc<StyleMessage>("style_say", { p_id: id, p_body: body }); return error || !data ? { error: err(error?.message) } : { message: data }; }
export async function styleMessages(id: string): Promise<StyleMessage[]> { const { data } = (await supabaseBrowser().from("style_messages" as never).select("id, order_id, author, team, body, created_at").eq("order_id" as never, id as never).order("id").limit(400)) as unknown as Rpc<StyleMessage[]>; return data ?? []; }
/** Addresses that last an hour for private photographs. */
export async function photoUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data } = await supabaseBrowser().storage.from("style-photos").createSignedUrls(paths, 3600);
  return Object.fromEntries((data ?? []).flatMap((x) => (x.path && x.signedUrl ? [[x.path, x.signedUrl] as const] : [])));
}
export async function dropPhoto(path: string) { await supabaseBrowser().storage.from("style-photos").remove([path]); }
/** A photograph made small on the device (1600 px, without the data of the camera), then sent to the private folder of its owner. */
export async function sendPhoto(uid: string, order: string, f: File): Promise<string | null> {
  try {
    const b = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height); b.close();
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.82)); if (!blob) return null;
    const path = `${uid}/${order}/${crypto.randomUUID()}.jpg`, { error } = await supabaseBrowser().storage.from("style-photos").upload(path, blob, { contentType: "image/jpeg" });
    return error ? null : path;
  } catch { return null; }
}
