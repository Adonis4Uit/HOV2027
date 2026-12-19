"use client";
import { Icon } from "@/components/icons/Icon";
import { openCookieSettings } from "@/lib/consent";

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-hairline px-4 text-[11px] tracking-[0.14em] text-muted uppercase transition-colors hover:border-gold hover:text-ink">
      <Icon name="journal" className="h-3.5 w-3.5" /> {label}
    </button>
  );
}

export function CookieSettingsButton({ label, className }: { label: string; className?: string }) {
  return (
    <button type="button" onClick={openCookieSettings} className={className ?? "inline-flex min-h-12 items-center gap-3 rounded-full bg-ink px-6 text-[11px] tracking-[0.2em] text-bg uppercase transition-transform hover:scale-[1.02]"}>
      <Icon name="shield" className="h-4 w-4 shrink-0" />{label}
    </button>
  );
}
