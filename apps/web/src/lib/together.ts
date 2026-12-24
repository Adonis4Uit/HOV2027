"use client";
// Idea 35: pieces of three different kinds together cost less. One question to the database (together_quote) for the bag, the checkout and
// «Complete the look»: it answers with the better of the two house discounts (whole look, capsule of a sign), never both, exactly as place_order does.
import { useEffect, useState } from "react";
import type { Currency } from "@/components/bag/BagProvider";
import { supabaseBrowser } from "@/lib/supabase/client";

export type Together = { kind: "look"; n: number; percent: number; amount: number } | { kind: "capsule"; sign: string; n: number; amount: number } | { kind: "soon"; percent: number; missing: number };
/** Until the database knows the new function, only the capsule is asked for. */
let old = false;

async function ask(ids: string[], currency: Currency): Promise<Together | null> {
  const sb = supabaseBrowser(), args = { p_product_ids: ids, p_currency: currency } as never;
  if (!old) {
    const { data, error } = await sb.rpc("together_quote" as never, args);
    if (!error) { const d = data as unknown as (Together & { amount?: number | string }) | null; if (!d?.kind) return null; return d.kind === "soon" ? (d.missing > 0 ? d : null) : { ...d, amount: Number(d.amount) }; }
    if (error.code === "PGRST202") old = true; else return null;
  }
  const { data } = await sb.rpc("capsule_quote" as never, args), c = data as unknown as { sign?: string; n?: number; amount?: number } | null;
  return c?.amount ? { kind: "capsule", sign: c.sign ?? "", n: c.n ?? 0, amount: Number(c.amount) } : null;
}

export function useTogether(ids: string[], currency: Currency, on = true) {
  const key = on ? [...ids].sort().join(",") : "", [q, setQ] = useState<Together | null>(null);
  useEffect(() => {
    if (!key) { setQ(null); return; }
    let live = true;
    void ask(key.split(","), currency).then((d) => { if (live) setQ(d); });
    return () => { live = false; };
  }, [key, currency]);
  return q;
}
