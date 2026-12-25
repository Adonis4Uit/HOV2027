"use client";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";

/** A ready Markdown text (made on the server) → the house PDF, on click. */
export function MarkdownPdfButton({ label, title, kicker, subtitle, body, file, lang, className }: { label: string; title: string; kicker?: string; subtitle?: string; body: string; file: string; lang?: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={busy} onClick={async () => {
      setBusy(true);
      try {
        const { downloadPdf } = await import("@/lib/pdf/download");
        await downloadPdf({ title, kicker: kicker ?? "House of Venus", subtitle, body, lang, footer: "House of Venus · houseofvenus.pl", file });
      } finally { setBusy(false); }
    }} className={className ?? "inline-flex items-center gap-1.5 text-[11px] tracking-[0.16em] text-muted uppercase hover:text-ink disabled:opacity-50"}>
      <Icon name="upload" className="h-3.5 w-3.5 rotate-180" />{busy ? "…" : label}
    </button>
  );
}
