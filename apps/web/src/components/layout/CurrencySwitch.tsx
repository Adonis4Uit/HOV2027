"use client";
import { useBag } from "@/components/bag/BagProvider";
import { cn } from "@/lib/cn";

const CURRENCIES = ["PLN", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Prices across the shop follow this choice; it is kept in this browser. */
export function CurrencySwitch() {
  const { currency, setCurrency } = useBag();
  return (
    <div className="flex items-center gap-2 font-mono text-[11px]">
      {CURRENCIES.map((c, i) => (
        <span key={c} className="flex items-center gap-2">
          {i > 0 && <span className="text-hairline">/</span>}
          <button type="button" onClick={() => setCurrency(c)} className={cn(c === currency ? "text-ink" : "text-muted hover:text-ink")}>
            {c}
          </button>
        </span>
      ))}
    </div>
  );
}
