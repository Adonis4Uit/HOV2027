import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

/** "Back to…" everywhere on the site: a round arrow big enough for any finger, and its label. */
export function BackLink({ href, children, className, tone = "light" }: { href: string; children: React.ReactNode; className?: string; tone?: "light" | "dark" }) {
  const D = tone === "dark";
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex min-h-12 items-center gap-3 py-1 pr-3 text-[11px] tracking-[0.22em] uppercase transition-colors",
        D ? "text-[#EDE6DA]/75 hover:text-[#EDE6DA]" : "text-muted hover:text-ink",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all duration-500 group-hover:-translate-x-1 group-active:scale-90",
          D ? "border-[#EDE6DA]/30 bg-black/20 backdrop-blur group-hover:border-[#C9A46A]" : "border-hairline bg-bg/80 group-hover:border-gold group-hover:bg-gold/10",
        )}
      >
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
      </span>
      <span className="leading-tight">{children}</span>
    </Link>
  );
}
