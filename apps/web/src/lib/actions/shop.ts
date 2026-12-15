"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type PlaceOrderResult = { ok: true; id: string; number: number } | { ok: false; error: "auth" | "unavailable" | "closed" | "empty" | "generic" };

/** Places the order through the database function that locks and reserves each 1-of-1 piece. */
export async function placeOrder(input: {
  productIds: string[];
  method: "pl" | "eu" | "pickup";
  currency: "PLN" | "EUR";
  notes: string;
  address: Record<string, string>;
}): Promise<PlaceOrderResult> {
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, error: "auth" };
  const ids = [...new Set(input.productIds)].filter((x) => /^[0-9a-f-]{36}$/.test(x)).slice(0, 30);
  if (!ids.length) return { ok: false, error: "empty" };
  const clean = (s: unknown, n = 160) => String(s ?? "").trim().slice(0, n);
  const address = Object.fromEntries(["name", "phone", "line1", "line2", "city", "postcode", "country"].map((k) => [k, clean(input.address?.[k])]));
  const { data, error } = await supabase.rpc("place_order", {
    p_product_ids: ids,
    p_address: address,
    p_shipping_method: ["pl", "eu", "pickup"].includes(input.method) ? input.method : "pl",
    p_notes: clean(input.notes, 2000),
    p_currency: input.currency === "EUR" ? "EUR" : "PLN",
  });
  if (error) {
    const m = error.message;
    return { ok: false, error: m.includes("unavailable") ? "unavailable" : m.includes("shop_closed") ? "closed" : m.includes("auth") ? "auth" : "generic" };
  }
  const row = (data as { order_id: string; order_number: number }[])[0]!;
  // Keep the saved address for next time when the profile has none yet.
  await supabase.from("profiles").update({ address }).eq("id", u.user.id).is("address", null);
  revalidatePath("/[locale]/shop", "layout");
  revalidatePath("/[locale]", "page");
  return { ok: true, id: row.order_id, number: row.order_number };
}

/** Orders a paid reading; it unlocks once the team confirms the payment. */
export async function orderReading(input: { kind: string; currency: "PLN" | "EUR"; subject: Record<string, string> }) {
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false as const, error: "auth" };
  const subject = Object.fromEntries(Object.entries(input.subject ?? {}).slice(0, 8).map(([k, v]) => [k.slice(0, 20), String(v).slice(0, 160)]));
  const { data, error } = await supabase.rpc("order_reading", { p_kind: input.kind, p_subject: subject, p_currency: input.currency === "EUR" ? "EUR" : "PLN" });
  if (error) return { ok: false as const, error: "generic" };
  const row = (data as { reading_id: string; reading_number: number }[])[0]!;
  revalidatePath("/[locale]/account", "layout");
  return { ok: true as const, id: row.reading_id, number: row.reading_number };
}
