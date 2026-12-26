"use client";
// E48 (switch «followCard»): which cards she has laid lately, to notice the one that keeps coming back. Only card numbers and days, forty days at most.
// In the account of who is signed in; in the browser only after «preferences» was accepted (useItems keeps it in the right place).
import { useCallback, useMemo } from "react";
import { useConsent } from "@/lib/consent";
import { useItems } from "@/lib/my-items";
import { useFeature } from "@/components/ui/SiteUi";

export type Drawn = [day: string, n: number];
export const FOLLOW_DAYS = 30, FOLLOW_TIMES = 3;
const day = (d: Date) => d.toISOString().slice(0, 10), ago = (n: number) => day(new Date(Date.now() - n * 86_400_000));

/** The cards that came at least three times in thirty days, the most insistent first. */
export function insistent(list: Drawn[]) {
  const from = ago(FOLLOW_DAYS), m = new Map<number, string[]>();
  for (const [d, n] of list) if (d >= from) m.set(n, [...(m.get(n) ?? []), d]);
  return [...m].filter(([, d]) => d.length >= FOLLOW_TIMES).sort((a, b) => b[1].length - a[1].length || (a[1].at(-1)! < b[1].at(-1)! ? 1 : -1)).map(([n, days]) => ({ n, days }));
}
export function useDrawn() {
  const on = useFeature("followCard"), ok = useConsent("preferences"), { items, put, drop, signed, where } = useItems<{ l: Drawn[] }>("drawn"), row = items?.find((x) => x.ref === "log"), list = useMemo(() => row?.data.l ?? [], [row]);
  const may = on && !!items && (signed || ok);
  const add = useCallback((cards: number[]) => { if (!may || !cards.length) return; const today = day(new Date()), keep = ago(40); void put("log", { l: [...list.filter(([d]) => d >= keep), ...cards.map((n): Drawn => [today, n])].slice(-600) }); }, [may, list, put]);
  return { on, may, ready: !!items, list, add, forget: () => drop("log"), found: useMemo(() => insistent(list), [list]), signed, where };
}
