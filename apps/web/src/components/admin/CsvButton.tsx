"use client";
import { Icon } from "@/components/icons/Icon";
import { btnGhost } from "./ui";

export function CsvButton({ rows, filename, label }: { rows: Record<string, string>[]; filename: string; label: string }) {
  return (
    <button
      type="button"
      className={btnGhost}
      onClick={() => {
        const keys = Object.keys(rows[0] ?? {});
        const esc = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
        const csv = [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k] ?? "")).join(","))].join("\n");
        const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
        const a = Object.assign(document.createElement("a"), { href: url, download: filename });
        a.click();
        URL.revokeObjectURL(url);
      }}
    >
      <Icon name="upload" className="h-4 w-4 rotate-180" /> {label}
    </button>
  );
}
