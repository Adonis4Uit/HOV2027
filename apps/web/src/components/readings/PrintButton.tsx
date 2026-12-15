"use client";
import { Icon } from "@/components/icons/Icon";

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex h-11 items-center gap-2 border border-ink px-6 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg print:hidden">
      <Icon name="reading" className="h-4 w-4" /> {label}
    </button>
  );
}
