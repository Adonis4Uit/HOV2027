import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export type Crumb = { href: string; label: React.ReactNode };

/** «Where you are»: a round arrow back to the page above, then the path to it. The same on every inner page. */
export function Trail({ to, tone = "light", label, className }: { /** From the widest to the nearest page. */ to: Crumb[]; tone?: "light" | "dark"; /** Words for screen readers («Back»). */ label: string; className?: string }) {
  const D = tone === "dark";
  const up = to[to.length - 1];
  if (!up) return null;
  return (
    <nav data-noprint aria-label={label} className={cn("flex min-h-11 items-center gap-3 text-[11px] tracking-[0.12em] uppercase sm:tracking-[0.2em]", D ? "text-[#EDE6DA]/75" : "text-muted", className)}>
      <Link href={up.href} aria-label={label} className={cn("group grid h-11 w-11 shrink-0 place-items-center rounded-full border transition-colors duration-500", D ? "border-[#EDE6DA]/30 bg-black/20 backdrop-blur hover:border-[#C9A46A]" : "border-hairline bg-bg/80 hover:border-gold hover:bg-gold/10")}>
        <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px] transition-transform duration-500 group-hover:-translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
      </Link>
      <span className="flex min-w-0 flex-wrap items-center gap-x-2">
        {to.map((c, i) => (
          <span key={c.href} className="inline-flex items-center gap-2">
            {i > 0 && <span aria-hidden className="opacity-50">/</span>}
            <Link href={c.href} className={cn("py-1.5 leading-tight transition-colors", D ? "hover:text-[#C9A46A]" : "hover:text-gold")}>{c.label}</Link>
          </span>
        ))}
      </span>
    </nav>
  );
}
