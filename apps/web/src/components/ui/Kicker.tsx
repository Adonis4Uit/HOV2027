import { cn } from "@/lib/cn";

export function Kicker({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("text-[11px] font-medium tracking-[0.32em] text-muted uppercase", className)}>{children}</p>;
}
