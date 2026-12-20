"use client";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { downloadPdf } from "@/lib/pdf/download";

/**
 * «Order summary» as a PDF in the house style (made in the browser): pieces, totals, delivery, tracking.
 * Not an invoice: the label says so (the invoice comes from the shop's accounting).
 */
export function OrderPdfButton({ o, L, lang, extra, file = "order", className }: {
  o: { number: number; date: string; status: string; method: string | null; tracking: string | null; items: { title: string; price: string }[]; subtotal: string; shipping: string; total: string };
  L: { pdf: string; title: string; pieces: string; subtotal: string; shipping: string; total: string; status: string; method: string; tracking: string; note: string; footer: string };
  lang: string;
  /** More Markdown before the note (Admin: customer and address for the packing slip). */
  extra?: string;
  file?: string;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const make = async () => {
    setBusy(true);
    const body = [
      `## ${L.pieces}`,
      o.items.map((i) => `- **${i.title}** — ${i.price}`).join("\n"),
      "---",
      [`${L.subtotal}: ${o.subtotal}`, `${L.shipping}: ${o.shipping}`, `**${L.total}: ${o.total}**`].join("\n"),
      [`${L.status}: ${o.status}`, o.method ? `${L.method}: ${o.method}` : "", o.tracking ? `${L.tracking}: ${o.tracking}` : ""].filter(Boolean).join("\n"),
      extra ?? "",
      L.note ? `> ${L.note}` : "",
    ].filter(Boolean).join("\n\n");
    try {
      await downloadPdf({ title: `${L.title} #${o.number}`, kicker: "House of Venus", subtitle: o.date, body, lang, footer: L.footer, file: `house-of-venus-${file}-${o.number}` });
    } finally { setBusy(false); }
  };
  return (
    <button type="button" onClick={() => void make()} disabled={busy} className={className ?? "inline-flex items-center gap-2 text-xs text-muted underline-offset-4 hover:text-ink hover:underline disabled:opacity-50"}>
      <Icon name="upload" className="h-3.5 w-3.5 rotate-180" />{busy ? "…" : L.pdf}
    </button>
  );
}
