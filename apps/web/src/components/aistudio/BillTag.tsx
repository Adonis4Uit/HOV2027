"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * BillTag: the small coloured tag «Free / Subscription / Free + paid / Paid / Off» next to a service or model.
 * ProviderFilter: a row of service chips (favicon, name, how many models, tag) to pick the service first and then the
 * model; "All services" shows every model.
 */
import { useLocale } from "next-intl";
import { BILL_CLS, BILL_HELP, BILL_TEXT, modelBill, provBill, useBill, type Bill } from "@/lib/ai-bill";
import { AI_PROVIDERS, favicon } from "@/lib/ai-settings";
import { cn } from "@/lib/cn";

const lang = (l: string) => (l === "it" || l === "pl" ? l : "en");

export function BillTag({ bill, model, provider, price, image, className }: { bill?: Bill; model?: string; provider?: string; price?: number | null; image?: boolean; className?: string }) {
  const L = lang(useLocale());
  const ctx = useBill();
  const b: Bill = bill ?? (model ? modelBill(model, { price, image }, ctx) : provBill(provider ?? "", ctx));
  return <span title={BILL_HELP[L]![b]} className={cn("inline-flex shrink-0 items-center rounded-full px-1.5 py-[1px] text-[9px] leading-[14px] font-semibold whitespace-nowrap", BILL_CLS[b], className)}>{BILL_TEXT[L]![b]}</span>;
}

const ALL = { en: "All services", it: "Tutti i servizi", pl: "Wszystkie usługi" } as const;
export const provName = (k: string) => AI_PROVIDERS.find((p) => p.k === k)?.name ?? k;
export const provHost = (k: string) => { const s = AI_PROVIDERS.find((p) => p.k === k)?.site; return s ? new URL(s).hostname.replace(/^www\./, "") : ""; };

/** `counts` = provider key → number of models (only providers with models are shown). */
export function ProviderFilter({ counts, value, onChange, className }: { counts: Record<string, number>; value: string; onChange: (v: string) => void; className?: string }) {
  const L = lang(useLocale());
  const keys = Object.keys(counts).filter((k) => counts[k]! > 0);
  const total = keys.reduce((a, k) => a + counts[k]!, 0);
  const chip = (on: boolean) => cn("inline-flex h-8 max-w-full items-center gap-1.5 rounded-full px-2.5 text-xs whitespace-nowrap", on ? "bg-[#17151A] text-white dark:bg-[#E8D4A8] dark:text-[#1c1424]" : "border border-black/10 dark:border-white/15");
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      <button type="button" onClick={() => onChange("")} className={chip(!value)}>{ALL[L]} <span className="opacity-60">{total}</span></button>
      {keys.map((k) => (
        <button key={k} type="button" onClick={() => onChange(k)} className={chip(value === k)}>
          {provHost(k) && <img src={favicon(provHost(k))} alt="" className="h-3.5 w-3.5 shrink-0 rounded-sm" />}
          <span className="truncate">{provName(k)}</span>
          <span className="opacity-60">{counts[k]}</span>
          <BillTag provider={k} />
        </button>
      ))}
    </div>
  );
}

const LEG = { en: "What the tags mean", it: "Cosa vogliono dire le etichette", pl: "Co znaczą etykiety" } as const;
/** Legend of every tag, with its meaning. */
export function BillLegend({ className }: { className?: string }) {
  const L = lang(useLocale());
  return (
    <details className={cn("rounded-lg border border-black/[0.08] p-2 text-[11px] dark:border-white/10", className)}>
      <summary className="cursor-pointer">{LEG[L]}</summary>
      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {(["free", "trial", "sub", "subpaid", "freepaid", "paid", "off"] as Bill[]).map((b) => (
          <li key={b} className="flex min-w-0 items-start gap-2"><BillTag bill={b} /><span className="min-w-0 break-words opacity-75">{BILL_HELP[L]![b]}</span></li>
        ))}
      </ul>
    </details>
  );
}
