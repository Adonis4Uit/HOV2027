import { cn } from "@/lib/cn";

const TONES: Record<string, string> = {
  pending: "border-amber-600/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  paid: "border-emerald-600/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  shipped: "border-sky-600/40 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  delivered: "border-emerald-700/40 bg-emerald-600/10 text-emerald-900 dark:text-emerald-200",
  cancelled: "border-hairline bg-transparent text-muted",
  refunded: "border-hairline bg-transparent text-muted",
  available: "border-emerald-600/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  reserved: "border-amber-600/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  sold: "border-hairline bg-ink/5 text-muted",
  draft: "border-dashed border-hairline text-muted",
  published: "border-emerald-600/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
};

/** Small status pill shared by the account and the dashboard. */
export function StatusBadge({ status, label }: { status: string; label: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-[0.11em] uppercase", TONES[status] ?? TONES.draft)}>
      {label}
    </span>
  );
}

export function Panel({ title, action, children, className }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-hairline p-6 md:p-8", className)}>
      {(title || action) && (
        <header className="mb-6 flex items-center justify-between gap-4">
          {title && <h2 className="text-[11px] tracking-[0.28em] text-muted uppercase">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
