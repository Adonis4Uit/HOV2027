"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type Currency = "PLN" | "EUR";
export type BagItem = { id: string; slug: string; title: string; price: number; priceEur: number; image: string | null; meta: string };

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
};

const Ctx = createContext<BagState | null>(null);
const BAG_KEY = "hov-bag";
const CUR_KEY = "hov-currency";

/** The bag (1-of-1 pieces, so no quantities) and the chosen currency, kept in this browser. */
export function BagProvider({ children, enabled }: { children: React.ReactNode; enabled: boolean }) {
  const [items, setItems] = useState<BagItem[]>([]);
  const [open, setOpen] = useState(false);
  const [currency, setCur] = useState<Currency>("PLN");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BAG_KEY) ?? "[]");
      if (Array.isArray(saved)) setItems(saved.filter((i) => i && typeof i.id === "string"));
      const c = localStorage.getItem(CUR_KEY);
      if (c === "EUR" || c === "PLN") setCur(c);
    } catch {}
  }, []);

  const persist = (next: BagItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(BAG_KEY, JSON.stringify(next));
    } catch {}
  };

  const add = useCallback((item: BagItem) => {
    setItems((prev) => {
      const next = prev.some((i) => i.id === item.id) ? prev : [...prev, item];
      try {
        localStorage.setItem(BAG_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    setOpen(true);
  }, []);

  const value = useMemo<BagState>(
    () => ({
      items: enabled ? items : [],
      open: enabled && open,
      setOpen,
      add,
      remove: (id) => persist(items.filter((i) => i.id !== id)),
      clear: () => persist([]),
      has: (id) => items.some((i) => i.id === id),
      currency,
      setCurrency: (c) => {
        setCur(c);
        try {
          localStorage.setItem(CUR_KEY, c);
        } catch {}
      },
      enabled,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, open, currency, enabled, add],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBag() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useBag outside BagProvider");
  return ctx;
}

export function formatMoney(amount: number, currency: Currency, locale: string) {
  return new Intl.NumberFormat(locale === "pl" ? "pl-PL" : locale === "it" ? "it-IT" : "en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
