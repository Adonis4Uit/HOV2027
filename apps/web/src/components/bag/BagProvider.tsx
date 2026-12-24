"use client";
import { usePieceNames } from "@/lib/piece-names";
import { useLocale } from "next-intl";
import { saveCurrency, startCurrency } from "@/lib/money";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type Currency = "PLN" | "EUR";
export type BagItem = { id: string; slug: string; title: string; price: number; priceEur: number; image: string | null; meta: string; /** The language of `title` and `meta`. */ lang?: string };

type BagState = {
  items: BagItem[];
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (item: BagItem) => void;
  remove: (id: string) => void;
  clear: () => void;
  has: (id: string) => boolean;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  enabled: boolean;
  eurRate: number;
  /** A PLN amount in the chosen currency, at the official rate. */
  priceOf: (pln: number) => number;
  /** A piece's price in the chosen currency: its own euro price if one was set, else the official rate. */
  itemPrice: (i: BagItem) => number;
};

const Ctx = createContext<BagState | null>(null);
const BAG_KEY = "hov-bag-v2"; // v2: euro prices follow the NBP rate or the piece's own euro price

/** The bag (1-of-1 pieces, so no quantities) and the chosen currency, kept in this browser. */
export function BagProvider({ children, enabled, eurRate = 4.3, geo = true }: { children: React.ReactNode; enabled: boolean; eurRate?: number; /** Visitors outside Poland see euro until they choose. */ geo?: boolean }) {
  const [items, setItems] = useState<BagItem[]>([]);
  const [open, setOpen] = useState(false);
  const [currency, setCur] = useState<Currency>("PLN");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BAG_KEY) ?? "[]");
      if (Array.isArray(saved)) setItems(saved.filter((i) => i && typeof i.id === "string"));
      setCur(startCurrency(geo));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A piece added on the Polish page is named in Italian on the Italian one.
  const locale = useLocale(), names = usePieceNames(enabled && items.some((i) => i.lang !== locale));
  const shown = useMemo(() => (names ? items.map((i) => (i.lang === locale || !names[i.slug] ? i : { ...i, title: names[i.slug]![0], meta: names[i.slug]![1], lang: locale })) : items), [items, names, locale]);

  const persist = (next: BagItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(BAG_KEY, JSON.stringify(next));
    } catch {}
  };

  const add = useCallback((item: BagItem) => {
    setItems((prev) => {
      const next = prev.some((i) => i.id === item.id) ? prev : [...prev, { ...item, lang: item.lang ?? locale }];
      try {
        localStorage.setItem(BAG_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    setOpen(true);
  }, [locale]);

  const value = useMemo<BagState>(
    () => ({
      items: enabled ? shown : [],
      open: enabled && open,
      setOpen,
      add,
      remove: (id) => persist(items.filter((i) => i.id !== id)),
      clear: () => persist([]),
      has: (id) => items.some((i) => i.id === id),
      currency,
      setCurrency: (c) => {
        setCur(c);
        saveCurrency(c);
      },
      enabled,
      eurRate,
      priceOf: (pln: number) => (currency === "EUR" ? Math.round(pln / eurRate) : pln),
      itemPrice: (i: BagItem) => (currency === "EUR" ? i.priceEur || Math.round(i.price / eurRate) : i.price),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, shown, open, currency, enabled, add, eurRate],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBag() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useBag outside BagProvider");
  return ctx;
}

/** The chosen currency, also where there is no bag (the HOV APP): PLN at first, then the visitor's choice or the guess. */
export function useMoneyCurrency(): Currency {
  const ctx = useContext(Ctx), inside = !!ctx, [cur, setCur] = useState<Currency>("PLN");
  useEffect(() => {
    if (inside) return;
    setCur(startCurrency(true));
    const on = (e: Event) => setCur((e as CustomEvent<Currency>).detail);
    window.addEventListener("hov-currency", on);
    return () => window.removeEventListener("hov-currency", on);
  }, [inside]);
  return ctx ? ctx.currency : cur;
}

export function formatMoney(amount: number, currency: Currency, locale: string) {
  return new Intl.NumberFormat(locale === "pl" ? "pl-PL" : locale === "it" ? "it-IT" : "en-GB", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}
