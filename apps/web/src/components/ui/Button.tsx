import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type Variant = "solid" | "pearl" | "outline" | "link";

const styles: Record<Variant, string> = {
  solid:
    "inline-flex min-h-12 items-center justify-center bg-ink px-6 py-3 sm:px-8 text-bg hover:bg-plum dark:hover:bg-gold dark:hover:text-bg",
  pearl: "inline-flex min-h-12 items-center justify-center bg-[#EDE6DA] px-6 py-3 sm:px-8 text-[#0C0B0D] hover:bg-[#C9A46A]",
  outline:
    "inline-flex min-h-12 items-center justify-center border border-ink px-6 py-3 sm:px-8 hover:bg-ink hover:text-bg",
  link: "inline-flex items-center gap-3 border-b border-gold pb-1 hover:gap-5",
};

export function Button({
  href,
  variant = "solid",
  className,
  children,
}: {
  href: string;
  variant?: Variant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "max-w-full text-center text-[11px] leading-snug font-medium tracking-[0.2em] text-balance uppercase sm:tracking-[0.28em] transition-all duration-500 ease-[var(--hov-ease)]",
        styles[variant],
        className,
      )}
    >
      {children}
    </Link>
  );
}
