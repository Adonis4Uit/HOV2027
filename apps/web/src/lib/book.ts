/** «My book» (N93): what it costs (setting «book»), the orders and the check that a bought book stays the same person's. */
import type { Born } from "./born";
import { supabaseBrowser } from "./supabase/client";

export { BOOK_DEFAULT, type BookCfg, normalizeBook } from "./book-cfg";

export type BookPrice = { free: boolean; pln: number; eur: number; oldPln?: number; oldEur?: number; until?: string };
export type BookOrder = { id: string; number: number; email: string | null; kind: "me" | "gift"; status: "pending" | "paid" | "cancelled" | "refunded"; method: string; currency: "PLN" | "EUR"; price: number; is_test: boolean; seal: string | null; changes: number; made: number; made_at: string | null; created_at: string; paid_at: string | null };
export const BOOK_COLS = "id, number, email, kind, status, method, currency, price, is_test, seal, changes, made, made_at, created_at, paid_at";
type Rpc = { data: unknown; error: { message: string } | null };
const rpc = async (name: string, args: object = {}) => (await supabaseBrowser().rpc(name as never, args as never)) as unknown as Rpc;

export async function bookPrice(): Promise<BookPrice | null> { const { data, error } = await rpc("book_price"); return error ? null : (data as BookPrice); }
export async function myBooks(uid: string): Promise<BookOrder[]> {
  const { data } = (await supabaseBrowser().from("book_orders" as never).select(BOOK_COLS).eq("user_id" as never, uid as never).order("created_at", { ascending: false }).limit(60)) as unknown as { data: BookOrder[] | null };
  return data ?? [];
}
export async function orderBook(kind: "me" | "gift", currency: string, lang: string, method: string, consent: boolean): Promise<{ order?: BookOrder; error?: string }> {
  // The name of the person is never part of the order: the book is put together in the browser.
  const { data, error } = await rpc("book_order", { p_kind: kind, p_name: "", p_currency: currency, p_lang: lang, p_method: method, p_consent: consent });
  return error ? { error: error.message } : { order: data as BookOrder };
}
/** Two characters computed from date, hour and place: enough to see that it is still the same book, too few to go back to the details. */
export async function sealOf(b: Born): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${b.date}|${b.time}|${b.city?.id ?? ""}`));
  return new Uint8Array(h)[0]!.toString(16).padStart(2, "0");
}
export async function openBook(id: string, seal: string): Promise<{ ok: boolean; left: number } | null> { const { data, error } = await rpc("book_open", { p_id: id, p_seal: seal }); return error ? null : (data as { ok: boolean; left: number }); }
/** Which paid book to use for these details: the one already made with them, then a new one, then one that can still be corrected. */
export const pickBook = (list: BookOrder[], kind: "me" | "gift", seal: string, max: number) => { const l = list.filter((x) => x.status === "paid" && x.kind === kind); return l.find((x) => x.seal === seal) ?? l.find((x) => !x.seal) ?? l.find((x) => x.changes < max) ?? null; };
export const bookAdmin = (id: string, act: "paid" | "cancel" | "refund") => rpc("book_admin", { p_id: id, p_do: act });
export const giveBook = (email: string, kind: "me" | "gift") => rpc("book_give", { p_email: email, p_kind: kind });
