import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type Variant = "solid" | "pearl" | "outline" | "link";

const styles: Record<Variant, string> = {
  solid:
    "inline-flex h-12 items-center justify-center bg-ink px-8 text-bg hover:bg-plum dark:hover:bg-gold dark:hover:text-bg",
  pearl: "inline-flex h-12 items-center justify-center bg-[#EDE6DA] px-8 text-[#0C0B0D] hover:bg-[#C9A46A]",
  outline:
    "inline-flex h-12 items-center justify-center border border-ink px-8 hover:bg-ink hover:text-bg",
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
        "text-[11px] font-medium tracking-[0.28em] uppercase transition-all duration-500 ease-[var(--hov-ease)]",
        styles[variant],
        className,
      )}
    >
      {children}
    </Link>
  );
}
