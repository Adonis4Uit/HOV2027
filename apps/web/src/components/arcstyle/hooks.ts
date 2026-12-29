"use client";
import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import type { ArcOut, PersonOut, Program, StyleKind, YearText } from "@/lib/arc-cfg";
import { myStyleOrders, type StyleOrder, type StylePrice, stylePrices } from "@/lib/style-orders";
import { pickLang } from "@/lib/tarot";

/** Raised when a pack has been paid: whatever is on the page asks again. */
export const PACK_EVENT = "hov:pack";
function useAsk<T>(query: string | null, first?: T): { v: T | null; bad: boolean; again: () => void } {
  const lang = pickLang(useLocale()), { user } = useAuth(), [v, setV] = useState<{ q: string; x: T } | null>(null), [bad, setBad] = useState(false), [k, setK] = useState(0), again = useCallback(() => setK((x) => x + 1), []);
  useEffect(() => { window.addEventListener(PACK_EVENT, again); return () => window.removeEventListener(PACK_EVENT, again); }, [again]);
  useEffect(() => {
    if (!query || (first && !user)) return;
    let on = true; setBad(false);
    fetch(`/api/arc?${query}&lang=${lang}`, k ? { cache: "reload" } : undefined).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<T>; }).then((x) => on && setV({ q: query, x }), () => on && setBad(true));
    return () => { on = false; };
  }, [query, lang, user?.id, k, !!first]); // eslint-disable-line react-hooks/exhaustive-deps
  return { v: v && v.q === query ? v.x : (first ?? null), bad, again };
}
export const useArcStyle = (n: number | null, first?: ArcOut) => useAsk<ArcOut>(n ? `w=style&n=${n}` : null, first && first.n === n ? first : undefined);
export const useYear = (k: number[]) => useAsk<{ full: boolean; t: Record<number, YearText> }>(k.length ? `w=year&k=${[...new Set(k)].sort((a, b) => a - b).join(",")}` : null);
export const usePrograms = (open: string[]) => useAsk<{ full: boolean; list: Program[] }>(`w=programs&open=${open.join(",")}`);
export const usePerson = (k: number[] | null) => useAsk<PersonOut>(k ? `w=person&k=${k.join(",")}` : null);

/** Prices and orders of this person, read again when she comes back to the page (a transfer may have arrived). */
export function useStyleOrders() {
  const { user } = useAuth(), uid = user?.id, [price, setPrice] = useState<Record<StyleKind, StylePrice> | null>(null), [list, setList] = useState<StyleOrder[]>([]), [bad, setBad] = useState(false), [ready, setReady] = useState(false);
  const load = useCallback(async () => { const [p, l] = await Promise.all([stylePrices(), uid ? myStyleOrders(uid) : Promise.resolve([])]); setBad(!p || !l); if (p) setPrice(p); if (l) setList(l); setReady(true); }, [uid]);
  useEffect(() => { void load(); const again = () => { if (document.visibilityState === "visible") void load(); }; document.addEventListener("visibilitychange", again); return () => document.removeEventListener("visibilitychange", again); }, [load]);
  return { uid, price, list, bad, ready, load, setList };
}
export type StyleOrders = ReturnType<typeof useStyleOrders>;
