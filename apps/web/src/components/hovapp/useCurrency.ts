"use client";
import { useEffect, useState } from "react";
import { saveCurrency, startCurrency, type Currency } from "@/lib/money";

/** The app's currency: the member's choice, else PLN in Poland and EUR elsewhere. Every part of the page follows it. */
export function useCurrency(geo = true, enabled = true): [Currency, (c: Currency) => void] {
  const [cur, setCur] = useState<Currency>("PLN");
  useEffect(() => {
    if (!enabled) return setCur("PLN");
    setCur(startCurrency(geo));
    const on = (e: Event) => setCur((e as CustomEvent<Currency>).detail);
    window.addEventListener("hov-currency", on);
    return () => window.removeEventListener("hov-currency", on);
  }, [geo, enabled]);
  return [cur, (c) => { setCur(c); saveCurrency(c); }];
}
