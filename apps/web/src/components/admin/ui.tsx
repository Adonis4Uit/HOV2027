import { cn } from "@/lib/cn";

export function PageHead({ title, lead, action }: { title: string; lead?: string; action?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-col gap-4 max-md:items-start md:flex-row md:flex-wrap md:items-end md:justify-between">
      {/* Many buttons go on a line of their own instead of squeezing the title. */}
      <div className="min-w-0 md:flex-1 md:basis-[22rem]">
        <h1 className="font-display text-4xl leading-none tracking-[-0.01em] md:text-5xl">{title}</h1>
        {lead && <p className="mt-3 text-sm text-black/50 dark:text-white/50">{lead}</p>}
      </div>
      {action}
    </header>
  );
}

export function Card({ children, className, title, action }: { children: React.ReactNode; className?: string; title?: string; action?: React.ReactNode }) {
  return (
    <section className={cn("rounded-xl border border-black/[0.06] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] md:p-6 dark:border-white/10 dark:bg-white/[0.03]", className)}>
      {(title || action) && (
        <header className="mb-5 flex items-center justify-between gap-4">
          {title && <h2 className="text-[11px] font-medium tracking-[0.2em] text-black/45 uppercase dark:text-white/45">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

/* Size, width and padding of the fields and buttons live in globals.css (.hov-in, .hov-ta, .hov-bt), in the components layer: whatever is added
   with cn(inputClass, "w-auto") or cn(btnGhost, "h-9 px-3") wins, without «!». */
export const inputClass =
  "hov-in rounded-md border border-black/10 bg-white outline-none transition focus:border-[#B08D57] focus:ring-2 focus:ring-[#B08D57]/20 dark:border-white/15 dark:bg-white/5";
export const textareaClass =
  "hov-ta rounded-md border border-black/10 bg-white outline-none transition focus:border-[#B08D57] focus:ring-2 focus:ring-[#B08D57]/20 dark:border-white/15 dark:bg-white/5";
export const labelClass = "mb-1.5 block text-[11px] font-medium tracking-[0.08em] text-black/55 uppercase dark:text-white/55";
export const btnPrimary =
  "hov-bt rounded-md bg-[#17151A] font-medium text-white transition hover:bg-[#3B2A3F] disabled:opacity-50 dark:bg-[#C6A15B] dark:text-[#111014]";
export const btnGhost =
  "hov-bt rounded-md border border-black/10 transition hover:bg-black/[0.04] disabled:opacity-50 dark:border-white/15 dark:hover:bg-white/5";
export const btnDanger = "hov-bt rounded-md text-red-700 transition hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/10";

export function Field({ label, help, children, className }: { label: string; help?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className={labelClass}>{label}</span>
      {children}
      {help && <span className="mt-1 block text-xs text-black/45 dark:text-white/45">{help}</span>}
    </label>
  );
}

export function Toggle({ name, defaultChecked, label, help }: { name: string; defaultChecked?: boolean; label: string; help?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-4">
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full bg-black/15 transition peer-checked:bg-[#B08D57] peer-focus-visible:ring-2 peer-focus-visible:ring-[#B08D57]/40 dark:bg-white/20" />
        <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {help && <span className="mt-1 block text-xs text-black/50 dark:text-white/50">{help}</span>}
      </span>
    </label>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-black/10 p-10 text-center text-sm text-black/45 dark:border-white/15 dark:text-white/45">{children}</p>;
}
