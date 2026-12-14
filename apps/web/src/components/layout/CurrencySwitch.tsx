"use client";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

const CURRENCIES = ["PLN", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Placeholder: persists the choice locally; prices will come from the API per currency. */
export function CurrencySwitch() {
  const [cur, setCur] = useState<Currency>("PLN");
  useEffect(() => {
    const saved = localStorage.getItem("hov-currency");
    if (saved === "EUR" || saved === "PLN") setCur(saved);
  }, []);
  return (
    <div className="flex items-center gap-2 font-mono text-[11px]">
      {CURRENCIES.map((c, i) => (
        <span key={c} className="flex items-center gap-2">
          {i > 0 && <span className="text-hairline">/</span>}
          <button
            type="button"
            onClick={() => {
              setCur(c);
              localStorage.setItem("hov-currency", c);
            }}
            className={cn(c === cur ? "text-ink" : "text-muted hover:text-ink")}
          >
            {c}
          </button>
        </span>
      ))}
    </div>
  );
}
