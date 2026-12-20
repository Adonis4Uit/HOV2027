"use client";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";

/**
 * «PDF» for a long page: turns the closest <article> (or the element with id `target`) into the house PDF
 * (Bodoni titles, gold rules, page numbers). What the page shows is what the PDF says.
 */
export function PagePdfButton({ label, title, kicker, subtitle, file, target, lang, className }: { label: string; title: string; kicker?: string; subtitle?: string; file: string; target?: string; lang?: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const make = async (btn: HTMLButtonElement) => {
    const root = (target ? document.getElementById(target) : null) ?? btn.closest("article") ?? document.querySelector("main");
    if (!root) return;
    setBusy(true);
    try {
      const [{ domToMarkdown }, { downloadPdf }] = await Promise.all([import("@/lib/pdf/dom-markdown"), import("@/lib/pdf/download")]);
      await downloadPdf({ title, kicker: kicker ?? "House of Venus", subtitle, body: domToMarkdown(root, { skipFirstH1: true }), lang, footer: "House of Venus · houseofvenus.pl", file });
    } finally { setBusy(false); }
  };
  return (
    <button type="button" disabled={busy} onClick={(e) => void make(e.currentTarget)} className={className ?? "inline-flex h-11 items-center gap-2 border border-ink px-6 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg disabled:opacity-50 print:hidden"}>
      <Icon name="upload" className="h-4 w-4 rotate-180" /> {busy ? "…" : label}
    </button>
  );
}
