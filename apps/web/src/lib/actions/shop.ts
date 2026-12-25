"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type PlaceOrderResult = { ok: true; id: string; number: number } | { ok: false; error: string };

/** Places the order through the database function that locks and reserves each 1-of-1 piece. */
export async function placeOrder(input: {
  productIds: string[];
  method: "pl" | "eu" | "pickup";
  currency: "PLN" | "EUR";
  notes: string;
  address: Record<string, string>;
  code?: string;
  /** A gift: the day it should arrive (YYYY-MM-DD). */
  deliverOn?: string | null;
}): Promise<PlaceOrderResult> {
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, error: "auth" };
  const ids = [...new Set(input.productIds)].filter((x) => /^[0-9a-f-]{36}$/.test(x)).slice(0, 30);
  if (!ids.length) return { ok: false, error: "empty" };
  const clean = (s: unknown, n = 160) => String(s ?? "").trim().slice(0, n);
  const address = Object.fromEntries(["name", "phone", "line1", "line2", "city", "postcode", "country"].map((k) => [k, clean(input.address?.[k])]));
  // A pick-up point (Account › My addresses): the network and its code, for the label of the parcel.
  for (const k of ["point", "net"]) if (input.address?.[k]) address[k] = clean(input.address[k], 60);
  const { data, error } = await supabase.rpc("place_order", {
    p_product_ids: ids,
    p_address: address,
    p_shipping_method: ["pl", "eu", "pickup"].includes(input.method) ? input.method : "pl",
    p_notes: clean(input.notes, 2000),
    p_currency: input.currency === "EUR" ? "EUR" : "PLN",
    p_code: input.code?.trim() ? input.code.trim().toUpperCase().slice(0, 32) : null,
  });
  if (error) {
    const m = error.message;
    const code = /code_([a-z_]+)/.exec(m)?.[1];
    if (code) return { ok: false, error: `code_${code}` };
    return { ok: false, error: m.includes("held") ? "held" : m.includes("unavailable") ? "unavailable" : m.includes("shop_closed") ? "closed" : m.includes("auth") ? "auth" : "generic" };
  }
  const row = (data as { order_id: string; order_number: number }[])[0]!;
  if (input.deliverOn && /^\d{4}-\d{2}-\d{2}$/.test(input.deliverOn)) await supabase.rpc("order_set_deliver", { p_order: row.order_id, p_date: input.deliverOn });
  // Keep the saved address for next time when the profile has none yet.
  if (!address.point) await supabase.from("profiles").update({ address }).eq("id", u.user.id).is("address", null);
  revalidatePath("/[locale]/shop", "layout");
  revalidatePath("/[locale]", "page");
  return { ok: true, id: row.order_id, number: row.order_number };
}

/** Orders a paid reading; it unlocks once the team confirms the payment. */
export async function orderReading(input: { kind: string; currency: "PLN" | "EUR"; subject: Record<string, string>; email?: string; note?: string }) {
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false as const, error: "auth" };
  const subject = Object.fromEntries(Object.entries(input.subject ?? {}).slice(0, 8).map(([k, v]) => [k.slice(0, 20), String(v).slice(0, 160)]));
  const email = String(input.email ?? "").trim().slice(0, 200);
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false as const, error: "email" };
  const { data, error } = await supabase.rpc("order_reading_v2", { p_kind: input.kind, p_subject: subject, p_currency: input.currency === "EUR" ? "EUR" : "PLN", p_email: email || null, p_note: String(input.note ?? "").slice(0, 1000) || null });
  if (error) return { ok: false as const, error: error.message.includes("bad_email") ? "email" : "generic" };
  const row = (data as { reading_id: string; reading_number: number }[])[0]!;
  revalidatePath("/[locale]/account", "layout");
  return { ok: true as const, id: row.reading_id, number: row.reading_number };
}

/** Checks a discount code against the bag (nothing is saved). */
export async function checkDiscount(code: string, productIds: string[], currency: "PLN" | "EUR"): Promise<{ ok: true; code: string; kind: string; discount: number; subtotal: number } | { ok: false; error: string }> {
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, error: "auth_required" };
  const ids = [...new Set(productIds)].filter((x) => /^[0-9a-f-]{36}$/.test(x)).slice(0, 30);
  const { data, error } = await supabase.rpc("check_discount", { p_code: code.trim().toUpperCase().slice(0, 32), p_product_ids: ids, p_currency: currency === "EUR" ? "EUR" : "PLN" });
  if (error) return { ok: false, error: "generic" };
  const r = data as { code: string | null; kind: string | null; discount: number; subtotal: number; error: string | null };
  if (r.error) return { ok: false, error: r.error };
  return { ok: true, code: r.code ?? code, kind: r.kind ?? "percent", discount: Number(r.discount), subtotal: Number(r.subtotal) };
}

/** The signed-in user's referral code, rewards and friends brought in. */
export async function myReferral(): Promise<{ enabled: boolean; code?: string; friend_percent?: number; owner_percent?: number; friends?: number; rewards?: { code: string; value: number; used: boolean }[] } | null> {
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const { data, error } = await supabase.rpc("my_referral_code");
  if (error) return null;
  return data as never;
}

const HOLD_ERRORS = ["auth_required", "hold_off", "blocked", "unavailable", "already_held", "held", "hold_limit", "hold_again_later"];

/** Cosmic Hold: keeps a 1-of-1 piece aside for the member for a few hours (rules in Admin › Venus Lab). */
export async function holdPiece(productId: string): Promise<{ ok: true; until: string } | { ok: false; error: string }> {
  if (!/^[0-9a-f-]{36}$/.test(productId)) return { ok: false, error: "unavailable" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("hold_piece", { p_product: productId });
  if (error) return { ok: false, error: HOLD_ERRORS.find((e) => error.message.includes(e)) ?? "generic" };
  revalidatePath("/[locale]/shop", "layout");
  return { ok: true, until: String(data) };
}

export async function releaseHold(productId: string): Promise<{ ok: boolean }> {
  if (!/^[0-9a-f-]{36}$/.test(productId)) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.rpc("release_hold", { p_product: productId });
  revalidatePath("/[locale]/shop", "layout");
  return { ok: !error };
}

/** The Velvet Rope: remembers a code the visitor typed (cookie, 90 days). */
export async function enterVelvetCode(code: string): Promise<{ ok: boolean }> {
  const { cookies } = await import("next/headers");
  const { listAllProducts, isRoped } = await import("@/lib/catalog");
  const c = code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 40);
  if (!c) return { ok: false };
  const match = (await listAllProducts()).some((p) => isRoped(p) && p.velvetCode?.toUpperCase() === c);
  if (!match) return { ok: false };
  const jar = await cookies();
  const have = (jar.get("hov_velvet")?.value ?? "").split(",").filter(Boolean);
  jar.set("hov_velvet", [...new Set([...have, c])].slice(-12).join(","), { maxAge: 60 * 60 * 24 * 90, path: "/", sameSite: "lax", httpOnly: true });
  return { ok: true };
}
